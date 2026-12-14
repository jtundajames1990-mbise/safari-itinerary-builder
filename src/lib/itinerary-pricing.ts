import { daysInclusive } from "./dates";
import { computePricing } from "./pricing";
import type { CostItemInput, PricingConfig, PricingResult } from "./pricing";
import type { CostItem, Itinerary, Operator } from "@prisma/client";

interface PricingContext {
  itinerary: Itinerary;
  operator: Pick<
    Operator,
    "currency" | "taxRatePct" | "taxInclusive" | "defaultMarkupPct" | "depositPct"
  >;
  items: CostItem[];
  dayCount: number;
}

export function buildPricingConfig({ itinerary, operator, dayCount }: PricingContext): PricingConfig {
  const tripDays =
    itinerary.startDate && itinerary.endDate
      ? Math.max(daysInclusive(itinerary.startDate, itinerary.endDate), 1)
      : Math.max(dayCount, 1);

  const discountValue = itinerary.discountValue ?? 0;
  const discount =
    discountValue > 0 && itinerary.discountType
      ? {
          type: itinerary.discountType === "PERCENT" ? ("percent" as const) : ("fixed" as const),
          value: discountValue,
        }
      : null;

  const override =
    itinerary.overrideTotal !== null && itinerary.overrideTotal !== undefined && itinerary.overrideReason
      ? { amount: itinerary.overrideTotal, reason: itinerary.overrideReason }
      : null;

  return {
    currency: itinerary.currency || operator.currency,
    adults: itinerary.adults,
    children: itinerary.children,
    tripDays,
    tripNights: Math.max(tripDays - 1, 0),
    markupPct: itinerary.markupPct ?? operator.defaultMarkupPct,
    taxRatePct: itinerary.taxRatePct ?? operator.taxRatePct,
    taxInclusive: itinerary.taxInclusive ?? operator.taxInclusive,
    depositPct: itinerary.depositPct ?? operator.depositPct,
    discount,
    feeRatePct: itinerary.feeRatePct ?? 0,
    fixedFee: itinerary.fixedFee ?? 0,
    perPersonFee: itinerary.perPersonFee ?? 0,
    singleSupplement: itinerary.singleSupplement ?? 0,
    singleTravelers: itinerary.singleTravelers ?? 0,
    override,
  };
}

export function toPricingInputs(items: CostItem[]): CostItemInput[] {
  return items.map((item) => ({
    id: item.id,
    label: item.label,
    category: item.category,
    basis: item.basis,
    unitPrice: item.unitPrice,
    quantity: item.quantity,
    nights: item.nights,
    days: item.days,
    optional: item.optional,
  }));
}

export function computePricingForItinerary(context: PricingContext): PricingResult {
  return computePricing(buildPricingConfig(context), toPricingInputs(context.items));
}
