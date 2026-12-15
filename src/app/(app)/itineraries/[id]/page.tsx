import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { daysInclusive, toDateInput } from "@/lib/dates";
import { computePricingForItinerary } from "@/lib/itinerary-pricing";
import { parseWorkflow } from "@/lib/workflow";
import { formatDate, formatMoney } from "@/lib/format";
import { StatusBadge } from "@/components/ui";
import { OverviewForm } from "@/components/builder/overview-form";
import { DeleteItineraryControl } from "@/components/builder/delete-itinerary";
import { DaysTab } from "@/components/builder/days-tab";
import { RouteTab } from "@/components/builder/route-tab";
import { PricingTab } from "@/components/builder/pricing-tab";
import { TermsForm } from "@/components/builder/terms-form";
import { ProposalTab } from "@/components/builder/proposal-tab";
import type { DayDTO } from "@/components/builder/types";

export const dynamic = "force-dynamic";

const TABS = [
  { key: "overview", label: "Overview" },
  { key: "days", label: "Days" },
  { key: "route", label: "Route" },
  { key: "pricing", label: "Pricing" },
  { key: "terms", label: "Inclusions & policies" },
  { key: "proposal", label: "Proposal" },
] as const;

function parseImages(json: string | null): string[] {
  if (!json) return [];
  try {
    const parsed = JSON.parse(json);
    if (Array.isArray(parsed)) return parsed.filter((v): v is string => typeof v === "string");
  } catch {
    return json
      .split(/\r?\n|,/)
      .map((s) => s.trim())
      .filter((s) => s.startsWith("http"));
  }
  return [];
}

export default async function BuilderPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const { tab: tabParam } = await searchParams;
  const tab = TABS.some((t) => t.key === tabParam) ? (tabParam as string) : "overview";

  const itinerary = await db.itinerary.findFirst({
    where: { id, operatorId: user.operatorId },
    include: {
      operator: true,
      client: true,
      days: {
        include: { activities: { orderBy: { sortOrder: "asc" } } },
        orderBy: { dayNumber: "asc" },
      },
      costItems: { orderBy: { sortOrder: "asc" } },
      proposals: { orderBy: { version: "desc" } },
      bookings: { where: { status: { not: "CANCELLED" } }, orderBy: { createdAt: "desc" } },
    },
  });
  if (!itinerary) notFound();

  const [clients, libraryItems, otherDays] = await Promise.all([
    db.client.findMany({
      where: { operatorId: user.operatorId },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
      take: 300,
    }),
    db.libraryItem.findMany({
      where: { active: true, OR: [{ isPublic: true }, { operatorId: user.operatorId }] },
      orderBy: { name: "asc" },
      select: { id: true, name: true, category: true, price: true, currency: true, isPublic: true },
      take: 300,
    }),
    db.itineraryDay.findMany({
      where: { itinerary: { operatorId: user.operatorId, id: { not: id } } },
      include: { itinerary: { select: { title: true } } },
      orderBy: [{ itineraryId: "asc" }, { dayNumber: "asc" }],
      take: 300,
    }),
  ]);

  const [shares, feedback] = await Promise.all([
    db.proposalShareToken.findMany({
      where: { proposal: { itineraryId: id } },
      orderBy: { createdAt: "desc" },
      include: { proposal: { select: { version: true } } },
    }),
    db.clientFeedback.findMany({
      where: { proposal: { itineraryId: id } },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const latestProposal = itinerary.proposals[0] ?? null;
  const pricing = computePricingForItinerary({
    itinerary,
    operator: itinerary.operator,
    items: itinerary.costItems,
    dayCount: itinerary.days.length,
  });
  const workflow = parseWorkflow(itinerary.operator.workflowJson);

  const tripDays =
    itinerary.startDate && itinerary.endDate
      ? daysInclusive(itinerary.startDate, itinerary.endDate)
      : null;

  const dayWarnings: string[] = [];
  const untitled = itinerary.days.filter((d) => !d.title.trim()).map((d) => d.dayNumber);
  if (untitled.length > 0) dayWarnings.push(`Day${untitled.length > 1 ? "s" : ""} ${untitled.join(", ")} still need a title.`);
  const undated = itinerary.days.filter((d) => !d.date).map((d) => d.dayNumber);
  if (undated.length > 0) dayWarnings.push(`Day${undated.length > 1 ? "s" : ""} ${undated.join(", ")} have no date.`);
  const noAccommodation = itinerary.days
    .filter((d, index) => index < itinerary.days.length - 1 && !d.accommodation)
    .map((d) => d.dayNumber);
  if (noAccommodation.length > 0) {
    dayWarnings.push(`Day${noAccommodation.length > 1 ? "s" : ""} ${noAccommodation.join(", ")} have no accommodation (fine for non-overnight days).`);
  }
  const noDestination = itinerary.days.filter((d) => !d.destination).map((d) => d.dayNumber);
  if (noDestination.length > 0) dayWarnings.push(`Day${noDestination.length > 1 ? "s" : ""} ${noDestination.join(", ")} have no destination.`);
  if (tripDays !== null && itinerary.days.length !== tripDays) {
    dayWarnings.push(`Trip dates span ${tripDays} days but ${itinerary.days.length} day cards exist.`);
  }
  if (itinerary.costItems.length === 0) dayWarnings.push("No cost items yet — pricing and proposals will be empty.");
  if (!itinerary.startDate || !itinerary.endDate) dayWarnings.push("Travel dates are not set.");

  const proposalIssues: string[] = [];
  if (!itinerary.startDate || !itinerary.endDate) proposalIssues.push("Set arrival and departure dates.");
  if (itinerary.days.length === 0) proposalIssues.push("Add at least one day.");
  if (itinerary.costItems.length === 0) proposalIssues.push("Add at least one cost item so the proposal carries a price.");
  if (itinerary.overrideTotal !== null && !itinerary.overrideReason) {
    proposalIssues.push("Record a reason for the price override.");
  }

  const days: DayDTO[] = itinerary.days.map((day) => ({
    id: day.id,
    dayNumber: day.dayNumber,
    date: day.date ? day.date.toISOString() : null,
    title: day.title,
    destination: day.destination,
    routeDescription: day.routeDescription,
    description: day.description,
    startTime: day.startTime,
    endTime: day.endTime,
    accommodation: day.accommodation,
    roomType: day.roomType,
    mealPlan: day.mealPlan,
    breakfast: day.breakfast,
    lunch: day.lunch,
    dinner: day.dinner,
    packedLunch: day.packedLunch,
    vehicle: day.vehicle,
    guide: day.guide,
    driveKm: day.driveKm,
    driveMinutes: day.driveMinutes,
    parkVisits: day.parkVisits,
    optionalActivities: day.optionalActivities,
    includedServices: day.includedServices,
    excludedServices: day.excludedServices,
    images: parseImages(day.imagesJson),
    travelerNotes: day.travelerNotes,
    activities: day.activities.map((activity) => ({
      id: activity.id,
      name: activity.name,
      category: activity.category,
      time: activity.time,
      durationMinutes: activity.durationMinutes,
      location: activity.location,
      price: activity.price,
      currency: activity.currency,
      optional: activity.optional,
      notes: activity.notes,
    })),
  }));

  const copySources = otherDays.map((day) => ({
    id: day.id,
    label: `${day.itinerary.title} · Day ${day.dayNumber}${day.title ? ` — ${day.title}` : ""}`,
  }));

  const pricingSettings = {
    markupPct: itinerary.markupPct ?? itinerary.operator.defaultMarkupPct,
    taxRatePct: itinerary.taxRatePct ?? itinerary.operator.taxRatePct,
    taxInclusive: itinerary.taxInclusive ?? itinerary.operator.taxInclusive,
    depositPct: itinerary.depositPct ?? itinerary.operator.depositPct,
    discountType: itinerary.discountType ?? "PERCENT",
    discountValue: itinerary.discountValue ?? 0,
    feeRatePct: itinerary.feeRatePct ?? 0,
    fixedFee: itinerary.fixedFee ?? 0,
    perPersonFee: itinerary.perPersonFee ?? 0,
    singleSupplement: itinerary.singleSupplement ?? 0,
    singleTravelers: itinerary.singleTravelers ?? 0,
    overrideTotal: itinerary.overrideTotal,
    overrideReason: itinerary.overrideReason ?? "",
  };

  return (
    <div>
      <div className="mb-6">
        <Link href="/itineraries" className="text-xs font-medium text-muted hover:text-forest">
          ← All itineraries
        </Link>
        <div className="mt-3 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <p className="eyebrow">{itinerary.reference}</p>
              <StatusBadge status={itinerary.status} />
            </div>
            <h1 className="mt-2 font-display text-3xl leading-tight text-charcoal md:text-4xl">
              {itinerary.title}
            </h1>
            <p className="mt-2 text-sm text-muted">
              {formatDate(itinerary.startDate)} — {formatDate(itinerary.endDate)}
              {tripDays ? ` · ${tripDays} days` : ""} · {itinerary.adults} adult{itinerary.adults === 1 ? "" : "s"}
              {itinerary.children > 0 ? `, ${itinerary.children} child${itinerary.children === 1 ? "" : "ren"}` : ""}
              {itinerary.client ? ` · ${itinerary.client.name}` : " · No client"}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="chip border-line bg-white text-muted">
              Selling {formatMoney(pricing.totalSelling, itinerary.currency)}
            </span>
            <Link href={`/preview/${itinerary.id}`} target="_blank" className="btn-outline btn-sm">
              Preview proposal
            </Link>
            <a href={`/api/pdf/itinerary/${itinerary.id}`} target="_blank" className="btn-outline btn-sm">
              Download PDF
            </a>
            <Link href={`/itineraries/${itinerary.id}?tab=proposal`} className="btn-primary btn-sm">
              Proposal
            </Link>
          </div>
        </div>
      </div>

      <nav className="mb-6 flex gap-1 overflow-x-auto rounded-full border border-line bg-white p-1 text-sm">
        {TABS.map((item) => (
          <Link
            key={item.key}
            href={`/itineraries/${itinerary.id}?tab=${item.key}`}
            className={
              tab === item.key
                ? "flex-none rounded-full bg-forest px-4 py-2 font-medium text-ivory"
                : "flex-none rounded-full px-4 py-2 text-muted hover:bg-forest-mist hover:text-forest"
            }
          >
            {item.label}
          </Link>
        ))}
      </nav>

      {dayWarnings.length > 0 && tab !== "proposal" ? (
        <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-900">
          <p className="font-semibold uppercase tracking-wider">Review before issue</p>
          <ul className="mt-1 list-inside list-disc space-y-0.5">
            {dayWarnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {tab === "overview" ? (
        <>
          <OverviewForm
            itineraryId={itinerary.id}
            clients={clients}
            initialValues={{
              title: itinerary.title,
              clientId: itinerary.clientId ?? "",
              adults: itinerary.adults,
              children: itinerary.children,
              childrenAges: itinerary.childrenAges ?? "",
              startDate: toDateInput(itinerary.startDate),
              endDate: toDateInput(itinerary.endDate),
              country: itinerary.country,
              regions: itinerary.regions ?? "",
              travelStyle: itinerary.travelStyle,
              language: itinerary.language,
              currency: itinerary.currency,
              introduction: itinerary.introduction ?? "",
              internalNotes: itinerary.internalNotes ?? "",
              heroImageUrl: itinerary.heroImageUrl ?? "",
            }}
          />
          <div className="card mt-6 flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-charcoal">Delete this itinerary</p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted">
                Permanently removes {itinerary.reference}, its days, pricing, proposals, bookings and documents. This cannot be undone.
              </p>
            </div>
            <DeleteItineraryControl itineraryId={itinerary.id} reference={itinerary.reference} />
          </div>
        </>
      ) : null}

      {tab === "days" ? (
        <DaysTab
          itineraryId={itinerary.id}
          days={days}
          libraryItems={libraryItems}
          copySources={copySources}
          currency={itinerary.currency}
        />
      ) : null}

      {tab === "route" ? (
        <RouteTab itineraryId={itinerary.id} days={days} mapConfigured={Boolean(process.env.GOOGLE_MAPS_API_KEY)} />
      ) : null}

      {tab === "pricing" ? (
        <PricingTab
          itineraryId={itinerary.id}
          currency={itinerary.currency}
          adults={itinerary.adults}
          childCount={itinerary.children}
          tripDays={tripDays ?? itinerary.days.length}
          tripNights={Math.max((tripDays ?? itinerary.days.length) - 1, 0)}
          items={itinerary.costItems.map((item) => ({
            id: item.id,
            label: item.label,
            category: item.category,
            basis: item.basis,
            unitPrice: item.unitPrice,
            quantity: item.quantity,
            nights: item.nights,
            days: item.days,
            optional: item.optional,
            notes: item.notes,
          }))}
          settings={pricingSettings}
        />
      ) : null}

      {tab === "terms" ? (
        <TermsForm
          itineraryId={itinerary.id}
          initialValues={{
            inclusions: itinerary.inclusions ?? "",
            exclusions: itinerary.exclusions ?? "",
            accommodationSummary: itinerary.accommodationSummary ?? "",
            transportSummary: itinerary.transportSummary ?? "",
            parkFeesNote: itinerary.parkFeesNote ?? "",
            bookingConditions: itinerary.bookingConditions ?? "",
            paymentSchedule: itinerary.paymentSchedule ?? "",
            cancellationPolicy: itinerary.cancellationPolicy ?? "",
            childPolicy: itinerary.childPolicy ?? "",
            luggageGuidance: itinerary.luggageGuidance ?? "",
            clothingEquipment: itinerary.clothingEquipment ?? "",
            healthInfo: itinerary.healthInfo ?? "",
            importantNotes: itinerary.importantNotes ?? "",
            emergencyContact: itinerary.emergencyContact ?? "",
          }}
        />
      ) : null}

      {tab === "proposal" ? (
        <ProposalTab
          itineraryId={itinerary.id}
          status={itinerary.status}
          issues={proposalIssues}
          proposals={itinerary.proposals.map((proposal) => ({
            id: proposal.id,
            version: proposal.version,
            status: proposal.status,
            totalSelling: proposal.totalSelling,
            currency: proposal.currency,
            depositAmount: proposal.depositAmount,
            issuedAt: proposal.issuedAt.toISOString(),
          }))}
          shares={shares.map((share) => ({
            id: share.id,
            proposalId: share.proposalId,
            version: share.proposal.version,
            createdAt: share.createdAt.toISOString(),
            expiresAt: share.expiresAt ? share.expiresAt.toISOString() : null,
            revokedAt: share.revokedAt ? share.revokedAt.toISOString() : null,
            lastAccessedAt: share.lastAccessedAt ? share.lastAccessedAt.toISOString() : null,
          }))}
          feedback={feedback.map((entry) => ({
            id: entry.id,
            type: entry.type,
            message: entry.message,
            clientName: entry.clientName,
            versionInt: entry.versionInt,
            createdAt: entry.createdAt.toISOString(),
          }))}
          bookingId={itinerary.bookings[0]?.id ?? null}
        />
      ) : null}

      {tab === "proposal" && latestProposal ? (
        <p className="mt-4 text-xs text-muted">
          Latest issued version: v{latestProposal.version} · workflow{" "}
          {workflow.acceptanceCreatesBooking ? "creates a pending booking on acceptance" : "leaves acceptance for manual booking"} ·{" "}
          {workflow.requiresDepositBeforeConfirm ? "deposit required before confirmation" : "confirmation does not require a deposit"}.
        </p>
      ) : null}
    </div>
  );
}
