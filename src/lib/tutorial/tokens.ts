/**
 * Signed download URLs for tutorial written guides. Reuses the Help & Training
 * Center HMAC helper with a distinct key context so a help token can never be
 * replayed against a tutorial (and the download route re-runs the access check).
 */
import { TUTORIAL_DOWNLOAD_TTL_SECONDS, TUTORIAL_SLUG_PATTERN } from "./catalog";
import { createHelpDownloadToken, verifyHelpDownloadClaims, type HelpDownloadVerification } from "@/lib/help/tokens";

export const TUTORIAL_TOKEN_CONTEXT = "tutorial-download-v1";

export function isTutorialSlug(value: string | undefined | null): value is string {
  return Boolean(value && TUTORIAL_SLUG_PATTERN.test(value));
}

/** Short-lived, single-user signed link to the tutorial PDF route. */
export function tutorialPdfHref(slug: string, userId: string | null): string {
  const uid = userId ?? "anon";
  const claims = createHelpDownloadToken({
    slug,
    uid,
    ttlSeconds: TUTORIAL_DOWNLOAD_TTL_SECONDS,
    context: TUTORIAL_TOKEN_CONTEXT,
  });
  const params = new URLSearchParams({ uid, exp: String(claims.exp), sig: claims.sig });
  return `/api/tutorials/${encodeURIComponent(slug)}/pdf?${params.toString()}`;
}

export function verifyTutorialDownload(input: {
  slug: string;
  uid: string;
  exp: string | null;
  sig: string | null;
}): HelpDownloadVerification {
  if (!input.exp || !input.sig) return { ok: false, reason: "invalid" };
  return verifyHelpDownloadClaims({
    slug: input.slug,
    uid: input.uid,
    exp: input.exp,
    sig: input.sig,
    context: TUTORIAL_TOKEN_CONTEXT,
  });
}
