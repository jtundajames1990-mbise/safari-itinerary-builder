/**
 * Pure pricing engine for subscriptions. Shared by server and client components —
 * every price, discount, saving and total shown anywhere in the UI is derived
 * from these functions and from serialized `Plan` rows (see `./plans`).
 */
import type { BillingCycle, ProviderCategoryId } from "./catalog";
import { cycleMonths } from "./catalog";

export interface PlanCategoryView {
  category: string;
  monthlyPriceCents: number | null;
  annualPriceCents: number | null;
}

export interface PlanView {
  id: string;
  name: string;
  tagline: string;
  description: string;
  audience: string;
  currency: string;
  monthlyPriceCents: number | null;
  annualPriceCents: number | null;
  free: boolean;
  customPricing: boolean;
  recommended: boolean;
  sortOrder: number;
  listingLimit: number | null;
  staffLimit: number | null;
  featuredPlacements: number;
  analyticsLevel: string;
  supportLevel: string;
  entitlements: Record<string, boolean>;
  features: string[];
  categoryFeatures: Record<string, string[]>;
  excluded: string[];
  categories: PlanCategoryView[];
}

export interface ResolvedPlan extends PlanView {
  effectiveMonthlyCents: number | null;
  effectiveAnnualCents: number | null;
  resolvedFeatures: string[];
}

export interface AnnualSavings {
  cents: number;
  pct: number;
  monthsFree: number;
}

export interface PlanQuote {
  cycle: BillingCycle;
  months: number;
  /** Pre-discount amount: 12 × monthly for annual plans, the monthly price otherwise. */
  listSubtotalCents: number;
  discountCents: number;
  /** Payable before tax. */
  subtotalCents: number;
  monthlyEquivalentCents: number;
  savingsCents: number;
  savingsPct: number;
  monthsFree: number;
  discountLabel: string | null;
}

/** Merge a plan with its category-specific price override (falls back to base price). */
export function resolvePlan(plan: PlanView, category?: string | null): ResolvedPlan {
  const override = category ? plan.categories.find((row) => row.category === category) : undefined;
  const effectiveMonthlyCents = override?.monthlyPriceCents ?? plan.monthlyPriceCents;
  const effectiveAnnualCents = override?.annualPriceCents ?? plan.annualPriceCents;
  const resolvedFeatures = category ? plan.categoryFeatures[category] ?? [] : [];
  return { ...plan, effectiveMonthlyCents, effectiveAnnualCents, resolvedFeatures };
}

export function annualSavingsOf(
  monthlyCents: number | null,
  annualCents: number | null,
): AnnualSavings | null {
  if (monthlyCents === null || annualCents === null) return null;
  if (monthlyCents <= 0) return null;
  const full = monthlyCents * 12;
  const cents = full - annualCents;
  if (cents <= 0) return null;
  const pct = Math.round((cents / full) * 100);
  const rawMonths = cents / monthlyCents;
  const monthsFree = Math.abs(rawMonths - Math.round(rawMonths)) < 0.05 ? Math.round(rawMonths) : 0;
  return { cents, pct, monthsFree };
}

export function annualSavings(resolved: ResolvedPlan): AnnualSavings | null {
  return annualSavingsOf(resolved.effectiveMonthlyCents, resolved.effectiveAnnualCents);
}

/**
 * Quote for one billing cycle. Returns `null` for custom-priced plans and for
 * plans with a missing configured price.
 */
export function planQuote(resolved: ResolvedPlan, cycle: BillingCycle): PlanQuote | null {
  if (resolved.customPricing) return null;
  const monthly = resolved.effectiveMonthlyCents;
  const annual = resolved.effectiveAnnualCents;
  const months = cycleMonths(cycle);

  if (cycle === "monthly") {
    if (monthly === null) return null;
    return {
      cycle,
      months,
      listSubtotalCents: monthly,
      discountCents: 0,
      subtotalCents: monthly,
      monthlyEquivalentCents: monthly,
      savingsCents: 0,
      savingsPct: 0,
      monthsFree: 0,
      discountLabel: null,
    };
  }

  if (annual === null) return null;
  if (monthly === null || monthly <= 0) {
    return {
      cycle,
      months,
      listSubtotalCents: annual,
      discountCents: 0,
      subtotalCents: annual,
      monthlyEquivalentCents: Math.round(annual / 12),
      savingsCents: 0,
      savingsPct: 0,
      monthsFree: 0,
      discountLabel: null,
    };
  }

  const full = monthly * 12;
  const savings = annualSavingsOf(monthly, annual);
  const listSubtotalCents = savings ? full : annual;
  const discountCents = savings ? savings.cents : 0;
  const discountLabel = savings
    ? savings.monthsFree >= 1
      ? `Annual discount (${savings.monthsFree} months free)`
      : `Annual discount (${savings.pct}% off)`
    : null;

  return {
    cycle,
    months,
    listSubtotalCents,
    discountCents,
    subtotalCents: listSubtotalCents - discountCents,
    monthlyEquivalentCents: Math.round(annual / 12),
    savingsCents: discountCents,
    savingsPct: savings?.pct ?? 0,
    monthsFree: savings?.monthsFree ?? 0,
    discountLabel,
  };
}

/** Tax is calculated on the discounted subtotal, rounded to the nearest cent. */
export function computeTaxCents(discountedSubtotalCents: number, taxRatePct: number): number {
  if (!Number.isFinite(taxRatePct) || taxRatePct <= 0) return 0;
  return Math.round((Math.max(0, discountedSubtotalCents) * taxRatePct) / 100);
}

export interface OrderTotals {
  discountedSubtotalCents: number;
  taxCents: number;
  totalCents: number;
}

export function computeOrderTotals(input: {
  subtotalCents: number;
  discountCents: number;
  taxRatePct: number;
}): OrderTotals {
  const discountedSubtotalCents = Math.max(0, input.subtotalCents - Math.max(0, input.discountCents));
  const taxCents = computeTaxCents(discountedSubtotalCents, input.taxRatePct);
  return { discountedSubtotalCents, taxCents, totalCents: discountedSubtotalCents + taxCents };
}

export function formatCents(
  cents: number | null | undefined,
  currency = "USD",
  opts: { alwaysDecimals?: boolean } = {},
): string {
  if (cents === null || cents === undefined || Number.isNaN(cents)) return "—";
  const hasFraction = Math.abs(cents % 100) > 0;
  const decimals = opts.alwaysDecimals || hasFraction ? 2 : 0;
  const value = cents / 100;
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
      currencyDisplay: "narrowSymbol",
    }).format(value);
  } catch {
    return `${currency} ${value.toFixed(decimals)}`;
  }
}

export function limitText(limit: number | null, unlimitedLabel = "Unlimited"): string {
  return limit === null ? unlimitedLabel : String(limit);
}

/** Resolve the effective category for pricing: falls back to the first category. */
export function pricingCategory(category: ProviderCategoryId | null | undefined): ProviderCategoryId {
  return (category ?? "tour_operator") as ProviderCategoryId;
}
