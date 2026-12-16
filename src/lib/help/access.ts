/**
 * Help & Training Center access rules. Shared by pages and API routes so the
 * same server-side decision governs what renders and what downloads.
 *
 * Paid access is derived only from the workspace's subscription record via
 * `getPlanContext` — never from client state or a supplied status string.
 */
import { getSession } from "@/lib/auth";
import { getPlanContext } from "@/lib/subscription/service";
import { isUsable, type EffectiveSubscriptionStatus } from "@/lib/subscription/dates";
import { isPlatformAdmin } from "@/lib/subscription/config";
import { getPlans } from "@/lib/subscription/plans";
import type { GuideAccessView } from "./catalog";

export interface HelpEntitlement {
  signedIn: boolean;
  isAdmin: boolean;
  /** Plan whose entitlements apply right now: the usable subscription plan, or the Starter fallback id. */
  effectivePlanId: string | null;
  planName: string | null;
  status: EffectiveSubscriptionStatus;
  /** True when the workspace has a subscription record that is no longer usable. */
  lapsed: boolean;
}

export function emptyEntitlement(): HelpEntitlement {
  return {
    signedIn: false,
    isAdmin: false,
    effectivePlanId: null,
    planName: null,
    status: "NONE",
    lapsed: false,
  };
}

/** Resolve the signed-in visitor's entitlement from subscription records. */
export async function getHelpEntitlement(): Promise<HelpEntitlement> {
  const session = await getSession();
  if (!session) return emptyEntitlement();
  const isAdmin = isPlatformAdmin(session);
  try {
    const [ctx, plans] = await Promise.all([getPlanContext(session.operatorId), getPlans()]);
    const starter = plans.find((plan) => plan.free) ?? plans.find((plan) => plan.id === "starter") ?? null;
    const starterId = starter?.id ?? "starter";
    const starterName = starter?.name ?? "Starter";

    if (ctx.subscription && isUsable(ctx.effective.status)) {
      return {
        signedIn: true,
        isAdmin,
        effectivePlanId: ctx.subscription.planId,
        planName: ctx.subscription.plan.name,
        status: ctx.effective.status,
        lapsed: false,
      };
    }
    if (ctx.subscription) {
      return {
        signedIn: true,
        isAdmin,
        effectivePlanId: starterId,
        planName: starterName,
        status: ctx.effective.status,
        lapsed: true,
      };
    }
    return {
      signedIn: true,
      isAdmin,
      effectivePlanId: starterId,
      planName: starterName,
      status: "NONE",
      lapsed: false,
    };
  } catch (error) {
    console.error("[help:access] failed to resolve entitlement", error);
    // Fail closed for paid content: only platform admins keep access.
    return {
      signedIn: true,
      isAdmin,
      effectivePlanId: null,
      planName: null,
      status: "NONE",
      lapsed: false,
    };
  }
}

export interface HelpAccessInput {
  status: string;
  access: string;
  planIds: string[];
}

export interface EvaluateOptions {
  /** Whether free guides are readable without signing in (configured by an admin). */
  publicFreeGuides: boolean;
  /** Plan id → display name, used to explain which plans include a locked guide. */
  planNames?: Record<string, string>;
  /** Noun used in learner-facing copy, e.g. "guide" or "tutorial". Defaults to "guide". */
  noun?: string;
}

function planListText(planIds: string[], planNames?: Record<string, string>): string | null {
  const names = planIds
    .map((id) => planNames?.[id])
    .filter((name): name is string => Boolean(name))
    .sort((a, b) => a.localeCompare(b));
  if (names.length === 0) return null;
  if (names.length === 1) return names[0];
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

/** Pure decision function — mirrors the server-side rule used for pages and downloads. */
function evaluateHelpAccessBase(
  guide: HelpAccessInput,
  entitlement: HelpEntitlement,
  options: EvaluateOptions,
): GuideAccessView {
  const noun = (options.noun ?? "guide").trim() || "guide";
  if (guide.status !== "PUBLISHED") {
    if (entitlement.isAdmin) {
      return {
        allowed: true,
        reason: "PREVIEW",
        label: "Admin preview",
        message: `This ${noun} is not published yet. Only platform admins can preview it and download its PDF.`,
      };
    }
    return {
      allowed: false,
      reason: "NOT_PUBLISHED",
      label: "Not published",
      message: `This ${noun} is not published yet. Check back soon, or browse the published items in the Help & Training Center.`,
    };
  }

  if (guide.access === "FREE") {
    if (!entitlement.signedIn) {
      if (options.publicFreeGuides) {
        return {
          allowed: true,
          reason: "PUBLIC_FREE",
          label: "Free guide",
          message: `This ${noun} is free to read — no sign-in needed. Sign in to track your progress and unlock plan-based content.`,
        };
      }
      return {
        allowed: false,
        reason: "LOGIN_REQUIRED",
        label: "Sign in to access",
        message: `This ${noun} is free for registered partners. Sign in to read it and track your progress.`,
      };
    }
    return {
      allowed: true,
      reason: "FREE",
      label: "Free guide",
      message: `This ${noun} is free and included with every account, including the Starter plan.`,
    };
  }

  // Plan-gated guide.
  if (!entitlement.signedIn) {
    return {
      allowed: false,
      reason: "LOGIN_REQUIRED",
      label: "Sign in to access",
      message: "Sign in to your workspace to see whether your plan includes this guide.",
    };
  }

  // A suspended subscription never grants plan-gated access, even if a plan id is still attached.
  const suspended = entitlement.status === "SUSPENDED";
  const includesPlan = !suspended && Boolean(entitlement.effectivePlanId && guide.planIds.includes(entitlement.effectivePlanId));
  if (includesPlan) {
    return {
      allowed: true,
      reason: "INCLUDED",
      label: entitlement.planName ? `Included in ${entitlement.planName}` : "Included in your plan",
      message: `Your current plan includes this ${noun}.`,
    };
  }

  if (entitlement.lapsed || entitlement.status === "EXPIRED" || entitlement.status === "CANCELLED" || entitlement.status === "SUSPENDED") {
    const required = planListText(guide.planIds, options.planNames);
    return {
      allowed: false,
      reason: "SUBSCRIPTION_INACTIVE",
      label: "Subscription inactive",
      message: required
        ? `This ${noun} is included in ${required}. Your subscription is no longer active, so the workspace is on Starter access. Renew or choose a plan under Subscription to unlock it — free content stays available.`
        : `Your subscription is no longer active, so this ${noun} is locked. Renew or choose a plan under Subscription to unlock it — free content stays available.`,
    };
  }

  if (!entitlement.effectivePlanId) {
    return {
      allowed: false,
      reason: "SUBSCRIPTION_REQUIRED",
      label: "Active plan required",
      message: `An active subscription is required to read this ${noun}. Check your plan and billing under Subscription, or contact our team for help.`,
    };
  }

  const required = planListText(guide.planIds, options.planNames);
  const current = entitlement.planName ? ` Your current plan is ${entitlement.planName}.` : "";
  return {
    allowed: false,
    reason: "PLAN_NOT_INCLUDED",
    label: "Not in current plan",
    message: required
      ? `This ${noun} is included in ${required} and is not part of your current plan.${current} You can compare plans under Subscription → Plans, or continue with the content included in your plan.`
      : `This ${noun} is not included in your current plan.${current} You can compare plans under Subscription → Plans, or continue with the content included in your plan.`,
  };
}

/**
 * Platform admins can always preview every published guide, even when their own
 * workspace plan would not include it, so the admin editor's preview matches reality.
 */
export function evaluateHelpAccess(
  guide: HelpAccessInput,
  entitlement: HelpEntitlement,
  options: EvaluateOptions,
): GuideAccessView {
  const result = evaluateHelpAccessBase(guide, entitlement, options);
  if (!result.allowed && entitlement.isAdmin && guide.status === "PUBLISHED") {
    return {
      allowed: true,
      reason: "PREVIEW",
      label: "Admin preview",
      message: "Admin preview — partner access rules are bypassed for your platform admin account.",
    };
  }
  return result;
}

/** Convenience wrapper: loads plan names once and resolves a guide's access. */
export async function resolveGuideAccessFor(
  guide: HelpAccessInput,
  entitlement: HelpEntitlement,
  publicFreeGuides: boolean,
  noun?: string,
): Promise<GuideAccessView> {
  let planNames: Record<string, string> | undefined;
  if (guide.status === "PUBLISHED" && guide.access !== "FREE") {
    try {
      const plans = await getPlans();
      planNames = Object.fromEntries(plans.map((plan) => [plan.id, plan.name]));
    } catch {
      planNames = undefined;
    }
  }
  return evaluateHelpAccess(guide, entitlement, { publicFreeGuides, planNames, noun });
}
