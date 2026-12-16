import { beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({ db: {} }));

import { createHelpDownloadToken, verifyHelpDownloadClaims } from "@/lib/help/tokens";
import { TUTORIAL_TOKEN_CONTEXT, isTutorialSlug, tutorialPdfHref, verifyTutorialDownload } from "../tokens";
import { TUTORIAL_DOWNLOAD_TTL_SECONDS } from "../catalog";

beforeAll(() => {
  if (!process.env.AUTH_SECRET) process.env.AUTH_SECRET = "tutorial-token-test-secret-0123456789abcdef";
});

describe("isTutorialSlug", () => {
  it("accepts stored slugs and rejects path tricks", () => {
    expect(isTutorialSlug("create-your-first-safari-itinerary")).toBe(true);
    expect(isTutorialSlug("ab")).toBe(true);
    expect(isTutorialSlug("a")).toBe(false);
    expect(isTutorialSlug("")).toBe(false);
    expect(isTutorialSlug(null)).toBe(false);
    expect(isTutorialSlug("../etc/passwd")).toBe(false);
    expect(isTutorialSlug("Slug With Caps")).toBe(false);
    expect(isTutorialSlug("x".repeat(81))).toBe(false);
  });
});

describe("tutorialPdfHref", () => {
  it("builds a short-lived signed url bound to the viewer", () => {
    const href = tutorialPdfHref("create-your-first-safari-itinerary", "user_1");
    expect(href.startsWith("/api/tutorials/create-your-first-safari-itinerary/pdf?")).toBe(true);
    const params = new URL(href, "https://example.com").searchParams;
    expect(params.get("uid")).toBe("user_1");
    expect(Number(params.get("exp"))).toBeGreaterThan(Math.floor(Date.now() / 1000));
    expect(params.get("sig")).toMatch(/^[A-Za-z0-9_-]{32,}$/);
    expect(
      verifyTutorialDownload({
        slug: "create-your-first-safari-itinerary",
        uid: "user_1",
        exp: params.get("exp"),
        sig: params.get("sig"),
      }),
    ).toEqual({ ok: true });
  });

  it("encodes guests as anon and escapes hostile slugs in the path", () => {
    const href = tutorialPdfHref("pricing-basics", null);
    expect(href).toContain("/api/tutorials/pricing-basics/pdf?");
    expect(new URL(href, "https://example.com").searchParams.get("uid")).toBe("anon");
    expect(tutorialPdfHref("a b/c", "u")).toContain("/api/tutorials/a%20b%2Fc/pdf?");
  });
});

describe("verifyTutorialDownload", () => {
  it("rejects missing, tampered and mismatched claims", () => {
    const slug = "download-a-professional-pdf";
    expect(verifyTutorialDownload({ slug, uid: "user_1", exp: null, sig: null })).toEqual({ ok: false, reason: "invalid" });
    const claims = createHelpDownloadToken({ slug, uid: "user_1", ttlSeconds: 600, context: TUTORIAL_TOKEN_CONTEXT });
    expect(
      verifyTutorialDownload({ slug, uid: "user_2", exp: String(claims.exp), sig: claims.sig }),
    ).toEqual({ ok: false, reason: "invalid" });
    expect(
      verifyTutorialDownload({ slug: "other-lesson", uid: "user_1", exp: String(claims.exp), sig: claims.sig }),
    ).toEqual({ ok: false, reason: "invalid" });
    expect(
      verifyTutorialDownload({ slug, uid: "user_1", exp: String(claims.exp + 1), sig: claims.sig }),
    ).toEqual({ ok: false, reason: "invalid" });
  });

  it("cannot be satisfied by a help-centre token", () => {
    const slug = "download-a-professional-pdf";
    const help = createHelpDownloadToken({ slug, uid: "user_1", ttlSeconds: 600 });
    const result = verifyTutorialDownload({ slug, uid: "user_1", exp: String(help.exp), sig: help.sig });
    expect(result.ok).toBe(false);
    expect(
      verifyHelpDownloadClaims({ slug, uid: "user_1", exp: String(help.exp), sig: help.sig, context: TUTORIAL_TOKEN_CONTEXT }).ok,
    ).toBe(false);
  });

  it("reports expiry separately so the UI can ask for a fresh link", () => {
    const slug = "share-a-completed-itinerary-with-a-customer";
    const stale = Date.now() - (TUTORIAL_DOWNLOAD_TTL_SECONDS + 60) * 1000;
    const claims = createHelpDownloadToken({
      slug,
      uid: "user_1",
      ttlSeconds: TUTORIAL_DOWNLOAD_TTL_SECONDS,
      nowMs: stale,
      context: TUTORIAL_TOKEN_CONTEXT,
    });
    expect(
      verifyTutorialDownload({ slug, uid: "user_1", exp: String(claims.exp), sig: claims.sig }),
    ).toEqual({ ok: false, reason: "expired" });
  });
});
