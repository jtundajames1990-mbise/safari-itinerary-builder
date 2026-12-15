import { describe, expect, it } from "vitest";
import { PLAN_SEEDS } from "../catalog";
import {
  annualSavings,
  annualSavingsOf,
  computeOrderTotals,
  computeTaxCents,
  formatCents,
  limitText,
  planQuote,
  resolvePlan,
  type PlanView,
} from "../pricing";

function plan(overrides: Partial<PlanView> = {}): PlanView {
  return {
    id: "test",
    name: "Test Plan",
    tagline: "Tagline",
    description: "Description",
    audience: "Audience",
    currency: "USD",
    monthlyPriceCents: 2900,
    annualPriceCents: 29000,
    free: false,
    customPricing: false,
    recommended: false,
    sortOrder: 1,
    listingLimit: 15,
    staffLimit: 3,
    featuredPlacements: 2,
    analyticsLevel: "standard",
    supportLevel: "email",
    entitlements: {},
    features: [],
    categoryFeatures: {},
    excluded: [],
    categories: [],
    ...overrides,
  };
}

describe("resolvePlan", () => {
  it("uses the base price when the category has no override", () => {
    const resolved = resolvePlan(plan(), "tour_operator");
    expect(resolved.effectiveMonthlyCents).toBe(2900);
    expect(resolved.effectiveAnnualCents).toBe(29000);
  });

  it("uses the category override when configured", () => {
    const p = plan({
      categories: [{ category: "accommodation_provider", monthlyPriceCents: 3900, annualPriceCents: 39000 }],
    });
    expect(resolvePlan(p, "accommodation_provider").effectiveMonthlyCents).toBe(3900);
    expect(resolvePlan(p, "tour_operator").effectiveMonthlyCents).toBe(2900);
  });

  it("merges category-specific features for the chosen category only", () => {
    const p = plan({ categoryFeatures: { guide: ["Guide feature"] } });
    expect(resolvePlan(p, "guide").resolvedFeatures).toEqual(["Guide feature"]);
    expect(resolvePlan(p, "photographer").resolvedFeatures).toEqual([]);
  });
});

describe("planQuote", () => {
  it("quotes a monthly plan at its monthly price with no discount", () => {
    const q = planQuote(resolvePlan(plan()), "monthly")!;
    expect(q.months).toBe(1);
    expect(q.listSubtotalCents).toBe(2900);
    expect(q.discountCents).toBe(0);
    expect(q.subtotalCents).toBe(2900);
    expect(q.discountLabel).toBeNull();
  });

  it("quotes an annual plan with the exact annual saving (two months free)", () => {
    const q = planQuote(resolvePlan(plan()), "annual")!;
    expect(q.months).toBe(12);
    expect(q.listSubtotalCents).toBe(34800);
    expect(q.discountCents).toBe(5800);
    expect(q.subtotalCents).toBe(29000);
    expect(q.monthlyEquivalentCents).toBe(2417);
    expect(q.monthsFree).toBe(2);
    expect(q.savingsPct).toBe(17);
    expect(q.discountLabel).toContain("2 months free");
  });

  it("uses the category price for both cycles", () => {
    const p = plan({
      categories: [{ category: "accommodation_provider", monthlyPriceCents: 9900, annualPriceCents: 99000 }],
    });
    const resolved = resolvePlan(p, "accommodation_provider");
    expect(planQuote(resolved, "monthly")!.subtotalCents).toBe(9900);
    expect(planQuote(resolved, "annual")!.subtotalCents).toBe(99000);
    expect(annualSavings(resolved)!.cents).toBe(19800);
  });

  it("returns null for custom-priced plans", () => {
    const resolved = resolvePlan(plan({ customPricing: true, monthlyPriceCents: null, annualPriceCents: null }));
    expect(planQuote(resolved, "monthly")).toBeNull();
    expect(planQuote(resolved, "annual")).toBeNull();
  });

  it("eventually gives every seeded, priced plan consistent monthly/annual quotes", () => {
    for (const seed of PLAN_SEEDS) {
      if (seed.free || seed.customPricing) continue;
      const view = plan({
        id: seed.id,
        monthlyPriceCents: seed.monthlyPriceCents,
        annualPriceCents: seed.annualPriceCents,
        categories: Object.entries(seed.categoryPrices).map(([category, price]) => ({
          category,
          monthlyPriceCents: price!.monthlyPriceCents,
          annualPriceCents: price!.annualPriceCents,
        })),
      });
      for (const category of ["tour_operator", "guide", "photographer", "vehicle_provider", "accommodation_provider", "experience_organizer"]) {
        const resolved = resolvePlan(view, category);
        const monthly = planQuote(resolved, "monthly")!;
        const annual = planQuote(resolved, "annual")!;
        expect(monthly.subtotalCents).toBe(resolved.effectiveMonthlyCents);
        expect(annual.subtotalCents).toBe(resolved.effectiveAnnualCents);
        expect(annual.listSubtotalCents - annual.discountCents).toBe(annual.subtotalCents);
        expect(annual.subtotalCents).toBeLessThanOrEqual(monthly.subtotalCents * 12);
      }
    }
  });
});

describe("annualSavingsOf", () => {
  it("computes savings and whole free months", () => {
    expect(annualSavingsOf(7900, 79000)).toEqual({ cents: 15800, pct: 17, monthsFree: 2 });
  });

  it("returns null when annual is not cheaper or prices are missing", () => {
    expect(annualSavingsOf(2900, 34800)).toBeNull();
    expect(annualSavingsOf(null, 29000)).toBeNull();
    expect(annualSavingsOf(0, 0)).toBeNull();
  });
});

describe("tax and totals", () => {
  it("computes tax on the discounted subtotal, rounded to the cent", () => {
    expect(computeTaxCents(29000, 18)).toBe(5220);
    expect(computeTaxCents(1000, 18)).toBe(180);
    expect(computeTaxCents(333, 7.5)).toBe(25);
    expect(computeTaxCents(1000, 0)).toBe(0);
  });

  it("totals = subtotal − discount + tax", () => {
    const totals = computeOrderTotals({ subtotalCents: 34800, discountCents: 5800, taxRatePct: 18 });
    expect(totals).toEqual({ discountedSubtotalCents: 29000, taxCents: 5220, totalCents: 34220 });
  });
});

describe("formatting helpers", () => {
  it("formats whole and fractional amounts", () => {
    expect(formatCents(2900)).toBe("$29");
    expect(formatCents(29050)).toBe("$290.50");
    expect(formatCents(0)).toBe("$0");
    expect(formatCents(null)).toBe("—");
  });

  it("renders limits", () => {
    expect(limitText(15)).toBe("15");
    expect(limitText(null)).toBe("Unlimited");
  });
});
