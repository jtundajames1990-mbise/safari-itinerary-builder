/**
 * Server-side plan loader. The `Plan` and `PlanCategory` tables are the runtime
 * source of truth for configured prices and entitlements; the seed catalog is
 * only used as a fallback when the tables have not been populated yet.
 */
import { cache } from "react";
import { db } from "@/lib/db";
import { PLAN_SEEDS } from "./catalog";
import type { PlanCategoryView, PlanView } from "./pricing";

function parseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return (parsed ?? fallback) as T;
  } catch {
    return fallback;
  }
}

interface PlanRow {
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
  entitlementsJson: string;
  featuresJson: string;
  categoryFeaturesJson: string;
  excludedJson: string;
  categories?: PlanCategoryView[];
}

export function toPlanView(row: PlanRow): PlanView {
  return {
    id: row.id,
    name: row.name,
    tagline: row.tagline,
    description: row.description,
    audience: row.audience,
    currency: row.currency,
    monthlyPriceCents: row.monthlyPriceCents,
    annualPriceCents: row.annualPriceCents,
    free: row.free,
    customPricing: row.customPricing,
    recommended: row.recommended,
    sortOrder: row.sortOrder,
    listingLimit: row.listingLimit,
    staffLimit: row.staffLimit,
    featuredPlacements: row.featuredPlacements,
    analyticsLevel: row.analyticsLevel,
    supportLevel: row.supportLevel,
    entitlements: parseJson<Record<string, boolean>>(row.entitlementsJson, {}),
    features: parseJson<string[]>(row.featuresJson, []),
    categoryFeatures: parseJson<Record<string, string[]>>(row.categoryFeaturesJson, {}),
    excluded: parseJson<string[]>(row.excludedJson, []),
    categories: (row.categories ?? []).map((c) => ({
      category: c.category,
      monthlyPriceCents: c.monthlyPriceCents,
      annualPriceCents: c.annualPriceCents,
    })),
  };
}

export function fallbackPlanViews(): PlanView[] {
  return PLAN_SEEDS.map((seed) => ({
    id: seed.id,
    name: seed.name,
    tagline: seed.tagline,
    description: seed.description,
    audience: seed.audience,
    currency: seed.currency,
    monthlyPriceCents: seed.monthlyPriceCents,
    annualPriceCents: seed.annualPriceCents,
    free: seed.free,
    customPricing: seed.customPricing,
    recommended: seed.recommended,
    sortOrder: seed.sortOrder,
    listingLimit: seed.listingLimit,
    staffLimit: seed.staffLimit,
    featuredPlacements: seed.featuredPlacements,
    analyticsLevel: seed.analyticsLevel,
    supportLevel: seed.supportLevel,
    entitlements: seed.entitlements,
    features: seed.features,
    categoryFeatures: seed.categoryFeatures,
    excluded: seed.excluded,
    categories: Object.entries(seed.categoryPrices).map(([category, price]) => ({
      category,
      monthlyPriceCents: price.monthlyPriceCents,
      annualPriceCents: price.annualPriceCents,
    })),
  }));
}

/** All active plans ordered for display. Cached per request. */
export const getPlans = cache(async (): Promise<PlanView[]> => {
  try {
    const rows = await db.plan.findMany({
      where: { active: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: { categories: true },
    });
    if (rows.length === 0) return fallbackPlanViews();
    return rows.map(toPlanView);
  } catch (error) {
    console.error("[plans] falling back to seed catalog", error);
    return fallbackPlanViews();
  }
});

export const getPlanById = cache(async (planId: string): Promise<PlanView | null> => {
  const plans = await getPlans();
  return plans.find((plan) => plan.id === planId) ?? null;
});
