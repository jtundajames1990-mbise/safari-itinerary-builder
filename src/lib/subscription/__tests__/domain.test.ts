import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { addDays, addMonths, daysUntil, effectiveStatus, formatDay, isUsable } from "../dates";
import { verifyStripeSignature } from "../stripe";
import { billingSchema, checkoutSchema, enquirySchema, onboardingProfileSchema } from "../validation";
import { PLAN_SEEDS, isProviderCategory, VERIFICATION_DOCUMENTS } from "../catalog";

describe("date helpers", () => {
  it("adds months in UTC and clamps to the last day of the target month", () => {
    expect(addMonths(new Date("2026-01-31T10:00:00Z"), 1).toISOString()).toBe("2026-02-28T10:00:00.000Z");
    expect(addMonths(new Date("2026-12-15T08:30:00Z"), 1).toISOString()).toBe("2027-01-15T08:30:00.000Z");
    expect(addMonths(new Date("2026-03-31T00:00:00Z"), 1).toISOString()).toBe("2026-04-30T00:00:00.000Z");
    expect(addMonths(new Date("2028-01-31T00:00:00Z"), 1).toISOString()).toBe("2028-02-29T00:00:00.000Z");
  });

  it("adds days and computes whole days remaining", () => {
    const now = new Date("2026-12-15T12:00:00Z");
    expect(addDays(now, 3).toISOString()).toBe("2026-12-18T12:00:00.000Z");
    expect(daysUntil(new Date("2026-12-20T12:00:00Z"), now)).toBe(5);
    expect(daysUntil(new Date("2026-12-14T12:00:00Z"), now)).toBe(-1);
  });

  it("formats days as en-GB UTC", () => {
    expect(formatDay(new Date("2026-12-05T23:00:00Z"))).toBe("5 Dec 2026");
    expect(formatDay(null)).toBe("—");
  });
});

describe("effectiveStatus", () => {
  const now = new Date("2026-12-15T12:00:00Z");

  it("reports NONE without a subscription", () => {
    const eff = effectiveStatus(null, now);
    expect(eff.status).toBe("NONE");
    expect(isUsable(eff.status)).toBe(false);
  });

  it("treats a far-future period as ACTIVE", () => {
    const eff = effectiveStatus({ status: "ACTIVE", currentPeriodEnd: new Date("2027-01-14T12:00:00Z"), cancelAtPeriodEnd: false }, now);
    expect(eff.status).toBe("ACTIVE");
    expect(eff.daysLeft).toBe(30);
    expect(isUsable(eff.status)).toBe(true);
  });

  it("flags EXPIRING within seven days but keeps it usable", () => {
    const eff = effectiveStatus({ status: "ACTIVE", currentPeriodEnd: new Date("2026-12-20T12:00:00Z"), cancelAtPeriodEnd: false }, now);
    expect(eff.status).toBe("EXPIRING");
    expect(eff.daysLeft).toBe(5);
    expect(isUsable(eff.status)).toBe(true);
  });

  it("flags CANCELLING when cancelAtPeriodEnd is set with time remaining", () => {
    const eff = effectiveStatus({ status: "ACTIVE", currentPeriodEnd: new Date("2027-01-14T12:00:00Z"), cancelAtPeriodEnd: true }, now);
    expect(eff.status).toBe("CANCELLING");
    expect(isUsable(eff.status)).toBe(true);
  });

  it("marks an ACTIVE subscription past its period end as EXPIRED with expired=true", () => {
    const eff = effectiveStatus({ status: "ACTIVE", currentPeriodEnd: new Date("2026-12-15T11:59:00Z"), cancelAtPeriodEnd: false }, now);
    expect(eff.status).toBe("EXPIRED");
    expect(eff.expired).toBe(true);
    expect(isUsable(eff.status)).toBe(false);
  });

  it("passes through SUSPENDED, CANCELLED and EXPIRED without an expiry flag", () => {
    for (const status of ["SUSPENDED", "CANCELLED", "EXPIRED"]) {
      const eff = effectiveStatus({ status, currentPeriodEnd: new Date("2027-01-14T12:00:00Z"), cancelAtPeriodEnd: false }, now);
      expect(eff.status).toBe(status);
      expect(eff.expired).toBe(false);
      expect(isUsable(eff.status)).toBe(false);
    }
  });

  it("treats a free plan (no period end) as ACTIVE", () => {
    const eff = effectiveStatus({ status: "ACTIVE", currentPeriodEnd: null, cancelAtPeriodEnd: false }, now);
    expect(eff.status).toBe("ACTIVE");
    expect(eff.daysLeft).toBeNull();
  });
});

describe("verifyStripeSignature", () => {
  const secret = "whsec_test_secret";
  const payload = JSON.stringify({ id: "evt_1", type: "checkout.session.completed" });
  const now = 1_800_000_000;

  function sign(ts: number, body = payload, key = secret): string {
    return createHmac("sha256", key).update(`${ts}.${body}`, "utf8").digest("hex");
  }

  it("accepts a valid signature within tolerance", () => {
    expect(verifyStripeSignature(payload, `t=${now},v1=${sign(now)}`, secret, 300, now)).toBe(true);
  });

  it("rejects a tampered payload", () => {
    expect(verifyStripeSignature(`${payload} `, `t=${now},v1=${sign(now)}`, secret, 300, now)).toBe(false);
  });

  it("rejects a wrong secret", () => {
    expect(verifyStripeSignature(payload, `t=${now},v1=${sign(now, payload, "other")}`, secret, 300, now)).toBe(false);
  });

  it("rejects stale timestamps outside tolerance", () => {
    expect(verifyStripeSignature(payload, `t=${now - 301},v1=${sign(now - 301)}`, secret, 300, now)).toBe(false);
  });

  it("accepts when any of several v1 signatures matches", () => {
    expect(verifyStripeSignature(payload, `t=${now},v1=deadbeef,v1=${sign(now)}`, secret, 300, now)).toBe(true);
  });

  it("rejects missing or malformed headers", () => {
    expect(verifyStripeSignature(payload, null, secret, 300, now)).toBe(false);
    expect(verifyStripeSignature(payload, "v1=abc", secret, 300, now)).toBe(false);
    expect(verifyStripeSignature(payload, `t=${now}`, secret, 300, now)).toBe(false);
    expect(verifyStripeSignature(payload, `t=${now},v1=${sign(now)}`, "", 300, now)).toBe(false);
  });
});

describe("validation schemas", () => {
  const validBilling = {
    billingName: "Amina Kessy",
    billingEmail: "amina@serengeti-trails.co",
    billingPhone: "+255 700 000 000",
    billingCompany: "Serengeti Trails Co.",
    billingAddress: "Arusha",
    billingCountry: "Tanzania",
    billingTaxId: "",
  };

  it("accepts valid billing details and lowercases the email", () => {
    const parsed = billingSchema.parse({ ...validBilling, billingEmail: "Amina@Example.com" });
    expect(parsed.billingEmail).toBe("amina@example.com");
  });

  it("rejects invalid billing email and missing name", () => {
    expect(billingSchema.safeParse({ ...validBilling, billingEmail: "nope" }).success).toBe(false);
    expect(billingSchema.safeParse({ ...validBilling, billingName: " " }).success).toBe(false);
  });

  it("requires explicit terms acceptance at checkout", () => {
    expect(checkoutSchema.safeParse({ ...validBilling, termsAccepted: false }).success).toBe(false);
    expect(checkoutSchema.safeParse({ ...validBilling, termsAccepted: true }).success).toBe(true);
  });

  it("validates enquiries", () => {
    const base = { name: "John", email: "john@example.com", company: "", category: "", planInterest: "Enterprise", message: "We would like a tailored proposal for our group." };
    expect(enquirySchema.safeParse(base).success).toBe(true);
    expect(enquirySchema.safeParse({ ...base, message: "short" }).success).toBe(false);
    expect(enquirySchema.safeParse({ ...base, category: "astronaut" }).success).toBe(false);
  });

  it("validates onboarding profile fields including optional website", () => {
    const base = {
      businessName: "Kilimanjaro Guides",
      category: "guide",
      headline: "Licensed driver-guide in northern Tanzania",
      bio: "More than ten years guiding private safaris across the northern circuit of Tanzania.",
      city: "Arusha",
      region: "Arusha Region",
      languages: "English, Swahili",
      website: "",
    };
    expect(onboardingProfileSchema.safeParse(base).success).toBe(true);
    expect(onboardingProfileSchema.safeParse({ ...base, category: "pilot" }).success).toBe(false);
    expect(onboardingProfileSchema.safeParse({ ...base, website: "not-a-url" }).success).toBe(false);
    expect(onboardingProfileSchema.safeParse({ ...base, website: "https://guides.example.co.tz" }).success).toBe(true);
  });
});

describe("catalog integrity", () => {
  it("has exactly one recommended plan and prices in ascending order", () => {
    const recommended = PLAN_SEEDS.filter((p) => p.recommended);
    expect(recommended).toHaveLength(1);
    expect(recommended[0].id).toBe("business_growth");
    expect(PLAN_SEEDS.map((p) => p.sortOrder)).toEqual([...PLAN_SEEDS.map((p) => p.sortOrder)].sort((a, b) => a - b));
    expect(PLAN_SEEDS.find((p) => p.free)!.id).toBe("starter");
  });

  it("never sets an annual price higher than 12 monthly payments", () => {
    for (const seed of PLAN_SEEDS) {
      if (seed.monthlyPriceCents === null || seed.annualPriceCents === null) continue;
      if (seed.free) continue;
      expect(seed.annualPriceCents).toBeLessThanOrEqual(seed.monthlyPriceCents * 12);
      for (const price of Object.values(seed.categoryPrices)) {
        if (!price) continue;
        expect(price.annualPriceCents).toBeLessThanOrEqual(price.monthlyPriceCents * 12);
      }
    }
  });

  it("defines verification documents for every provider category", () => {
    for (const category of ["tour_operator", "guide", "photographer", "vehicle_provider", "accommodation_provider", "experience_organizer"]) {
      expect(isProviderCategory(category)).toBe(true);
      expect(VERIFICATION_DOCUMENTS[category as keyof typeof VERIFICATION_DOCUMENTS].length).toBeGreaterThan(0);
    }
    expect(isProviderCategory("unknown")).toBe(false);
  });
});
