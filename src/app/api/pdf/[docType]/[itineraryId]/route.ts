import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { buildProposalSnapshot, parseSnapshot } from "@/lib/proposal";
import { PDF_DOC_TYPES, renderTravelPdf } from "@/components/pdf/document";
import type { PdfDocType, PdfData, PdfBooking } from "@/components/pdf/document";
import { appBaseUrl } from "@/lib/brand";
import { documentVerifyUrl } from "@/lib/verify";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function badRequest(message: string, status = 400) {
  return new NextResponse(message, { status, headers: { "content-type": "text/plain; charset=utf-8" } });
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ docType: string; itineraryId: string }> },
) {
  const session = await getSession();
  if (!session) return badRequest("Sign in to download documents.", 401);

  const { docType: rawType, itineraryId } = await params;
  if (!PDF_DOC_TYPES.includes(rawType as PdfDocType)) return badRequest("Unknown document type.");
  const docType = rawType as PdfDocType;

  const itinerary = await db.itinerary.findFirst({
    where: { id: itineraryId, operatorId: session.operatorId },
    include: {
      client: true,
      days: { orderBy: { dayNumber: "asc" }, include: { activities: { orderBy: { sortOrder: "asc" } } } },
      costItems: { orderBy: { sortOrder: "asc" } },
    },
  });
  if (!itinerary) return badRequest("Itinerary not found.", 404);

  const operator = await db.operator.findUniqueOrThrow({ where: { id: session.operatorId } });
  const latestProposal = await db.proposal.findFirst({
    where: { itineraryId },
    orderBy: { version: "desc" },
  });

  let booking: PdfBooking | null = null;
  if (docType === "confirmation" || docType === "invoice") {
    const record = await db.booking.findFirst({
      where: { itineraryId, operatorId: session.operatorId },
      orderBy: { createdAt: "desc" },
      include: { payments: { orderBy: { createdAt: "asc" } } },
    });
    if (!record) return badRequest("Create a booking before generating this document.");
    if (docType === "invoice" && record.status === "CANCELLED") {
      return badRequest("Cancelled bookings cannot be invoiced.");
    }
    booking = {
      status: record.status,
      totalAmount: record.totalAmount,
      depositAmount: record.depositAmount,
      confirmedAt: record.confirmedAt,
      createdAt: record.createdAt,
      payments: record.payments.map((payment) => ({
        amount: payment.amount,
        method: payment.method,
        status: payment.status,
        reference: payment.reference,
        dueDate: payment.dueDate,
        paidAt: payment.paidAt,
      })),
    };
  }

  let snapshot;
  let proposalId: string | null = null;
  if (docType === "quotation" && latestProposal) {
    snapshot = parseSnapshot(latestProposal.snapshotJson);
    proposalId = latestProposal.id;
  } else {
    snapshot = buildProposalSnapshot(
      { itinerary, days: itinerary.days, costItems: itinerary.costItems, client: itinerary.client, operator },
      (latestProposal?.version ?? 0) + 1,
    ).snapshot;
  }

  const qr =
    docType === "itinerary" || docType === "invoice"
      ? {
          url: documentVerifyUrl(appBaseUrl(), { itineraryId, docType, reference: snapshot.reference }),
          caption: "Scan to verify",
        }
      : null;
  const data: PdfData = { docType, snapshot, booking, qr };
  let buffer: Buffer;
  try {
    buffer = await renderTravelPdf(data);
  } catch (error) {
    console.error("[pdf] render failed", error);
    return badRequest("The document could not be rendered. Check the itinerary content and try again.", 500);
  }

  await db.document.create({
    data: {
      operatorId: session.operatorId,
      itineraryId,
      proposalId,
      type: docType,
      format: "PDF",
      createdById: session.id,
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
