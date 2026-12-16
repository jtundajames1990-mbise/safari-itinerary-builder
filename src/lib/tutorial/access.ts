/**
 * Lesson access rules for the Tutorials & Learning Center. Entitlement comes
 * from the same server-side subscription resolution as the Help & Training
 * Center, so a paid lesson can never be unlocked from the browser.
 */
import { evaluateHelpAccess, getHelpEntitlement, resolveGuideAccessFor, type HelpEntitlement } from "@/lib/help/access";
import type { GuideAccessView } from "@/lib/help/catalog";
import { getPlans } from "@/lib/subscription/plans";

export type { HelpEntitlement };
export { getHelpEntitlement as getTutorialEntitlement };

export interface TutorialAccessInput {
  status: string;
  access: string;
  planIds: string[];
}

export function evaluateTutorialAccess(
  tutorial: TutorialAccessInput,
  entitlement: HelpEntitlement,
  options: { publicFreeGuides: boolean; planNames?: Record<string, string> },
): GuideAccessView {
  return evaluateHelpAccess(tutorial, entitlement, { ...options, noun: "tutorial" });
}

/** Convenience wrapper used by pages and the PDF route. */
export async function resolveTutorialAccessFor(
  tutorial: TutorialAccessInput,
  entitlement: HelpEntitlement,
  publicFreeGuides: boolean,
): Promise<GuideAccessView> {
  return resolveGuideAccessFor(tutorial, entitlement, publicFreeGuides, "tutorial");
}

export type VideoState = "ready" | "coming-soon" | "not-configured";

/**
 * Whether the lesson's player can render. A published lesson without a YouTube
 * id is always shown as unavailable rather than embedding a placeholder video.
 */
export function videoStateOf(tutorial: { youtubeId: string | null; comingSoon: boolean }): VideoState {
  if (!tutorial.youtubeId) return tutorial.comingSoon ? "coming-soon" : "not-configured";
  return "ready";
}

export function tutorialBadgeLabel(
  tutorial: { access: string; comingSoon: boolean; youtubeId: string | null },
  access: GuideAccessView,
): string {
  if (!access.allowed) {
    if (access.reason === "LOGIN_REQUIRED") return "Sign in to learn";
    if (access.reason === "SUBSCRIPTION_INACTIVE") return "Subscription inactive";
    if (access.reason === "SUBSCRIPTION_REQUIRED") return "Active plan required";
    if (access.reason === "PLAN_NOT_INCLUDED") return "Not in current plan";
    if (access.reason === "NOT_PUBLISHED") return "Not published";
    return access.label;
  }
  const pending = tutorial.comingSoon || !tutorial.youtubeId;
  const suffix = pending ? " · video coming soon" : "";
  if (access.reason === "PREVIEW") return `Admin preview${suffix}`;
  if (tutorial.access === "FREE") return `Free tutorial${suffix}`;
  return `${access.label}${suffix}`;
}


export async function loadPlanNames(): Promise<Record<string, string>> {
  try {
    const plans = await getPlans();
    return Object.fromEntries(plans.map((plan) => [plan.id, plan.name]));
  } catch {
    return {};
  }
}
