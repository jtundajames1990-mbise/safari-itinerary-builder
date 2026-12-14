import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { hashToken, shareTokenUsable } from "@/lib/tokens";
import { parseSnapshot } from "@/lib/proposal";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { PUBLIC_PDF_TYPES, renderTravelPdf } from "@/components/pdf/document";
import type { PdfDocType, PdfData } from "@/components/pdf/document";
import { appBaseUrl } from "@/lib/brand";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function badRequest(message: string, status = 400) {
  return new NextResponse(message, { status, headers: { "content-type": "text/plain; charset=utf-8" } });
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string; docType: string }> },
) {
  const { token, docType: rawType } = await params;
  if (!PUBLIC_PDF_TYPES.includes(rawType as PdfDocType)) return badRequest("Unknown document type.");
  const docType = rawType as PdfDocType;

  const ip = clientIp(await headers());
  const limit = rateLimit(`pdf-public:${token.slice(0, 10)}:${ip}`, 30, 10 * 60_000);
  if (!limit.allowed) return badRequest("Too many downloads. Please wait and try again.", 429);

  const tokenRecord = await db.proposalShareToken.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { proposal: true },
  });
  if (!tokenRecord) return badRequest("This link is unavailable.", 404);
  if (!shareTokenUsable({ revokedAt: tokenRecord.revokedAt, expiresAt: tokenRecord.expiresAt })) {
    return badRequest("This link has expired or was revoked.", 410);
  }

  const snapshot = parseSnapshot(tokenRecord.proposal.snapshotJson);
  const qr =
    docType === "itinerary"
      ? {
          url: `${appBaseUrl()}/p/${encodeURIComponent(token)}`,
          caption: "Scan to view",
        }
      : null;
  const data: PdfData = { docType, snapshot, booking: null, qr };

  let buffer: Buffer;
  try {
    buffer = await renderTravelPdf(data);
  } catch (error) {
    console.error("[pdf:public] render failed", error);
    return badRequest("The document could not be rendered.", 500);
  }

  await db.proposalShareToken.update({
    where: { id: tokenRecord.id },
    data: { lastAccessedAt: new Date() },
  });
  await db.document.create({
    data: {
      operatorId: tokenRecord.proposal.operatorId,
      itineraryId: tokenRecord.proposal.itineraryId,
      proposalId: tokenRecord.proposalId,
      type: docType,
      format: "PDF",
    },
  });

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `inline; filename="${snapshot.reference}-${docType}.pdf"`,
      "cache-control": "private, no-store",
    },
  });
}
