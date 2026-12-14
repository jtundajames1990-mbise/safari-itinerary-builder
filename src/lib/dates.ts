export const MS_PER_DAY = 86_400_000;

export function dateOnly(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

/** Calendar days between two dates, inclusive of both ends. */
export function daysInclusive(start: Date, end: Date): number {
  const a = dateOnly(start).getTime();
  const b = dateOnly(end).getTime();
  return Math.floor((b - a) / MS_PER_DAY) + 1;
}

export function nightsBetween(start: Date, end: Date): number {
  return Math.max(daysInclusive(start, end) - 1, 0);
}

export function addDays(date: Date, days: number): Date {
  return new Date(dateOnly(date).getTime() + days * MS_PER_DAY);
}

/** Whole-day difference (b - a), date-only. */
export function diffDays(a: Date, b: Date): number {
  return Math.round((dateOnly(b).getTime() - dateOnly(a).getTime()) / MS_PER_DAY);
}

export function parseDateInput(value: string | null | undefined): Date | null {
  if (!value) return null;
  const d = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function toDateInput(d: Date | null | undefined): string {
  return d ? dateOnly(d).toISOString().slice(0, 10) : "";
}

export function isValidTripRange(start: Date | null, end: Date | null): boolean {
  if (!start || !end) return false;
  return end.getTime() >= start.getTime();
}
