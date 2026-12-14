import { describe, expect, it } from "vitest";
import { computePricing, computeUnits, roundMoney } from "../pricing";
import type { CostItemInput, PricingConfig } from "../pricing";

const baseConfig: PricingConfig = {
  currency: "USD",
  adults: 2,
  children: 1,
  tripDays: 5,
  tripNights: 4,
  markupPct: 0,
  taxRatePct: 0,
  taxInclusive: false,
  depositPct: 0,
};

function item(overrides: Partial<CostItemInput>): CostItemInput {
  return {
    id: overrides.id ?? "item-1",
    label: overrides.label ?? "Item",
    category: overrides.category ?? "OTHER",
    basis: overrides.basis ?? "PER_TRIP",
    unitPrice: overrides.unitPrice ?? 0,
    quantity: overrides.quantity ?? null,
    nights: overrides.nights ?? null,
    days: overrides.days ?? null,
    optional: overrides.optional ?? false,
  };
}

const trip = { adults: 2, children: 1, tripDays: 5, tripNights: 4 };

describe("computeUnits", () => {
  it("per person covers adults and children", () => {
    expect(computeUnits({ basis: "PER_PERSON" }, trip)).toBe(3);
  });
  it("per adult and per child", () => {
    expect(computeUnits({ basis: "PER_ADULT" }, trip)).toBe(2);
    expect(computeUnits({ basis: "PER_CHILD" }, trip)).toBe(1);
  });
  it("per room per night", () => {
    expect(computeUnits({ basis: "PER_ROOM_NIGHT", quantity: 2 }, trip)).toBe(8);
    expect(computeUnits({ basis: "PER_ROOM_NIGHT", quantity: 2, nights: 3 }, trip)).toBe(6);
  });
  it("per vehicle per day", () => {
    expect(computeUnits({ basis: "PER_VEHICLE_DAY", quantity: 2 }, trip)).toBe(10);
    expect(computeUnits({ basis: "PER_VEHICLE_DAY", quantity: 2, days: 4 }, trip)).toBe(8);
  });
  it("group, trip, activity and custom", () => {
    expect(computeUnits({ basis: "PER_GROUP" }, trip)).toBe(1);
    expect(computeUnits({ basis: "PER_TRIP" }, trip)).toBe(1);
    expect(computeUnits({ basis: "PER_ACTIVITY" }, trip)).toBe(3);
    expect(computeUnits({ basis: "PER_ACTIVITY", quantity: 2 }, trip)).toBe(2);
    expect(computeUnits({ basis: "CUSTOM", quantity: 7 }, trip)).toBe(7);
  });
});

describe("cost aggregation", () => {
  it("sums distinct cost items once each", () => {
    const result = computePricing(baseConfig, [
      item({ id: "a", label: "Lodge", basis: "PER_GROUP", unitPrice: 1000 }),
      item({ id: "b", label: "Park fees", basis: "PER_PERSON", unitPrice: 100 }),
    ]);
    expect(result.totalCost).toBe(1300);
  });

  it("excludes optional items from totals but reports them", () => {
    const result = computePricing(baseConfig, [
      item({ id: "a", basis: "PER_TRIP", unitPrice: 1000 }),
      item({ id: "b", basis: "PER_PERSON", unitPrice: 50, optional: true }),
    ]);
    expect(result.totalCost).toBe(1000);
    expect(result.optionalCost).toBe(150);
    expect(result.lines).toHaveLength(1);
    expect(result.optionalLines).toHaveLength(1);
  });

  it("applies room/night and vehicle/day quantities", () => {
    const result = computePricing(baseConfig, [
      item({ id: "a", basis: "PER_ROOM_NIGHT", quantity: 2, nights: 3, unitPrice: 200 }),
      item({ id: "b", basis: "PER_VEHICLE_DAY", quantity: 2, days: 4, unitPrice: 150 }),
    ]);
    expect(result.totalCost).toBe(1200 + 1200);
  });
});

describe("markup vs margin", () => {
  it("distinguishes markup from margin", () => {
    const result = computePricing(
      { ...baseConfig, markupPct: 25 },
      [item({ basis: "PER_TRIP", unitPrice: 1000 })],
    );
    expect(result.totalSelling).toBe(1250);
    expect(result.grossProfit).toBe(250);
    expect(result.effectiveMarkupPct).toBe(25);
    expect(result.marginPct).toBe(20);
  });
});

describe("taxes", () => {
  it("adds tax on top when tax-exclusive", () => {
    const result = computePricing(
      { ...baseConfig, markupPct: 25, taxRatePct: 10, taxInclusive: false },
      [item({ basis: "PER_TRIP", unitPrice: 1000 })],
    );
    expect(result.netSelling).toBe(1250);
    expect(result.taxAmount).toBe(125);
    expect(result.totalSelling).toBe(1375);
  });

  it("extracts tax when tax-inclusive", () => {
    const result = computePricing(
      { ...baseConfig, markupPct: 25, taxRatePct: 10, taxInclusive: true },
      [item({ basis: "PER_TRIP", unitPrice: 1000 })],
    );
    expect(result.totalSelling).toBe(1250);
    expect(result.taxAmount).toBe(113.64);
    expect(result.netSelling).toBe(1136.36);
  });

  it("does not hardcode a tax rate", () => {
    const result = computePricing(baseConfig, [item({ basis: "PER_TRIP", unitPrice: 1000 })]);
    expect(result.taxAmount).toBe(0);
    expect(result.totalSelling).toBe(1000);
  });
});

describe("discounts, fees and supplements", () => {
  it("applies a percentage discount to selling price", () => {
    const result = computePricing(
      { ...baseConfig, markupPct: 25, discount: { type: "percent", value: 10 } },
      [item({ basis: "PER_TRIP", unitPrice: 1000 })],
    );
    expect(result.baseSelling).toBe(1250);
    expect(result.discountAmount).toBe(125);
    expect(result.totalSelling).toBe(1125);
  });

  it("applies fixed, percentage and per-person fees", () => {
    const result = computePricing(
      {
        ...baseConfig,
        markupPct: 25,
        discount: { type: "percent", value: 10 },
        fixedFee: 50,
        feeRatePct: 2,
        perPersonFee: 10,
      },
      [item({ basis: "PER_TRIP", unitPrice: 1000 })],
    );
    expect(result.fees.perPerson).toBe(30);
    expect(result.fees.percentage).toBe(22.5);
    expect(result.fees.fixed).toBe(50);
    expect(result.totalSelling).toBe(1125 + 30 + 22.5 + 50);
  });

  it("adds single supplements", () => {
    const result = computePricing(
      { ...baseConfig, singleSupplement: 100, singleTravelers: 2 },
      [item({ basis: "PER_TRIP", unitPrice: 1000 })],
    );
    expect(result.supplements).toBe(200);
    expect(result.totalSelling).toBe(1200);
  });
});

describe("overrides and deposit", () => {
  it("honours an authorized override with a reason", () => {
    const result = computePricing(
      { ...baseConfig, override: { amount: 2000, reason: "negotiated group rate" } },
      [item({ basis: "PER_TRIP", unitPrice: 1000 })],
    );
    expect(result.totalSelling).toBe(2000);
    expect(result.grossProfit).toBe(1000);
    expect(result.marginPct).toBe(50);
    expect(result.overrideApplied).toBe(true);
  });

  it("ignores an override without a reason", () => {
    const result = computePricing(
      { ...baseConfig, override: { amount: 2000, reason: "  " } },
      [item({ basis: "PER_TRIP", unitPrice: 1000 })],
    );
    expect(result.overrideApplied).toBe(false);
    expect(result.totalSelling).toBe(1000);
  });

  it("computes deposit and balance", () => {
    const result = computePricing(
      { ...baseConfig, markupPct: 25, taxRatePct: 10, depositPct: 30 },
      [item({ basis: "PER_TRIP", unitPrice: 1000 })],
    );
    expect(result.totalSelling).toBe(1375);
    expect(result.depositAmount).toBe(412.5);
    expect(result.balance).toBe(962.5);
  });

  it("computes per-traveler figures", () => {
    const result = computePricing(
      { ...baseConfig, markupPct: 20 },
      [item({ basis: "PER_GROUP", unitPrice: 1200 })],
    );
    expect(result.travelers).toBe(3);
    expect(result.perTravelerCost).toBe(400);
    expect(result.perTravelerSelling).toBe(480);
  });
});

describe("rounding", () => {
  it("rounds to currency decimals", () => {
    expect(roundMoney(10.005, 2)).toBe(10.01);
    expect(roundMoney(10.4, 0)).toBe(10);
  });

  it("uses zero decimals for TZS", () => {
    const result = computePricing(
      { ...baseConfig, currency: "TZS", markupPct: 10 },
      [item({ basis: "PER_TRIP", unitPrice: 1000.5 })],
    );
    expect(result.decimals).toBe(0);
    expect(result.totalSelling).toBe(1101);
  });
});
