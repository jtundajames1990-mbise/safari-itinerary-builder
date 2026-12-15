"use server";

import { randomBytes } from "node:crypto";
import { headers } from "next/headers";
import { db } from "@/lib/db";
import { getSession, hashPassword, slugify, startSession } from "@/lib/auth";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { logAudit } from "@/lib/audit";
import {
  isBillingCycle,
  isProviderCategory,
  ONBOARDING_STEPS,
  VERIFICATION_DOCUMENTS,
  type ProviderCategoryId,
} from "@/lib/subscription/catalog";
import { effectiveStatus, isUsable } from "@/lib/subscription/dates";
import { createOrder } from "@/lib/subscription/service";
import { fieldErrors, onboardingAccountSchema, onboardingProfileSchema } from "@/lib/subscription/validation";
import { getPlans } from "@/lib/subscription/plans";

export interface ActionResult<T = undefined> {
  ok: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
  data?: T;
}

const MAX_STEP = ONBOARDING_STEPS.length;

async function requireOperator() {
  const session = await getSession();
  if (!session) return null;
  const user = await db.user.findUnique({ where: { id: session.id } });
  if (!user) return null;
  return { session, user };
}

async function bumpProgress(operatorId: string, step: number): Promise<void> {
  const clamped = Math.min(Math.max(Math.trunc(step), 1), MAX_STEP);
  const profile = await db.partnerProfile.findUnique({ where: { operatorId } });
  if (!profile) {
    await db.partnerProfile.create({ data: { operatorId, onboardingStep: clamped } });
    return;
  }
  if (clamped > profile.onboardingStep) {
    await db.partnerProfile.update({ where: { operatorId }, data: { onboardingStep: clamped } });
  }
}

async function uniqueSlug(businessName: string): Promise<string> {
  const base = slugify(businessName);
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const candidate = attempt === 0 ? base : `${base}-${attempt + 1}`;
    const exists = await db.operator.findUnique({ where: { slug: candidate }, select: { id: true } });
    if (!exists) return candidate;
  }
  return `${base}-${randomBytes(2).toString("hex")}`;
}

export async function createAccountAction(input: {
  name: string;
  email: string;
  password: string;
  phone?: string;
  businessName: string;
}): Promise<ActionResult<{ name: string; email: string }>> {
  const limit = rateLimit(`signup:${clientIp(await headers())}`, 8, 10 * 60_000);
  if (!limit.allowed) {
    return { ok: false, error: "Too many attempts from this connection. Please wait a few minutes and try again." };
  }

  const parsed = onboardingAccountSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Please check the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
  }
  const data = parsed.data;

  const existing = await db.user.findUnique({ where: { email: data.email }, select: { id: true } });
  if (existing) {
    return {
      ok: false,
      error: "An account with this email already exists. Sign in instead.",
      fieldErrors: { email: "An account with this email already exists. Sign in instead." },
    };
  }

  try {
    const passwordHash = await hashPassword(data.password);
    const slug = await uniqueSlug(data.businessName);
    const { operator, user } = await db.$transaction(async (tx) => {
      const operator = await tx.operator.create({
        data: {
          name: data.businessName,
          slug,
          email: data.email,
          phone: data.phone || null,
        },
      });
      const user = await tx.user.create({
        data: {
          email: data.email,
          name: data.name,
          passwordHash,
          role: "OPERATOR",
          operatorId: operator.id,
        },
      });
      await tx.partnerProfile.create({
        data: { operatorId: operator.id, onboardingStep: 2 },
      });
      return { operator, user };
    });

    await startSession({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      operatorId: operator.id,
    });
    await logAudit({
      operatorId: operator.id,
      userId: user.id,
      action: "partner.signup",
      entity: "Operator",
      entityId: operator.id,
      detail: { onboarding: true },
    });
    return { ok: true, data: { name: user.name, email: user.email } };
  } catch (error) {
    console.error("[onboarding] account creation failed", error);
    return { ok: false, error: "We couldn’t create your account just now. Please try again." };
  }
}

export async function saveCategoryAction(category: string): Promise<ActionResult> {
  const ctx = await requireOperator();
  if (!ctx) return { ok: false, error: "Your session has expired. Please sign in again." };
  if (!isProviderCategory(category)) {
    return { ok: false, error: "Choose a provider category to continue." };
  }
  try {
    const profile = await db.partnerProfile.findUnique({ where: { operatorId: ctx.session.operatorId } });
    if (!profile) {
      await db.partnerProfile.create({
        data: { operatorId: ctx.session.operatorId, category, onboardingStep: 3 },
      });
    } else {
      await db.partnerProfile.update({
        where: { operatorId: ctx.session.operatorId },
        data: { category, onboardingStep: Math.max(profile.onboardingStep, 3) },
      });
    }
    return { ok: true };
  } catch (error) {
    console.error("[onboarding] category save failed", error);
    return { ok: false, error: "We couldn’t save your category. Please try again." };
  }
}

export async function saveProfileAction(input: {
  businessName: string;
  category: string;
  headline: string;
  bio: string;
  city: string;
  region: string;
  languages?: string;
  website?: string;
  logoUploadId: string | null;
  coverUploadId: string | null;
}): Promise<ActionResult> {
  const ctx = await requireOperator();
  if (!ctx) return { ok: false, error: "Your session has expired. Please sign in again." };

  const parsed = onboardingProfileSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Please check the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
  }
  if (!isProviderCategory(parsed.data.category)) {
    return { ok: false, error: "Choose your provider category first." };
  }
  const data = parsed.data;
  const operatorId = ctx.session.operatorId;

  try {
    if (input.logoUploadId) {
      const logo = await db.upload.findFirst({
        where: { id: input.logoUploadId, operatorId, kind: "logo" },
        select: { id: true },
      });
      if (!logo) return { ok: false, error: "Your logo upload could not be verified. Please upload it again." };
    }
    if (input.coverUploadId) {
      const cover = await db.upload.findFirst({
        where: { id: input.coverUploadId, operatorId, kind: "cover" },
        select: { id: true },
      });
      if (!cover) return { ok: false, error: "Your cover image upload could not be verified. Please upload it again." };
    }

    const profile = await db.partnerProfile.findUnique({ where: { operatorId } });
    const nextStep = Math.max(profile?.onboardingStep ?? 1, 4);

    await db.$transaction([
      db.operator.update({
        where: { id: operatorId },
        data: { name: data.businessName, website: data.website || null },
      }),
      db.partnerProfile.upsert({
        where: { operatorId },
        create: {
          operatorId,
          category: data.category,
          headline: data.headline,
          bio: data.bio,
          city: data.city,
          region: data.region,
          languages: data.languages || null,
          logoUploadId: input.logoUploadId,
          coverUploadId: input.coverUploadId,
          onboardingStep: nextStep,
        },
        update: {
          category: data.category,
          headline: data.headline,
          bio: data.bio,
          city: data.city,
          region: data.region,
          languages: data.languages || null,
          logoUploadId: input.logoUploadId,
          coverUploadId: input.coverUploadId,
          onboardingStep: nextStep,
        },
      }),
    ]);
    return { ok: true };
  } catch (error) {
    console.error("[onboarding] profile save failed", error);
    return { ok: false, error: "We couldn’t save your profile. Please try again." };
  }
}

export async function saveVerificationAction(input: {
  mode: "submit" | "later";
  documents: { type: string; uploadId: string }[];
}): Promise<ActionResult<{ verificationStatus: string; submitted: boolean }>> {
  const ctx = await requireOperator();
  if (!ctx) return { ok: false, error: "Your session has expired. Please sign in again." };
  const operatorId = ctx.session.operatorId;

  try {
    const profile = await db.partnerProfile.findUnique({ where: { operatorId } });
    if (!profile || !profile.category || !isProviderCategory(profile.category)) {
      return { ok: false, error: "Choose your category and complete your profile first." };
    }
    const category = profile.category as ProviderCategoryId;
    const definitions = VERIFICATION_DOCUMENTS[category];
    const byType = new Map(definitions.map((doc) => [doc.type, doc]));

    const wanted = new Map<string, string>();
    for (const doc of input.documents) {
      if (!byType.has(doc.type)) return { ok: false, error: "An unknown document type was submitted." };
      if (typeof doc.uploadId === "string" && doc.uploadId.length > 0) wanted.set(doc.type, doc.uploadId);
    }

    if (wanted.size > 0) {
      const ids = Array.from(new Set(wanted.values()));
      const uploads = await db.upload.findMany({
        where: { id: { in: ids }, operatorId, kind: "document" },
        select: { id: true },
      });
      const valid = new Set(uploads.map((u) => u.id));
      for (const uploadId of wanted.values()) {
        if (!valid.has(uploadId)) {
          return { ok: false, error: "One of your uploads could not be verified. Please upload the file again." };
        }
      }
    }

    const required = definitions.filter((doc) => doc.required);
    const missing = required.filter((doc) => !wanted.has(doc.type));
    if (input.mode === "submit" && missing.length > 0) {
      return {
        ok: false,
        error: `Please upload the required documents: ${missing.map((doc) => doc.label).join(", ")} — or choose “Finish verification later”.`,
        fieldErrors: { documents: missing.map((doc) => doc.type).join(",") },
      };
    }

    const now = new Date();
    const allRequired = missing.length === 0 && required.length > 0 ? true : required.length === 0 && wanted.size > 0;
    const status = allRequired ? "PENDING" : "NOT_SUBMITTED";

    await db.$transaction(async (tx) => {
      await tx.verificationDocument.deleteMany({
        where: { profileId: profile.id, type: { notIn: Array.from(wanted.keys()) } },
      });
      for (const [type, uploadId] of wanted) {
        await tx.verificationDocument.deleteMany({ where: { profileId: profile.id, type } });
        await tx.verificationDocument.create({
          data: {
            operatorId,
            profileId: profile.id,
            uploadId,
            type,
            label: byType.get(type)?.label ?? "Supporting document",
            status: "SUBMITTED",
          },
        });
      }
      await tx.partnerProfile.update({
        where: { id: profile.id },
        data: {
          verificationStatus: status,
          verificationNote: allRequired ? null : profile.verificationStatus === "REJECTED" ? profile.verificationNote : null,
          verificationSubmittedAt: allRequired ? now : null,
          onboardingStep: Math.max(profile.onboardingStep, 5),
        },
      });
    });

    if (allRequired) {
      await logAudit({
        operatorId,
        userId: ctx.session.id,
        action: "partner.verification.submitted",
        entity: "PartnerProfile",
        entityId: profile.id,
        detail: { documents: wanted.size, category },
      });
    }

    return { ok: true, data: { verificationStatus: status, submitted: allRequired } };
  } catch (error) {
    console.error("[onboarding] verification save failed", error);
    return { ok: false, error: "We couldn’t save your documents. Please try again." };
  }
}

export async function saveProgressAction(step: number): Promise<ActionResult> {
  const ctx = await requireOperator();
  if (!ctx) return { ok: false, error: "Your session has expired. Please sign in again." };
  try {
    await bumpProgress(ctx.session.operatorId, step);
    return { ok: true };
  } catch (error) {
    console.error("[onboarding] progress save failed", error);
    return { ok: false, error: "We couldn’t save your progress. Please try again." };
  }
}

export async function submitOnboardingAction(input: {
  planId: string;
  category: string;
  billingCycle: string;
  termsAccepted: boolean;
}): Promise<ActionResult<{ orderId: string; free: boolean }>> {
  const ctx = await requireOperator();
  if (!ctx) return { ok: false, error: "Your session has expired. Please sign in again." };
  if (!input.termsAccepted) {
    return { ok: false, error: "Please accept the terms and renewal conditions to continue." };
  }
  if (!isProviderCategory(input.category)) {
    return { ok: false, error: "Choose a valid provider category." };
  }
  const operatorId = ctx.session.operatorId;
  const cycle = isBillingCycle(input.billingCycle) ? input.billingCycle : "monthly";

  try {
    const [plans, sub] = await Promise.all([
      getPlans(),
      db.subscription.findUnique({ where: { operatorId } }),
    ]);
    const plan = plans.find((p) => p.id === input.planId);
    if (!plan) return { ok: false, error: "That plan is no longer available." };
    if (plan.customPricing) {
      return { ok: false, error: "Enterprise plans are tailored with our team — send us a message and we’ll prepare a proposal." };
    }

    let kind: "new" | "renewal" | "change" = "new";
    if (sub && isUsable(effectiveStatus(sub).status)) {
      const sameSelection =
        sub.planId === plan.id &&
        sub.category === input.category &&
        (plan.free || sub.billingCycle === cycle);
      kind = sameSelection ? "renewal" : "change";
    }

    const result = await createOrder({
      operatorId,
      planId: plan.id,
      category: input.category,
      billingCycle: cycle,
      kind,
      actor: ctx.user.email,
      termsAccepted: true,
    });
    if (!result.ok) return { ok: false, error: result.error };

    const profile = await db.partnerProfile.findUnique({ where: { operatorId } });
    const now = new Date();
    if (!profile) {
      await db.partnerProfile.create({
        data: {
          operatorId,
          category: input.category,
          verificationStatus: "NOT_SUBMITTED",
          onboardingStep: MAX_STEP,
          onboardingCompletedAt: now,
        },
      });
    } else {
      await db.partnerProfile.update({
        where: { operatorId },
        data: { onboardingStep: MAX_STEP, onboardingCompletedAt: profile.onboardingCompletedAt ?? now },
      });
    }

    return { ok: true, data: { orderId: result.orderId, free: result.free } };
  } catch (error) {
    console.error("[onboarding] order creation failed", error);
    return { ok: false, error: "We couldn’t create your order just now. Please try again." };
  }
}
