import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth", () => ({ getSession: vi.fn(async () => null) }));
vi.mock("@/lib/subscription/service", () => ({ getPlanContext: vi.fn() }));
vi.mock("@/lib/subscription/config", () => ({ isPlatformAdmin: vi.fn(() => false) }));
vi.mock("@/lib/subscription/plans", () => ({ getPlans: vi.fn(async () => []) }));

import { emptyEntitlement, type HelpEntitlement } from "@/lib/help/access";
import { evaluateTutorialAccess, tutorialBadgeLabel, videoStateOf } from "../access";

function partner(overrides: Partial<HelpEntitlement> = {}): HelpEntitlement {
  return {
    signedIn: true,
    isAdmin: false,
    effectivePlanId: "professional",
    planName: "Professional",
    status: "ACTIVE",
    lapsed: false,
    ...overrides,
  };
}

const PLAN_NAMES = { starter: "Starter", professional: "Professional", growth: "Business Growth" };
const OPTIONS = { publicFreeGuides: false, planNames: PLAN_NAMES };
const FREE_LESSON = { status: "PUBLISHED", access: "FREE", planIds: [] };
const PAID_LESSON = { status: "PUBLISHED", access: "PLANS", planIds: ["professional", "growth"] };

describe("evaluateTutorialAccess", () => {
  it("keeps free lessons behind sign-in unless an admin opened them up", () => {
    const closed = evaluateTutorialAccess(FREE_LESSON, emptyEntitlement(), OPTIONS);
    expect(closed.allowed).toBe(false);
    expect(closed.reason).toBe("LOGIN_REQUIRED");
    expect(closed.message).toContain("tutorial");

    const open = evaluateTutorialAccess(FREE_LESSON, emptyEntitlement(), { ...OPTIONS, publicFreeGuides: true });
    expect(open.allowed).toBe(true);
    expect(open.reason).toBe("PUBLIC_FREE");
  });

  it("gives every signed-in partner the free lessons, even on a lapsed plan", () => {
    expect(evaluateTutorialAccess(FREE_LESSON, partner({ effectivePlanId: "starter", planName: "Starter", status: "NONE" }), OPTIONS).reason).toBe("FREE");
    const lapsed = evaluateTutorialAccess(
      FREE_LESSON,
      partner({ effectivePlanId: "starter", planName: "Starter", status: "EXPIRED", lapsed: true }),
      OPTIONS,
    );
    expect(lapsed.allowed).toBe(true);
    expect(lapsed.reason).toBe("FREE");
  });

  it("never leaks a plan-gated lesson to guests, whatever the public-free setting", () => {
    for (const publicFreeGuides of [false, true]) {
      const result = evaluateTutorialAccess(PAID_LESSON, emptyEntitlement(), { ...OPTIONS, publicFreeGuides });
      expect(result.allowed).toBe(false);
      expect(result.reason).toBe("LOGIN_REQUIRED");
    }
  });

  it("unlocks plan lessons from the server-side subscription only", () => {
    const included = evaluateTutorialAccess(PAID_LESSON, partner(), OPTIONS);
    expect(included).toMatchObject({ allowed: true, reason: "INCLUDED" });
    expect(included.label).toContain("Professional");

    const otherPlan = evaluateTutorialAccess(PAID_LESSON, partner({ effectivePlanId: "starter", planName: "Starter" }), OPTIONS);
    expect(otherPlan.allowed).toBe(false);
    expect(otherPlan.reason).toBe("PLAN_NOT_INCLUDED");
    expect(otherPlan.message).toMatch(/Professional|Business Growth/);

    const unpaid = evaluateTutorialAccess(
      PAID_LESSON,
      partner({ effectivePlanId: "starter", planName: "Starter", status: "EXPIRED", lapsed: true }),
      OPTIONS,
    );
    expect(unpaid.allowed).toBe(false);
    expect(unpaid.reason).toBe("SUBSCRIPTION_INACTIVE");

    const none = evaluateTutorialAccess(PAID_LESSON, partner({ effectivePlanId: null, planName: null }), OPTIONS);
    expect(none.allowed).toBe(false);
    expect(none.reason).toBe("SUBSCRIPTION_REQUIRED");
  });

  it("restricts drafts and archived lessons to platform admins", () => {
    const draft = { status: "DRAFT", access: "FREE", planIds: [] };
    expect(evaluateTutorialAccess(draft, partner(), OPTIONS).reason).toBe("NOT_PUBLISHED");

    const preview = evaluateTutorialAccess(draft, partner({ isAdmin: true }), OPTIONS);
    expect(preview).toMatchObject({ allowed: true, reason: "PREVIEW", label: "Admin preview" });
  });

  it("names the plans a locked lesson belongs to so the learner knows what to buy", () => {
    const result = evaluateTutorialAccess(PAID_LESSON, partner({ effectivePlanId: "starter", planName: "Starter" }), OPTIONS);
    expect(result.message).toContain("Business Growth and Professional");
  });
});

describe("videoStateOf", () => {
  it("only reports a playable lesson when a YouTube id exists", () => {
    expect(videoStateOf({ youtubeId: "dQw4w9WgXcQ", comingSoon: true })).toBe("ready");
    expect(videoStateOf({ youtubeId: "dQw4w9WgXcQ", comingSoon: false })).toBe("ready");
    expect(videoStateOf({ youtubeId: null, comingSoon: true })).toBe("coming-soon");
    expect(videoStateOf({ youtubeId: null, comingSoon: false })).toBe("not-configured");
  });
});

describe("tutorialBadgeLabel", () => {
  const allow = (reason: "FREE" | "PUBLIC_FREE" | "INCLUDED" | "PREVIEW", label = "Included in Professional") => ({
    allowed: true,
    reason,
    label,
    message: "",
  });

  it("labels an unwritten video honestly instead of claiming a lesson is watchable", () => {
    expect(tutorialBadgeLabel({ access: "FREE", comingSoon: true, youtubeId: null }, allow("FREE", "Free tutorial"))).toBe(
      "Free tutorial · video coming soon",
    );
    expect(tutorialBadgeLabel({ access: "PLANS", comingSoon: false, youtubeId: "dQw4w9WgXcQ" }, allow("INCLUDED"))).toBe(
      "Included in Professional",
    );
    expect(tutorialBadgeLabel({ access: "PLANS", comingSoon: true, youtubeId: null }, allow("PREVIEW"))).toBe(
      "Admin preview · video coming soon",
    );
  });

  it("uses learner-facing wording when access is denied", () => {
    const denied = (reason: string) => ({ allowed: false, reason, label: "Locked", message: "" }) as never;
    expect(tutorialBadgeLabel(PAID_LESSON as never, denied("LOGIN_REQUIRED"))).toBe("Sign in to learn");
    expect(tutorialBadgeLabel(PAID_LESSON as never, denied("SUBSCRIPTION_REQUIRED"))).toBe("Active plan required");
    expect(tutorialBadgeLabel(PAID_LESSON as never, denied("SUBSCRIPTION_INACTIVE"))).toBe("Subscription inactive");
    expect(tutorialBadgeLabel(PAID_LESSON as never, denied("PLAN_NOT_INCLUDED"))).toBe("Not in current plan");
    expect(tutorialBadgeLabel(PAID_LESSON as never, denied("NOT_PUBLISHED"))).toBe("Not published");
  });
});
