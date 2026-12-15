"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import { getSession } from "@/lib/auth";
import { appBaseUrl } from "@/lib/brand";
import { getPaymentMethods, getStripeConfig } from "@/lib/subscription/config";
import {
  cancelOrder,
  getOrderForOperator,
  markOrderAwaitingVerification,
  attachStripeSession,
  reopenOrder,
  saveOrderBilling,
  submitBankReference,
  type BillingInput,
} from "@/lib/subscription/service";
import { bankReferenceSchema, billingSchema, fieldErrors } from "@/lib/subscription/validation";
import {
  createStripeCheckoutSession,
  StripeIntegrationError,
} from "@/lib/subscription/stripe";

export interface CheckoutActionResult {
  ok: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
  redirectUrl?: string;
  status?: string;
}

async function requireOperator() {
  const session = await getSession();
  if (!session) return null;
  const user = await db.user.findUnique({ where: { id: session.id } });
  if (!user) return null;
  return { session, user };
}

function revalidateOrder(orderId: string) {
  revalidatePath(`/checkout/${orderId}`);
  revalidatePath(`/checkout/${orderId}/confirmation`);
  revalidatePath("/subscription");
}

export async function startCheckoutAction(
  orderId: string,
  input: {
    method: string;
    termsAccepted: boolean;
    billingName: string;
    billingEmail: string;
    billingPhone: string;
    billingCompany: string;
    billingAddress: string;
    billingCountry: string;
    billingTaxId: string;
  },
): Promise<CheckoutActionResult> {
  const ctx = await requireOperator();
  if (!ctx) return { ok: false, error: "Your session has expired. Please sign in again." };

  const order = await getOrderForOperator(orderId, ctx.session.operatorId);
  if (!order) return { ok: false, error: "We couldn’t find this order in your account." };
  if (order.status === "PAID") {
    return { ok: true, redirectUrl: `/checkout/${orderId}/confirmation` };
  }
  if (order.status === "AWAITING_VERIFICATION") {
    return { ok: true, status: "AWAITING_VERIFICATION" };
  }
  if (order.status !== "PENDING_PAYMENT") {
    const message =
      order.status === "EXPIRED"
        ? "This checkout has expired. Restart it to continue."
        : order.status === "CANCELLED"
          ? "This order was cancelled. Resume it to continue."
          : "This order needs to be restarted before payment.";
    return { ok: false, error: message };
  }

  const parsed = billingSchema.safeParse({
    billingName: input.billingName,
    billingEmail: input.billingEmail,
    billingPhone: input.billingPhone,
    billingCompany: input.billingCompany,
    billingAddress: input.billingAddress,
    billingCountry: input.billingCountry,
    billingTaxId: input.billingTaxId,
  });
  if (!parsed.success) {
    return { ok: false, error: "Please check the highlighted billing details.", fieldErrors: fieldErrors(parsed.error) };
  }
  if (!input.termsAccepted) {
    return { ok: false, error: "Please accept the terms and renewal conditions to continue." };
  }

  const methods = getPaymentMethods();
  const method = methods.find((m) => m.id === input.method);
  if (!method) {
    return {
      ok: false,
      error:
        methods.length === 0
          ? "No payment method is configured right now. Please contact our team to arrange payment."
          : "Choose one of the available payment methods.",
    };
  }

  const billing: BillingInput = {
    billingName: parsed.data.billingName,
    billingEmail: parsed.data.billingEmail,
    billingPhone: parsed.data.billingPhone || null,
    billingCompany: parsed.data.billingCompany || null,
    billingAddress: parsed.data.billingAddress || null,
    billingCountry: parsed.data.billingCountry,
    billingTaxId: parsed.data.billingTaxId || null,
  };

  try {
    await saveOrderBilling(orderId, billing);

    if (method.id === "bank_transfer") {
      await markOrderAwaitingVerification(orderId, ctx.user.email);
      await logAudit({
        operatorId: ctx.session.operatorId,
        userId: ctx.session.id,
        action: "subscription.order.bank_transfer_selected",
        entity: "SubscriptionOrder",
        entityId: orderId,
        detail: { number: order.number },
      });
      revalidateOrder(orderId);
      return { ok: true, status: "AWAITING_VERIFICATION" };
    }

    const cfg = getStripeConfig();
    if (!cfg) return { ok: false, error: "Card payment is not available right now." };

    const base = appBaseUrl();
    const session = await createStripeCheckoutSession(cfg, {
      orderId,
      orderNumber: order.number,
      planName: order.planName,
      cycleLabel: order.billingCycle === "annual" ? "Annual · 12 months" : "Monthly · 1 month",
      amountCents: order.totalCents,
      currency: order.currency,
      customerEmail: billing.billingEmail,
      successUrl: `${base}/checkout/${orderId}/return`,
      cancelUrl: `${base}/checkout/${orderId}?cancelled=1`,
    });
    await attachStripeSession(orderId, session.id, ctx.user.email);
    revalidateOrder(orderId);
    return { ok: true, redirectUrl: session.url };
  } catch (error) {
    if (error instanceof StripeIntegrationError) {
      return { ok: false, error: error.message };
    }
    console.error("[checkout] start failed", error);
    return { ok: false, error: "We couldn’t start the payment just now. Please try again." };
  }
}

export async function reopenOrderAction(orderId: string): Promise<CheckoutActionResult> {
  const ctx = await requireOperator();
  if (!ctx) return { ok: false, error: "Your session has expired. Please sign in again." };
  const order = await getOrderForOperator(orderId, ctx.session.operatorId);
  if (!order) return { ok: false, error: "We couldn’t find this order in your account." };
  const result = await reopenOrder(orderId);
  if (!result.ok) return { ok: false, error: result.error };
  revalidateOrder(orderId);
  return { ok: true };
}

export async function cancelOrderAction(orderId: string): Promise<CheckoutActionResult> {
  const ctx = await requireOperator();
  if (!ctx) return { ok: false, error: "Your session has expired. Please sign in again." };
  const order = await getOrderForOperator(orderId, ctx.session.operatorId);
  if (!order) return { ok: false, error: "We couldn’t find this order in your account." };
  const result = await cancelOrder(orderId, ctx.user.email);
  if (!result.ok) return { ok: false, error: result.error };
  revalidateOrder(orderId);
  return { ok: true, status: "CANCELLED" };
}

export async function submitBankReferenceAction(orderId: string, reference: string): Promise<CheckoutActionResult> {
  const ctx = await requireOperator();
  if (!ctx) return { ok: false, error: "Your session has expired. Please sign in again." };
  const order = await getOrderForOperator(orderId, ctx.session.operatorId);
  if (!order) return { ok: false, error: "We couldn’t find this order in your account." };

  const parsed = bankReferenceSchema.safeParse({ reference });
  if (!parsed.success) {
    return {
      ok: false,
      error: "Enter the bank transfer reference to help us match your payment.",
      fieldErrors: fieldErrors(parsed.error),
    };
  }
  const result = await submitBankReference(orderId, parsed.data.reference, ctx.user.email);
  if (!result.ok) return { ok: false, error: result.error };
  revalidateOrder(orderId);
  return { ok: true };
}
