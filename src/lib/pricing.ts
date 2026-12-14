import { CURRENCIES } from "./constants";
import type { Basis, CostCategory } from "./constants";

export interface CostItemInput {
  id: string;
  label: string;
  category: CostCategory | string;
  basis: Basis | string;
  unitPrice: number;
  quantity?: number | null;
  nights?: number | null;
  days?: number | null;
  optional?: boolean;
}

export interface PricingConfig {
  currency: string;
  adults: number;
  children: number;
  tripDays: number;
  tripNights: number;
  /** Markup is applied to cost: selling = cost * (1 + markup/100). */
  markupPct: number;
  /** Configurable tax rate; 0 means no tax configured. */
  taxRatePct: number;
  taxInclusive: boolean;
  depositPct: number;
  discount?: { type: "fixed" | "percent"; value: number } | null;
  feeRatePct?: number;
  fixedFee?: number;
  perPersonFee?: number;
  singleSupplement?: number;
  singleTravelers?: number;
  /** Authorized override of pre-tax selling totals; requires a non-empty reason. */
  override?: { amount: number; reason: string } | null;
}

export interface PricedLine {
  id: string;
  label: string;
  category: string;
  basis: string;
  units: number;
  unitPrice: number;
  cost: number;
  optional: boolean;
}

export interface PricingResult {
  currency: string;
  decimals: number;
  travelers: number;
  lines: PricedLine[];
  optionalLines: PricedLine[];
  totalCost: number;
  optionalCost: number;
  baseSelling: number;
  discountAmount: number;
  afterDiscount: number;
  fees: { perPerson: number; percentage: number; fixed: number; total: number };
  supplements: number;
  netSelling: number;
  taxRatePct: number;
  taxInclusive: boolean;
  taxAmount: number;
  totalSelling: number;
  perTravelerCost: number;
  perTravelerSelling: number;
  grossProfit: number;
  /** Profit / net selling revenue, in percent. */
  marginPct: number;
  markupPct: number;
  /** Realized markup on cost, in percent. */
  effectiveMarkupPct: number;
  depositPct: number;
  depositAmount: number;
  balance: number;
  overrideApplied: boolean;
}

export function currencyDecimals(currency: string): number {
  return CURRENCIES[currency]?.decimals ?? 2;
}

export function roundMoney(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function computeUnits(
  item: Pick<CostItemInput, "basis" | "quantity" | "nights" | "days">,
  trip: { adults: number; children: number; tripDays: number; tripNights: number },
): number {
  switch (item.basis) {
    case "PER_PERSON":
      return trip.adults + trip.children;
    case "PER_ADULT":
      return trip.adults;
    case "PER_CHILD":
      return trip.children;
    case "PER_ROOM_NIGHT":
      return (item.quantity ?? 1) * (item.nights ?? trip.tripNights);
    case "PER_VEHICLE_DAY":
      return (item.quantity ?? 1) * (item.days ?? trip.tripDays);
    case "PER_GROUP":
      return 1;
    case "PER_ACTIVITY":
      return item.quantity ?? trip.adults + trip.children;
    case "PER_TRIP":
      return 1;
    case "CUSTOM":
      return item.quantity ?? 1;
    default:
      return 1;
  }
}

/**
 * Shared, deterministic pricing engine. Kept pure so it is testable on its own
 * and can be reused by server actions, the live pricing UI, and PDF snapshots.
 *
 * Order of operations:
 *  1. line cost  = units x unit price (rounded per line)
 *  2. baseSelling = totalCost x (1 + markup%)
 *  3. discount applied to baseSelling
 *  4. fees (per-person, percentage, fixed) and single supplements added
 *  5. optional override replaces the pre-tax selling amount (audited)
 *  6. tax applied per configured rate and inclusive/exclusive mode
 *  7. profit, margin, deposit and balance derived from the result
 */
export function computePricing(config: PricingConfig, items: CostItemInput[]): PricingResult {
  const decimals = currencyDecimals(config.currency);
  const r = (v: number) => roundMoney(v, decimals);
  const travelers = Math.max(config.adults + config.children, 0);
  const trip = {
    adults: config.adults,
    children: config.children,
    tripDays: Math.max(config.tripDays, 0),
    tripNights: Math.max(config.tripNights, 0),
  };

  const priced: PricedLine[] = items.map((item) => {
    const units = computeUnits(item, trip);
    const unitPrice = Number.isFinite(item.unitPrice) ? item.unitPrice : 0;
    return {
      id: item.id,
      label: item.label,
      category: item.category,
      basis: item.basis,
      units,
      unitPrice: r(unitPrice),
      cost: r(Math.max(units, 0) * unitPrice),
      optional: Boolean(item.optional),
    };
  });

  const lines = priced.filter((l) => !l.optional);
  const optionalLines = priced.filter((l) => l.optional);

  const totalCost = r(lines.reduce((sum, l) => sum + l.cost, 0));
  const optionalCost = r(optionalLines.reduce((sum, l) => sum + l.cost, 0));

  const markupPct = Number.isFinite(config.markupPct) ? config.markupPct : 0;
  const baseSelling = r(totalCost * (1 + markupPct / 100));

  let discountAmount = 0;
  if (config.discount && config.discount.value > 0) {
    discountAmount =
      config.discount.type === "percent"
        ? r(baseSelling * (config.discount.value / 100))
        : r(config.discount.value);
    discountAmount = Math.min(discountAmount, baseSelling);
  }
  const afterDiscount = r(baseSelling - discountAmount);

  const feePerPerson = r(Math.max(config.perPersonFee ?? 0, 0) * travelers);
  const feePercentage = r(afterDiscount * (Math.max(config.feeRatePct ?? 0, 0) / 100));
  const feeFixed = r(Math.max(config.fixedFee ?? 0, 0));
  const feesTotal = r(feePerPerson + feePercentage + feeFixed);

  const supplements = r(
    Math.max(config.singleSupplement ?? 0, 0) * Math.max(config.singleTravelers ?? 0, 0),
  );

  let netPreTax = r(afterDiscount + feesTotal + supplements);
  let overrideApplied = false;
  if (
    config.override &&
    Number.isFinite(config.override.amount) &&
    config.override.amount >= 0 &&
    config.override.reason.trim().length > 0
  ) {
    netPreTax = r(config.override.amount);
    overrideApplied = true;
  }

  const taxRatePct = Number.isFinite(config.taxRatePct) ? Math.max(config.taxRatePct, 0) : 0;
  let netSelling: number;
  let taxAmount: number;
  let totalSelling: number;

  if (config.taxInclusive && taxRatePct > 0) {
    totalSelling = netPreTax;
    taxAmount = r((totalSelling * taxRatePct) / (100 + taxRatePct));
    netSelling = r(totalSelling - taxAmount);
  } else {
    netSelling = netPreTax;
    taxAmount = r((netSelling * taxRatePct) / 100);
    totalSelling = r(netSelling + taxAmount);
  }

  const perTravelerCost = travelers > 0 ? r(totalCost / travelers) : totalCost;
  const perTravelerSelling = travelers > 0 ? r(totalSelling / travelers) : totalSelling;

  const grossProfit = r(netSelling - totalCost);
  const marginPct = netSelling > 0 ? r((grossProfit / netSelling) * 100) : 0;
  const effectiveMarkupPct = totalCost > 0 ? r((grossProfit / totalCost) * 100) : 0;

  const depositPct = Math.min(Math.max(config.depositPct ?? 0, 0), 100);
  const depositAmount = r((totalSelling * depositPct) / 100);
  const balance = r(totalSelling - depositAmount);

  return {
    currency: config.currency,
    decimals,
    travelers,
    lines,
    optionalLines,
    totalCost,
    optionalCost,
    baseSelling,
    discountAmount,
    afterDiscount,
    fees: {
      perPerson: feePerPerson,
      percentage: feePercentage,
      fixed: feeFixed,
      total: feesTotal,
    },
    supplements,
    netSelling,
    taxRatePct,
    taxInclusive: config.taxInclusive,
    taxAmount,
    totalSelling,
    perTravelerCost,
    perTravelerSelling,
    grossProfit,
    marginPct,
    markupPct,
    effectiveMarkupPct,
    depositPct,
    depositAmount,
    balance,
    overrideApplied,
  };
}
