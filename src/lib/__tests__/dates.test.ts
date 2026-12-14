import { describe, expect, it } from "vitest";
import { addDays, daysInclusive, diffDays, nightsBetween, parseDateInput } from "../dates";

describe("date math", () => {
  it("counts inclusive days", () => {
    expect(daysInclusive(new Date("2026-01-01"), new Date("2026-01-07"))).toBe(7);
    expect(daysInclusive(new Date("2026-01-01"), new Date("2026-01-01"))).toBe(1);
  });

  it("computes nights", () => {
    expect(nightsBetween(new Date("2026-01-01"), new Date("2026-01-07"))).toBe(6);
    expect(nightsBetween(new Date("2026-01-01"), new Date("2026-01-01"))).toBe(0);
  });

  it("adds days across month boundaries", () => {
    expect(addDays(new Date("2026-01-30"), 3).toISOString().slice(0, 10)).toBe("2026-02-02");
  });

  it("measures whole-day differences", () => {
    expect(diffDays(new Date("2026-03-01"), new Date("2026-03-11"))).toBe(10);
    expect(diffDays(new Date("2026-03-11"), new Date("2026-03-01"))).toBe(-10);
  });

  it("parses form date inputs", () => {
    expect(parseDateInput("2026-05-02")?.toISOString()).toBe("2026-05-02T00:00:00.000Z");
    expect(parseDateInput("not-a-date")).toBeNull();
    expect(parseDateInput("")).toBeNull();
  });
});
