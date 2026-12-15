import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { getContactConfig, isPlatformAdmin } from "@/lib/subscription/config";
import { renderInvoicePdf } from "@/lib/subscription/invoice-pdf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function text(message: string, status: number) {
  return new NextResponse(message, { status, headers: { "content-type": "text/plain; charset=utf-8" } });
}

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return text("Sign in to download receipts.", 401);

  const { id } = await params;
  const invoice = await db.subscriptionInvoice.findUnique({
    where: { id },
    include: { order: true },
  });
  if (!invoice) return text("Receipt not found.", 404);
  if (invoice.operatorId !== session.operatorId && !isPlatformAdmin(session)) {
    return text("Receipt not found.", 404);
  }
  if (invoice.status !== "PAID") {
    return text("A receipt is available once this invoice has been paid.", 409);
  }

  const operator = await db.operator.findUnique({
    where: { id: invoice.operatorId },
    select: { name: true, email: true, phone: true, website: true },
  });
  if (!operator) return text("Receipt not found.", 404);

  let buffer: Buffer;
  try {
    buffer = await renderInvoicePdf({
      invoice,
      order: { number: invoice.order.number, kind: invoice.order.kind },
      operator,
      supportEmail: getContactConfig().email,
    });
  } catch (error) {
    console.error("[subscription:invoice-pdf] render failed", error);
    return text("The receipt could not be rendered. Please try again.", 500);
  }

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `inline; filename="${invoice.number}.pdf"`,
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
    },
  });
}
