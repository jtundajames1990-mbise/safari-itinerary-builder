import { createHmac, timingSafeEqual } from "crypto";

function verificationSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET is not configured");
  return secret;
}

function signature(itineraryId: string, docType: string, reference: string): string {
  return createHmac("sha256", verificationSecret())
    .update(`doc:${itineraryId}:${docType}:${reference}`)
    .digest("base64url");
}

export function signDocumentVerification(input: {
  itineraryId: string;
  docType: string;
  reference: string;
}): string {
  return signature(input.itineraryId, input.docType, input.reference);
}

export function verifyDocumentSignature(input: {
  itineraryId: string;
  docType: string;
  reference: string;
  token: string;
}): boolean {
  const expected = signature(input.itineraryId, input.docType, input.reference);
  const actual = input.token;
  if (actual.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(actual), Buffer.from(expected));
}

export function documentVerifyUrl(
  baseUrl: string,
  input: { itineraryId: string; docType: string; reference: string },
): string {
  const params = new URLSearchParams({
    d: input.docType,
    r: input.reference,
    t: signature(input.itineraryId, input.docType, input.reference),
  });
  return `${baseUrl}/verify/${encodeURIComponent(input.itineraryId)}?${params.toString()}`;
}
