/**
 * Short-lived signed tokens for Help & Training Center PDF downloads.
 * A token authorises one guide slug for one session user for a short window;
 * the download route still re-runs the full access check on every request.
 */
import { createHmac, timingSafeEqual } from "node:crypto";

const KEY_CONTEXT = "help-download-v1";

function signingKey(context: string): Buffer {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET is not configured");
  return createHmac("sha256", secret).update(context).digest();
}

function signature(context: string, slug: string, uid: string, exp: number): string {
  return createHmac("sha256", signingKey(context)).update(`${slug}:${uid}:${exp}`).digest("base64url");
}

export interface HelpDownloadClaims {
  slug: string;
  exp: number;
  sig: string;
  ttlSeconds: number;
}

/** `uid` is the signed-in user id, or "anon" for anonymously viewable free guides. */
export function createHelpDownloadToken(input: {
  slug: string;
  uid: string;
  ttlSeconds: number;
  nowMs?: number;
  context?: string;
}): HelpDownloadClaims {
  const now = input.nowMs ?? Date.now();
  const exp = Math.floor(now / 1000) + Math.max(1, Math.floor(input.ttlSeconds));
  const context = input.context ?? KEY_CONTEXT;
  return { slug: input.slug, exp, sig: signature(context, input.slug, input.uid, exp), ttlSeconds: input.ttlSeconds };
}

export type HelpDownloadVerification = { ok: true } | { ok: false; reason: "expired" | "invalid" };

export function verifyHelpDownloadClaims(input: {
  slug: string;
  uid: string;
  exp: string | number;
  sig: string;
  nowMs?: number;
  context?: string;
}): HelpDownloadVerification {
  const exp = typeof input.exp === "number" ? input.exp : Number(input.exp);
  if (!Number.isFinite(exp) || !Number.isInteger(exp) || exp <= 0) return { ok: false, reason: "invalid" };
  const expected = signature(input.context ?? KEY_CONTEXT, input.slug, input.uid, exp);
  const actual = input.sig ?? "";
  const expectedBuf = Buffer.from(expected);
  const actualBuf = Buffer.from(actual);
  if (expectedBuf.length !== actualBuf.length || !timingSafeEqual(expectedBuf, actualBuf)) {
    return { ok: false, reason: "invalid" };
  }
  const nowSec = Math.floor((input.nowMs ?? Date.now()) / 1000);
  if (nowSec > exp) return { ok: false, reason: "expired" };
  return { ok: true };
}

export function helpDownloadUrl(slug: string, claims: { exp: number; sig: string }, uid: string): string {
  const params = new URLSearchParams({ uid, exp: String(claims.exp), sig: claims.sig });
  return `/api/help/guides/${encodeURIComponent(slug)}/pdf?${params.toString()}`;
}
