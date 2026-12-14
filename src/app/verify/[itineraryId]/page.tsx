import type { Metadata } from "next";
import { headers } from "next/headers";
import { db } from "@/lib/db";
import { MARKETPLACE_BRAND } from "@/lib/brand";
import { verifyDocumentSignature } from "@/lib/verify";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

const DOC_LABELS: Record<string, string> = {
  itinerary: "Detailed itinerary",
  quotation: "Quotation",
  summary: "Trip summary",
  confirmation: "Booking confirmation",
  invoice: "Invoice",
};

export const metadata: Metadata = {
  title: `Document verification · ${MARKETPLACE_BRAND.fullName}`,
};

const VERIFIABLE = Object.keys(DOC_LABELS);

function BrandLockup() {
  return (
    <div className="flex items-center gap-3">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={MARKETPLACE_BRAND.logoPath} alt="" className="h-11 w-11" />
      <div className="leading-tight">
        <p className="font-display text-lg text-ivory">{MARKETPLACE_BRAND.name}</p>
        <p className="text-[10px] uppercase tracking-luxe text-gold-soft">{MARKETPLACE_BRAND.descriptor}</p>
      </div>
    </div>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-ivory">
      <div className="bg-forest px-6 py-5">
        <div className="mx-auto max-w-3xl">
          <BrandLockup />
        </div>
      </div>
      <div className="mx-auto max-w-3xl px-4 py-10 md:px-8">
        <div className="rounded-2xl border border-line bg-white p-8 shadow-card md:p-10">{children}</div>
        <p className="mt-6 text-center text-[11px] uppercase tracking-luxe text-muted">
          {MARKETPLACE_BRAND.fullName}
        </p>
      </div>
    </main>
  );
}

export default async function VerifyDocumentPage({
  params,
  searchParams,
}: {
  params: Promise<{ itineraryId: string }>;
  searchParams: Promise<{ d?: string; r?: string; t?: string }>;
}) {
  const { itineraryId } = await params;
  const { d = "", r = "", t = "" } = await searchParams;

  const ip = clientIp(await headers());
  const limit = rateLimit(`verify-page:${ip}`, 120, 60_000);
  if (!limit.allowed) {
    return (
      <Shell>
        <h1 className="font-display text-2xl text-charcoal">Too many requests</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">Please wait a moment and scan the code again.</p>
      </Shell>
    );
  }

  const valid =
    VERIFIABLE.includes(d) &&
    r.length > 0 &&
    t.length > 0 &&
    verifyDocumentSignature({ itineraryId, docType: d, reference: r, token: t });

  if (!valid) {
    return (
      <Shell>
        <p className="text-[11px] uppercase tracking-luxe text-gold">Verification</p>
        <h1 className="mt-2 font-display text-2xl text-charcoal">This code could not be verified</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          The QR code or link is incomplete or has been altered. For your security, confirm the document details
          directly with your tour operator before making any payment.
        </p>
      </Shell>
    );
  }

  const itinerary = await db.itinerary.findUnique({
    where: { id: itineraryId },
    include: { operator: true },
  });

  if (!itinerary || itinerary.reference !== r) {
    return (
      <Shell>
        <p className="text-[11px] uppercase tracking-luxe text-gold">Verification</p>
        <h1 className="mt-2 font-display text-2xl text-charcoal">Document not found</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          This document reference is no longer available. Please contact your tour operator for a current copy.
        </p>
      </Shell>
    );
  }

  const operator = itinerary.operator;
  const docLabel = DOC_LABELS[d];

  return (
    <Shell>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[11px] uppercase tracking-luxe text-gold">Verification</p>
        <span className="inline-flex items-center gap-2 rounded-full border border-forest/25 bg-forest-mist px-3 py-1 text-xs font-medium text-forest">
          <span className="h-1.5 w-1.5 rounded-full bg-forest" aria-hidden="true" />
          Authentic document
        </span>
      </div>
      <h1 className="mt-2 font-display text-3xl text-charcoal">{docLabel} verified</h1>
      <p className="mt-3 text-sm leading-relaxed text-muted">
        This {docLabel.toLowerCase()} was issued through {MARKETPLACE_BRAND.fullName} by {operator.name}.
      </p>

      <dl className="mt-7 grid gap-x-8 gap-y-4 border-t border-line pt-6 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-[10px] uppercase tracking-luxe text-muted">Reference</dt>
          <dd className="mt-1 font-medium text-charcoal">{r}</dd>
        </div>
        <div>
          <dt className="text-[10px] uppercase tracking-luxe text-muted">Document</dt>
          <dd className="mt-1 font-medium text-charcoal">{docLabel}</dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-[10px] uppercase tracking-luxe text-muted">Journey</dt>
          <dd className="mt-1 font-medium text-charcoal">{itinerary.title}</dd>
        </div>
        <div>
          <dt className="text-[10px] uppercase tracking-luxe text-muted">Travel dates</dt>
          <dd className="mt-1 text-charcoal">
            {itinerary.startDate && itinerary.endDate
              ? `${formatDate(itinerary.startDate)} – ${formatDate(itinerary.endDate)}`
              : "Dates to be confirmed"}
          </dd>
        </div>
        <div>
          <dt className="text-[10px] uppercase tracking-luxe text-muted">Tour operator</dt>
          <dd className="mt-1 text-charcoal">{operator.name}</dd>
        </div>
      </dl>

      <div className="mt-7 rounded-xl border border-line bg-ivory p-5 text-sm text-muted">
        <p className="font-medium text-charcoal">Contact your tour operator</p>
        <p className="mt-1">
          {[operator.email, operator.phone, operator.website, operator.address].filter(Boolean).join(" · ") ||
            "Contact details are listed on your document."}
        </p>
        <p className="mt-3 text-xs leading-relaxed">
          Always confirm payment instructions directly with {operator.name} before sending funds. Scanning this code
          confirms the document reference was issued via {MARKETPLACE_BRAND.fullName}.
        </p>
      </div>
    </Shell>
  );
}
