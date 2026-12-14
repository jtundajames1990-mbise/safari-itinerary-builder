import { createHash, randomBytes } from "crypto";

/** Generates a high-entropy share token. Only the hash is stored server-side. */
export function generateShareToken(): { raw: string; hash: string } {
  const raw = randomBytes(32).toString("base64url");
  return { raw, hash: hashToken(raw) };
}

export function hashToken(raw: string): string {
  return createHash("sha256").update(raw).digest("hex");
}

export function shareTokenUsable(
  token: { revokedAt: Date | null; expiresAt: Date | null },
  now: Date = new Date(),
): boolean {
  if (token.revokedAt) return false;
  if (token.expiresAt && token.expiresAt.getTime() <= now.getTime()) return false;
  return true;
}

export function generateReference(year = new Date().getFullYear()): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(5);
  let suffix = "";
  for (let i = 0; i < 5; i += 1) {
    suffix += alphabet[bytes[i] % alphabet.length];
  }
  return `SAF-${year}-${suffix}`;
}
