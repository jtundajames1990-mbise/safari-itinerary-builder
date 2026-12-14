import { CURRENCIES } from "./constants";

export function formatMoney(amount: number | null | undefined, currency = "USD"): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return "—";
  const decimals = CURRENCIES[currency]?.decimals ?? 2;
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
      currencyDisplay: "narrowSymbol",
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(decimals)}`;
  }
}

export function formatNumber(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return "—";
  return new Intl.NumberFormat("en-US").format(amount);
}

export function formatDate(d: Date | string | null | undefined): string {
  if (!d) return "—";
  const date = typeof d === "string" ? new Date(d) : d;
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function formatDateRange(start: Date | null | undefined, end: Date | null | undefined): string {
  if (!start || !end) return "Dates not set";
  return `${formatDate(start)} – ${formatDate(end)}`;
}

export function statusTone(status: string): string {
  switch (status) {
    case "CONFIRMED":
    case "ACCEPTED":
    case "COMPLETED":
    case "PAID":
      return "bg-forest-mist text-forest border-forest/20";
    case "ISSUED":
    case "BOOKING_PENDING":
    case "READY_FOR_REVIEW":
    case "DUE":
      return "bg-gold-pale text-[#7A5E33] border-gold/30";
    case "CHANGES_REQUESTED":
      return "bg-amber-50 text-amber-800 border-amber-200";
    case "DECLINED":
    case "CANCELLED":
    case "REVOKED":
    case "EXPIRED":
      return "bg-red-50 text-red-700 border-red-200";
    case "SUPERSEDED":
      return "bg-neutral-100 text-neutral-500 border-neutral-200";
    default:
      return "bg-sand text-muted border-line";
  }
}

export function percent(part: number, whole: number): number {
  if (!whole) return 0;
  return Math.round((part / whole) * 1000) / 10;
}
