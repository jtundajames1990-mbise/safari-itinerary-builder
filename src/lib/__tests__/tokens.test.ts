import { describe, expect, it } from "vitest";
import { generateReference, generateShareToken, hashToken, shareTokenUsable } from "../tokens";

describe("proposal share tokens", () => {
  it("generates unguessable tokens and stores only hashes", () => {
    const a = generateShareToken();
    const b = generateShareToken();
    expect(a.raw).not.toBe(b.raw);
    expect(a.raw.length).toBeGreaterThanOrEqual(40);
    expect(a.hash).toHaveLength(64);
    expect(a.hash).not.toBe(a.raw);
    expect(hashToken(a.raw)).toBe(a.hash);
  });

  it("rejects revoked links", () => {
    expect(shareTokenUsable({ revokedAt: new Date(), expiresAt: null })).toBe(false);
  });

  it("rejects expired links", () => {
    const now = new Date("2026-01-10T12:00:00Z");
    expect(
      shareTokenUsable({ revokedAt: null, expiresAt: new Date("2026-01-09T12:00:00Z") }, now),
    ).toBe(false);
    expect(
      shareTokenUsable({ revokedAt: null, expiresAt: new Date("2026-01-11T12:00:00Z") }, now),
    ).toBe(true);
  });

  it("rejects links with no expiry only when revoked", () => {
    expect(shareTokenUsable({ revokedAt: null, expiresAt: null })).toBe(true);
  });
});

describe("references", () => {
  it("is prefixed with the year and is high entropy", () => {
    const ref = generateReference(2026);
    expect(ref).toMatch(/^SAF-2026-[A-Z2-9]{5}$/);
    expect(generateReference(2026)).not.toBe(ref);
  });
});
