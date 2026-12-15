"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import { notify } from "@/lib/notify";
import { isPlatformAdmin } from "@/lib/subscription/config";
import { categoryLabel } from "@/lib/subscription/catalog";
import {
  markOrderFailed,
  markOrderPaid,
  restoreSubscription,
  suspendSubscription,
} from "@/lib/subscription/service";

export interface AdminResult {
  ok: boolean;
  error?: string;
  message?: string;
}

async function requireAdmin() {
  const user = await requireUser();
  if (!isPlatformAdmin(user)) return null;
  return user;
}

function revalidateBilling(orderId?: string) {
  revalidatePath("/admin/payments");
  revalidatePath("/subscription");
  if (orderId) {
    revalidatePath(`/checkout/${orderId}`);
    revalidatePath(`/checkout/${orderId}/confirmation`);
  }
}

export async function confirmPaymentAction(orderId: string, referenceInput: string): Promise<AdminResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "You don’t have permission to review payments." };

  const order = await db.subscriptionOrder.findUnique({ where: { id: orderId } });
  if (!order) return { ok: false, error: "That order could not be found." };
  if (order.status === "PAID") return { ok: true, message: `${order.number} is already marked as paid.` };
  if (order.status !== "AWAITING_VERIFICATION") {
    return { ok: false, error: "Only orders awaiting payment verification can be confirmed here." };
  }

  const reference = referenceInput.trim();
  if (reference.length > 140) return { ok: false, error: "Keep the payment reference under 140 characters." };

  const result = await markOrderPaid(orderId, {
    method: order.paymentMethod ?? "bank_transfer",
    reference: reference || order.paymentReference || null,
    actor: `admin:${admin.email}`,
    note: "Bank transfer receipt verified by our team.",
  });
  if (!result.ok) return { ok: false, error: result.error };

  await logAudit({
    operatorId: order.operatorId,
    userId: admin.id,
    action: "subscription.payment.verified",
    entity: "SubscriptionOrder",
    entityId: order.id,
    detail: { number: order.number, reference: reference || order.paymentReference || null, actor: admin.email },
  });
  revalidateBilling(orderId);
  return { ok: true, message: `Payment for ${order.number} confirmed — the plan is now active for the partner.` };
}

export async function failOrderAction(orderId: string, reasonInput: string): Promise<AdminResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "You don’t have permission to review payments." };

  const order = await db.subscriptionOrder.findUnique({ where: { id: orderId } });
  if (!order) return { ok: false, error: "That order could not be found." };
  if (order.status !== "AWAITING_VERIFICATION" && order.status !== "PENDING_PAYMENT") {
    return { ok: false, error: "Only unpaid orders can be marked as failed." };
  }

  const reason = reasonInput.trim();
  if (reason.length < 3) return { ok: false, error: "Give a short reason so the partner knows what happened." };
  if (reason.length > 300) return { ok: false, error: "Keep the reason under 300 characters." };

  await markOrderFailed(order.id, reason, `admin:${admin.email}`);
  await notify({
    operatorId: order.operatorId,
    type: "subscription.payment_failed",
    title: "Payment could not be confirmed",
    body: `Order ${order.number}: ${reason}`,
    entityType: "SubscriptionOrder",
    entityId: order.id,
    dedupeKey: `admin-failed-${order.id}-${Date.now()}`,
  });
  await logAudit({
    operatorId: order.operatorId,
    userId: admin.id,
    action: "subscription.order.failed_by_admin",
    entity: "SubscriptionOrder",
    entityId: order.id,
    detail: { number: order.number, reason, actor: admin.email },
  });
  revalidateBilling(orderId);
  return { ok: true, message: `${order.number} marked as failed. The partner can retry payment from their subscription page.` };
}

export async function reviewVerificationAction(
  profileId: string,
  decision: "APPROVE" | "REJECT",
  noteInput: string,
): Promise<AdminResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "You don’t have permission to review verifications." };

  const profile = await db.partnerProfile.findUnique({ where: { id: profileId } });
  if (!profile) return { ok: false, error: "That profile could not be found." };
  if (profile.verificationStatus !== "PENDING") {
    return { ok: false, error: "This profile doesn’t have a pending verification submission." };
  }

  const note = noteInput.trim();
  if (decision === "REJECT" && note.length < 5) {
    return { ok: false, error: "Add a short note explaining what needs to be fixed before rejecting." };
  }
  if (note.length > 500) return { ok: false, error: "Keep the review note under 500 characters." };

  const now = new Date();
  const approved = decision === "APPROVE";

  await db.$transaction([
    db.partnerProfile.update({
      where: { id: profile.id },
      data: {
        verificationStatus: approved ? "VERIFIED" : "REJECTED",
        verifiedAt: approved ? now : null,
        verificationNote: note || null,
        verificationSubmittedAt: profile.verificationSubmittedAt ?? now,
      },
    }),
    db.verificationDocument.updateMany({
      where: { profileId: profile.id },
      data: { status: approved ? "APPROVED" : "REJECTED", reviewNote: note || null },
    }),
  ]);

  await notify({
    operatorId: profile.operatorId,
    type: approved ? "verification.approved" : "verification.rejected",
    title: approved ? "Your business is verified" : "Verification needs attention",
    body: approved
      ? `Your ${categoryLabel(profile.category).toLowerCase()} profile has been verified by our team.`
      : `A reviewer asked for changes: ${note}`,
    entityType: "PartnerProfile",
    entityId: profile.id,
    dedupeKey: `verification-${profile.id}-${now.getTime()}`,
  });
  await logAudit({
    operatorId: profile.operatorId,
    userId: admin.id,
    action: approved ? "verification.approved" : "verification.rejected",
    entity: "PartnerProfile",
    entityId: profile.id,
    detail: { category: profile.category, note: note || null, actor: admin.email },
  });

  revalidatePath("/admin/verifications");
  revalidatePath("/subscription");
  revalidatePath("/subscription/verification");
  return {
    ok: true,
    message: approved ? "Verification approved. The partner has been notified." : "Verification rejected with your note. The partner has been notified.",
  };
}

export async function suspendSubscriptionAction(operatorId: string, reasonInput: string): Promise<AdminResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "You don’t have permission to manage subscriptions." };

  const reason = reasonInput.trim();
  if (reason.length < 3) return { ok: false, error: "Give a short reason before suspending a subscription." };
  if (reason.length > 300) return { ok: false, error: "Keep the reason under 300 characters." };

  const result = await suspendSubscription(operatorId, reason, `admin:${admin.email}`);
  if (!result.ok) return { ok: false, error: result.error };

  revalidatePath("/admin/payments");
  revalidatePath("/subscription");
  return { ok: true, message: "Subscription suspended. The partner will see the reason in their workspace." };
}

export async function restoreSubscriptionAction(operatorId: string): Promise<AdminResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "You don’t have permission to manage subscriptions." };

  const result = await restoreSubscription(operatorId, `admin:${admin.email}`);
  if (!result.ok) return { ok: false, error: result.error };

  revalidatePath("/admin/payments");
  revalidatePath("/subscription");
  return { ok: true, message: "Subscription restored." };
}

export async function toggleEnquiryAction(enquiryId: string): Promise<AdminResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "You don’t have permission to manage enquiries." };

  const enquiry = await db.platformEnquiry.findUnique({ where: { id: enquiryId } });
  if (!enquiry) return { ok: false, error: "That enquiry could not be found." };

  const handledAt = enquiry.handledAt ? null : new Date();
  await db.platformEnquiry.update({ where: { id: enquiry.id }, data: { handledAt } });
  await logAudit({
    operatorId: admin.operatorId,
    userId: admin.id,
    action: handledAt ? "admin.enquiry.handled" : "admin.enquiry.reopened",
    entity: "PlatformEnquiry",
    entityId: enquiry.id,
  });
  revalidatePath("/admin/enquiries");
  return { ok: true, message: handledAt ? "Enquiry marked as handled." : "Enquiry reopened." };
}
