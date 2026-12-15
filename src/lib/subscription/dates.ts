/** Date arithmetic helpers for subscription periods (UTC, pure, testable). */

export function addMonths(date: Date, months: number): Date {
  const result = new Date(date.getTime());
  const day = result.getUTCDate();
  result.setUTCDate(1);
  result.setUTCMonth(result.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0)).getUTCDate();
  result.setUTCDate(Math.min(day, lastDay));
  return result;
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 86_400_000);
}

/** Whole days remaining until `target` (negative when in the past). */
export function daysUntil(target: Date, now: Date = new Date()): number {
  return Math.ceil((target.getTime() - now.getTime()) / 86_400_000);
}

export function isPast(date: Date, now: Date = new Date()): boolean {
  return date.getTime() <= now.getTime();
}

export function formatDay(date: Date | string | null | undefined): string {
  if (!date) return "—";
  const value = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(value.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(value);
}

export function formatDayTime(date: Date | string | null | undefined): string {
  if (!date) return "—";
  const value = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(value.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(value);
}

export type EffectiveSubscriptionStatus =
  | "NONE"
  | "ACTIVE"
  | "EXPIRING"
  | "CANCELLING"
  | "EXPIRED"
  | "SUSPENDED"
  | "CANCELLED";

export interface SubscriptionTiming {
  status: string;
  currentPeriodEnd: Date | null;
  cancelAtPeriodEnd: boolean;
}

/**
 * Derive the effective (displayed) subscription status.
 * - ACTIVE with `cancelAtPeriodEnd` and a future period end → CANCELLING
 * - ACTIVE whose period has ended → EXPIRED (expired = true, needs persistence)
 * - ACTIVE within `expiringSoonDays` of period end → EXPIRING (still fully usable)
 */
export function effectiveStatus(
  subscription: SubscriptionTiming | null | undefined,
  now: Date = new Date(),
  expiringSoonDays = 7,
): { status: EffectiveSubscriptionStatus; expired: boolean; daysLeft: number | null } {
  if (!subscription) return { status: "NONE", expired: false, daysLeft: null };
  if (subscription.status === "SUSPENDED") return { status: "SUSPENDED", expired: false, daysLeft: null };
  if (subscription.status === "CANCELLED") return { status: "CANCELLED", expired: false, daysLeft: null };
  if (subscription.status === "EXPIRED") return { status: "EXPIRED", expired: false, daysLeft: null };

  const end = subscription.currentPeriodEnd;
  if (!end) {
    // Free plans have no period end.
    return { status: subscription.cancelAtPeriodEnd ? "CANCELLING" : "ACTIVE", expired: false, daysLeft: null };
  }
  const daysLeft = daysUntil(end, now);
  if (daysLeft <= 0) return { status: "EXPIRED", expired: true, daysLeft: 0 };
  if (subscription.cancelAtPeriodEnd) return { status: "CANCELLING", expired: false, daysLeft };
  if (daysLeft <= expiringSoonDays) return { status: "EXPIRING", expired: false, daysLeft };
  return { status: "ACTIVE", expired: false, daysLeft };
}

/** True when the subscription currently grants its plan's entitlements. */
export function isUsable(status: EffectiveSubscriptionStatus): boolean {
  return status === "ACTIVE" || status === "EXPIRING" || status === "CANCELLING";
}
