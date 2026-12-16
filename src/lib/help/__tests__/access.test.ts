import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth", () => ({ getSession: vi.fn() }));
vi.mock("@/lib/subscription/config", () => ({ isPlatformAdmin: vi.fn(() => false) }));

import { emptyEntitlement, evaluateHelpAccess, type HelpEntitlement } from "../access";

function signedIn(overrides: Partial<HelpEntitlement> = {}): HelpEntitlement {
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

const PLAN_NAMES = { starter: "Starter", professional: "Professional", business_growth: "Business Growth" };
const OPTIONS = { publicFreeGuides: false, planNames: PLAN_NAMES };
const PAID_GUIDE = { status: "PUBLISHED", access: "PLANS", planIds: ["professional", "business_growth"] };
const FREE_GUIDE = { status: "PUBLISHED", access: "FREE", planIds: [] };

describe("evaluateHelpAccess", () => {
  it("handles free guides for guests and signed-in partners", () => {
    const guestClosed = evaluateHelpAccess(FREE_GUIDE, emptyEntitlement(), OPTIONS);
    expect(guestClosed.allowed).toBe(false);
    expect(guestClosed.reason).toBe("LOGIN_REQUIRED");

    const guestOpen = evaluateHelpAccess(FREE_GUIDE, emptyEntitlement(), { ...OPTIONS, publicFreeGuides: true });
    expect(guestOpen.allowed).toBe(true);
    expect(guestOpen.reason).toBe("PUBLIC_FREE");

    const partner = evaluateHelpAccess(FREE_GUIDE, signedIn({ effectivePlanId: "starter", planName: "Starter", status: "NONE" }), OPTIONS);
    expect(partner.allowed).toBe(true);
    expect(partner.reason).toBe("FREE");

    const lapsed = evaluateHelpAccess(
      FREE_GUIDE,
      signedIn({ effectivePlanId: "starter", planName: "Starter", status: "EXPIRED", lapsed: true }),
      OPTIONS,
    );
    expect(lapsed.allowed).toBe(true);
    expect(lapsed.reason).toBe("FREE");
  });

  it("never lets guests download or read plan-gated guides even when free guides are public", () => {
    const result = evaluateHelpAccess(PAID_GUIDE, emptyEntitlement(), { ...OPTIONS, publicFreeGuides: true });
    expect(result.allowed).toBe(false);
    expect(result.reason).toBe("LOGIN_REQUIRED");
  });

  it("allows a partner whose active plan is mapped to the guide", () => {
    const result = evaluateHelpAccess(PAID_GUIDE, signedIn(), OPTIONS);
    expect(result.allowed).toBe(true);
    expect(result.reason).toBe("INCLUDED");
    expect(result.label).toBe("Included in Professional");
  });

  it("treats a mapped plan as included regardless of a leftover lapsed flag when the plan matches", () => {
    const result = evaluateHelpAccess(
      { status: "PUBLISHED", access: "PLANS", planIds: ["starter"] },
      signedIn({ effectivePlanId: "starter", planName: "Starter", status: "EXPIRED", lapsed: true }),
      OPTIONS,
    );
    expect(result.allowed).toBe(true);
    expect(result.reason).toBe("INCLUDED");
  });

  it("locks a guide mapped only to other plans and explains which plans include it", () => {
    const result = evaluateHelpAccess(
      PAID_GUIDE,
      signedIn({ effectivePlanId: "starter", planName: "Starter", status: "NONE" }),
      OPTIONS,
    );
    expect(result.allowed).toBe(false);
    expect(result.reason).toBe("PLAN_NOT_INCLUDED");
    expect(result.message).toContain("Business Growth and Professional");
    expect(result.message).toContain("Starter");
  });

  it("reports an inactive subscription for lapsed or expired workspaces", () => {
    const expired = evaluateHelpAccess(
      PAID_GUIDE,
      signedIn({ effectivePlanId: "starter", planName: "Starter", status: "EXPIRED", lapsed: true }),
      OPTIONS,
    );
    expect(expired.allowed).toBe(false);
    expect(expired.reason).toBe("SUBSCRIPTION_INACTIVE");
    expect(expired.message).toContain("Business Growth and Professional");

    const suspended = evaluateHelpAccess(
      PAID_GUIDE,
      signedIn({ effectivePlanId: "business_growth", planName: "Business Growth", status: "SUSPENDED" }),
      OPTIONS,
    );
    expect(suspended.allowed).toBe(false);
    expect(suspended.reason).toBe("SUBSCRIPTION_INACTIVE");
  });

  it("requires an active plan when entitlement could not be resolved", () => {
    const result = evaluateHelpAccess(
      PAID_GUIDE,
      signedIn({ effectivePlanId: null, planName: null, status: "NONE" }),
      OPTIONS,
    );
    expect(result.allowed).toBe(false);
    expect(result.reason).toBe("SUBSCRIPTION_REQUIRED");
  });

  it("omits plan names from explanations when plan info is unavailable", () => {
    const notIncluded = evaluateHelpAccess(
      PAID_GUIDE,
      signedIn({ effectivePlanId: "starter", planName: "Starter", status: "NONE" }),
      { publicFreeGuides: false },
    );
    expect(notIncluded.reason).toBe("PLAN_NOT_INCLUDED");
    expect(notIncluded.message).not.toContain("undefined");
    expect(notIncluded.message).not.toContain("Professional");

    const inactive = evaluateHelpAccess(
      PAID_GUIDE,
      signedIn({ effectivePlanId: "starter", planName: "Starter", status: "CANCELLED", lapsed: true }),
      { publicFreeGuides: false },
    );
    expect(inactive.reason).toBe("SUBSCRIPTION_INACTIVE");
    expect(inactive.message).not.toContain("undefined");
  });

  it("lets platform admins preview any published guide, even when their plan does not include it", () => {
    const adminOnStarter = evaluateHelpAccess(
      PAID_GUIDE,
      signedIn({ isAdmin: true, effectivePlanId: "starter", planName: "Starter", status: "NONE" }),
      OPTIONS,
    );
    expect(adminOnStarter.allowed).toBe(true);
    expect(adminOnStarter.reason).toBe("PREVIEW");

    // Admins whose own plan includes the guide simply see the normal included status.
    const adminIncluded = evaluateHelpAccess(PAID_GUIDE, signedIn({ isAdmin: true }), OPTIONS);
    expect(adminIncluded.allowed).toBe(true);
    expect(adminIncluded.reason).toBe("INCLUDED");

    // Guests are never treated as admins.
    const guest = evaluateHelpAccess(PAID_GUIDE, emptyEntitlement(), OPTIONS);
    expect(guest.allowed).toBe(false);
  });

  it("hides unpublished guides except from platform admins", () => {
    const draft = { status: "DRAFT", access: "FREE", planIds: [] };
    const admin = evaluateHelpAccess(draft, signedIn({ isAdmin: true }), OPTIONS);
    expect(admin.allowed).toBe(true);
    expect(admin.reason).toBe("PREVIEW");

    const partner = evaluateHelpAccess(draft, signedIn(), OPTIONS);
    expect(partner.allowed).toBe(false);
    expect(partner.reason).toBe("NOT_PUBLISHED");

    const archived = evaluateHelpAccess({ ...PAID_GUIDE, status: "ARCHIVED" }, signedIn(), OPTIONS);
    expect(archived.allowed).toBe(false);
    expect(archived.reason).toBe("NOT_PUBLISHED");

    // Unknown access modes fail closed: treated as plan-gated, never as free.
    const wrongAccess = evaluateHelpAccess(
      { status: "PUBLISHED", access: "WEIRD", planIds: ["professional"] },
      signedIn({ effectivePlanId: "starter", planName: "Starter", status: "NONE" }),
      OPTIONS,
    );
    expect(wrongAccess.allowed).toBe(false);
  });
});
