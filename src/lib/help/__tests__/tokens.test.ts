import { beforeAll, describe, expect, it } from "vitest";
import { createHelpDownloadToken, helpDownloadUrl, verifyHelpDownloadClaims } from "../tokens";

beforeAll(() => {
  if (!process.env.AUTH_SECRET) process.env.AUTH_SECRET = "help-token-test-secret-0123456789abcdef";
});

describe("help download tokens", () => {
  it("round-trips a signed token bound to slug, user and expiry", () => {
    const claims = createHelpDownloadToken({ slug: "pricing-basics", uid: "user_1", ttlSeconds: 600, nowMs: 1_800_000_000_000 });
    const exp = 1_800_000_600;
    expect(claims.exp).toBe(exp);
    expect(claims.sig).toMatch(/^[A-Za-z0-9_-]+$/);

    const ok = verifyHelpDownloadClaims({ slug: "pricing-basics", uid: "user_1", exp, sig: claims.sig, nowMs: 1_800_000_000_000 });
    expect(ok).toEqual({ ok: true });

    const lastMoment = verifyHelpDownloadClaims({
      slug: "pricing-basics",
      uid: "user_1",
      exp,
      sig: claims.sig,
      nowMs: 1_800_000_600_000,
    });
    expect(lastMoment).toEqual({ ok: true });
  });

  it("rejects tampered tokens, slug changes and other users", () => {
    const nowMs = 1_800_000_000_000;
    const claims = createHelpDownloadToken({ slug: "pricing-basics", uid: "user_1", ttlSeconds: 600, nowMs });
    const flipped = `${claims.sig.slice(0, -1)}${claims.sig.endsWith("A") ? "B" : "A"}`;

    expect(
      verifyHelpDownloadClaims({ slug: "pricing-basics", uid: "user_1", exp: claims.exp, sig: flipped, nowMs }),
    ).toEqual({ ok: false, reason: "invalid" });
    expect(
      verifyHelpDownloadClaims({ slug: "other-guide", uid: "user_1", exp: claims.exp, sig: claims.sig, nowMs }),
    ).toEqual({ ok: false, reason: "invalid" });
    expect(
      verifyHelpDownloadClaims({ slug: "pricing-basics", uid: "user_2", exp: claims.exp, sig: claims.sig, nowMs }),
    ).toEqual({ ok: false, reason: "invalid" });
    expect(
      verifyHelpDownloadClaims({ slug: "pricing-basics", uid: "user_1", exp: claims.exp + 60, sig: claims.sig, nowMs }),
    ).toEqual({ ok: false, reason: "invalid" });
    expect(
      verifyHelpDownloadClaims({ slug: "pricing-basics", uid: "user_1", exp: claims.exp, sig: "", nowMs }),
    ).toEqual({ ok: false, reason: "invalid" });
  });

  it("reports expired links distinctly once the signature is valid", () => {
    const nowMs = 1_800_000_000_000;
    const claims = createHelpDownloadToken({ slug: "pricing-basics", uid: "anon", ttlSeconds: 600, nowMs });
    const result = verifyHelpDownloadClaims({
      slug: "pricing-basics",
      uid: "anon",
      exp: claims.exp,
      sig: claims.sig,
      nowMs: nowMs + 601_000,
    });
    expect(result).toEqual({ ok: false, reason: "expired" });
  });

  it("builds an encoded download URL", () => {
    const claims = createHelpDownloadToken({ slug: "pricing-basics", uid: "user_1", ttlSeconds: 600, nowMs: 1_800_000_000_000 });
    const url = helpDownloadUrl("pricing-basics", claims, "user_1");
    expect(url).toBe(
      `/api/help/guides/pricing-basics/pdf?uid=user_1&exp=${claims.exp}&sig=${encodeURIComponent(claims.sig)}`,
    );
  });
});
