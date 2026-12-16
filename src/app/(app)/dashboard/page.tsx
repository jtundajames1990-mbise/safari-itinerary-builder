import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { EmptyState, PageHeader, StatCard, StatusBadge } from "@/components/ui";
import { formatDate, formatMoney, percent } from "@/lib/format";
import { buildLearningSummary, getTutorialProgressMap, listTutorialCards } from "@/lib/tutorial/service";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await requireUser();
  const operatorId = user.operatorId;
  const today = new Date();

  const [operator, statusCounts, proposals, confirmedBookings, sentItineraryCount, pendingAgg, upcoming, duePayments, recent] =
    await Promise.all([
      db.operator.findUnique({ where: { id: operatorId } }),
      db.itinerary.groupBy({ by: ["status"], where: { operatorId }, _count: { _all: true } }),
      db.proposal.findMany({
        where: { operatorId },
        select: { itineraryId: true, version: true, status: true, totalSelling: true, currency: true },
      }),
      db.booking.count({ where: { operatorId, status: { in: ["CONFIRMED", "COMPLETED"] } } }),
      db.itinerary.count({ where: { operatorId, proposals: { some: {} } } }),
      db.payment.aggregate({
        _sum: { amount: true },
        where: { status: "DUE", booking: { operatorId, status: { in: ["PENDING", "CONFIRMED"] } } },
      }),
      db.itinerary.findMany({
        where: {
          operatorId,
          startDate: { gte: today },
          status: { in: ["ISSUED", "CHANGES_REQUESTED", "ACCEPTED", "BOOKING_PENDING", "CONFIRMED"] },
        },
        orderBy: { startDate: "asc" },
        take: 5,
        include: { client: true },
      }),
      db.payment.findMany({
        where: { status: "DUE", booking: { operatorId } },
        orderBy: { dueDate: "asc" },
        take: 5,
        include: { booking: { include: { itinerary: true } } },
      }),
      db.itinerary.findMany({
        where: { operatorId },
        orderBy: { updatedAt: "desc" },
        take: 6,
        include: {
          client: true,
          proposals: { orderBy: { version: "desc" }, take: 1, select: { totalSelling: true, currency: true, status: true } },
        },
      }),
    ]);

  const counts = Object.fromEntries(statusCounts.map((row) => [row.status, row._count._all])) as Record<string, number>;
  const totalItineraries = statusCounts.reduce((sum, row) => sum + row._count._all, 0);

  const latestByItinerary = new Map<string, (typeof proposals)[number]>();
  for (const proposal of [...proposals].sort((a, b) => a.version - b.version)) {
    latestByItinerary.set(proposal.itineraryId, proposal);
  }
  const latest = Array.from(latestByItinerary.values());
  const approvedCount = latest.filter((p) => p.status === "ACCEPTED").length;

  const quoteByCurrency = new Map<string, number>();
  for (const proposal of latest) {
    if (!["ISSUED", "CHANGES_REQUESTED", "ACCEPTED"].includes(proposal.status)) continue;
    quoteByCurrency.set(proposal.currency, (quoteByCurrency.get(proposal.currency) ?? 0) + proposal.totalSelling);
  }
  const primaryCurrency = operator?.currency ?? "USD";
  const quotedRevenue = quoteByCurrency.get(primaryCurrency) ?? 0;
  const otherCurrencies = Array.from(quoteByCurrency.keys()).filter((c) => c !== primaryCurrency);

  const dueByCurrency = new Map<string, number>();
  for (const payment of duePayments) {
    const currency = payment.booking.currency;
    dueByCurrency.set(currency, (dueByCurrency.get(currency) ?? 0) + payment.amount);
  }
  const pendingCurrencySum = pendingAgg._sum.amount ?? 0;
  const conversion = percent(confirmedBookings, sentItineraryCount || 0);

  const [tutorialCards, tutorialProgress] = await Promise.all([
    listTutorialCards({ userId: user.id }).catch(() => []),
    getTutorialProgressMap(user.id).catch(() => new Map<string, { completed: boolean; lastViewedAt: number }>()),
  ]);
  const learning = tutorialCards.length ? buildLearningSummary(tutorialCards, tutorialProgress) : null;

  return (
    <div>
      <PageHeader
        eyebrow={`${formatDate(today)} · Workspace overview`}
        title={`Good day, ${user.name.split(" ")[0]}`}
        description="Every figure below is read live from your workspace. Drafts, proposals, approvals and bookings at a glance."
        actions={
          <>
            <Link href="/itineraries/new" className="btn-primary">
              Create itinerary
            </Link>
            <Link href="/clients" className="btn-outline">
              Manage clients
            </Link>
          </>
        }
      />

      <section className="card mb-8 flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between md:p-6">
        <div className="min-w-0">
          <p className="eyebrow-ink">Tutorials &amp; Learning Center</p>
          <h2 className="mt-1.5 font-display text-xl text-charcoal">Learn how to use the system</h2>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">
            {learning && learning.resume
              ? `Next lesson: ${learning.resume.title} — ${learning.resume.summary}`
              : "Forty-five short lessons on itineraries, pricing, proposal design, clients and bookings. Every lesson has a written guide you can follow without the video."}
          </p>
          {learning ? (
            <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted">
              <span className="tabular">
                {learning.completedCount}/{learning.totalPublished} lessons completed
              </span>
              <span className="usage-track inline-block h-1.5 w-28 align-middle">
                <span
                  className="usage-fill block h-full"
                  style={{ width: `${Math.max(learning.percentComplete, learning.completedCount > 0 ? 6 : 0)}%` }}
                />
              </span>
              <span>{learning.percentComplete}%</span>
            </p>
          ) : null}
        </div>
        <div className="flex flex-none flex-wrap items-center gap-2">
          <Link href="/tutorials" className="btn-gold">
            {learning && learning.completedCount > 0 && learning.resume ? "Continue learning" : "Learn how to use the system"}
          </Link>
          <Link href="/help" className="btn-outline btn-sm">
            Written manuals
          </Link>
        </div>
      </section>

      {totalItineraries === 0 ? (
        <div className="mb-8">
          <EmptyState
            title="Your studio is ready"
            description="Create your first itinerary to see live pipeline figures here. Nothing is pre-filled with invented statistics."
            action={
              <Link href="/itineraries/new" className="btn-gold">
                Create your first itinerary
              </Link>
            }
          />
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total itineraries" value={totalItineraries} hint={`${counts.DRAFT ?? 0} in draft`} />
        <StatCard label="Draft itineraries" value={counts.DRAFT ?? 0} hint="Not yet issued to clients" />
        <StatCard label="Proposals sent" value={sentItineraryCount} hint="Itineraries with issued proposals" />
        <StatCard label="Client-approved" value={approvedCount} hint="Latest version accepted" />
        <StatCard label="Confirmed bookings" value={confirmedBookings} hint="Confirmed and completed" />
        <StatCard
          label="Quoted revenue"
          value={formatMoney(quotedRevenue, primaryCurrency)}
          hint={otherCurrencies.length > 0 ? `Plus quotes in ${otherCurrencies.join(", ")}` : "Latest issued proposals"}
        />
        <StatCard
          label="Pending payments"
          value={formatMoney(pendingCurrencySum, primaryCurrency)}
          hint={`${duePayments.length > 0 ? "Payments due on bookings" : "No payments due"}`}
        />
        <StatCard label="Booking conversion" value={`${conversion}%`} hint="Confirmed / itineraries quoted" />
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <section className="card p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-xl text-charcoal">Recently edited</h2>
            <Link href="/itineraries" className="text-xs font-medium text-forest hover:underline">
              View all
            </Link>
          </div>
          {recent.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted">No itineraries yet.</p>
          ) : (
            <ul className="divide-y divide-line/70">
              {recent.map((itinerary) => {
                const latestProposal = itinerary.proposals[0];
                return (
                  <li key={itinerary.id}>
                    <Link
                      href={`/itineraries/${itinerary.id}`}
                      className="flex items-center justify-between gap-4 py-3 transition hover:opacity-80"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-charcoal">{itinerary.title}</p>
                        <p className="mt-0.5 text-xs text-muted">
                          {itinerary.reference}
                          {itinerary.client ? ` · ${itinerary.client.name}` : ""}
                          {itinerary.startDate ? ` · ${formatDate(itinerary.startDate)}` : ""}
                        </p>
                      </div>
                      <div className="flex flex-none items-center gap-3">
                        {latestProposal ? (
                          <span className="text-xs text-muted">
                            {formatMoney(latestProposal.totalSelling, latestProposal.currency)}
                          </span>
                        ) : null}
                        <StatusBadge status={itinerary.status} />
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <div className="space-y-6">
          <section className="card p-6">
            <h2 className="mb-4 font-display text-xl text-charcoal">Upcoming departures</h2>
            {upcoming.length === 0 ? (
              <p className="py-4 text-sm text-muted">No upcoming trips on issued or confirmed itineraries.</p>
            ) : (
              <ul className="space-y-3">
                {upcoming.map((trip) => (
                  <li key={trip.id} className="flex items-start justify-between gap-3 text-sm">
                    <div className="min-w-0">
                      <Link href={`/itineraries/${trip.id}`} className="truncate font-medium text-charcoal hover:text-forest">
                        {trip.title}
                      </Link>
                      <p className="text-xs text-muted">
                        {formatDate(trip.startDate)}
                        {trip.client ? ` · ${trip.client.name}` : ""}
                      </p>
                    </div>
                    <StatusBadge status={trip.status} />
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card p-6">
            <h2 className="mb-4 font-display text-xl text-charcoal">Payment reminders</h2>
            {duePayments.length === 0 ? (
              <p className="py-4 text-sm text-muted">No outstanding payments.</p>
            ) : (
              <ul className="space-y-3">
                {duePayments.map((payment) => (
                  <li key={payment.id} className="text-sm">
                    <div className="flex items-center justify-between gap-3">
                      <Link
                        href={`/bookings/${payment.bookingId}`}
                        className="truncate font-medium text-charcoal hover:text-forest"
                      >
                        {payment.booking.itinerary.title}
                      </Link>
                      <span className="font-medium text-charcoal">
                        {formatMoney(payment.amount, payment.currency)}
                      </span>
                    </div>
                    <p className="text-xs text-muted">
                      Due {payment.dueDate ? formatDate(payment.dueDate) : "date not set"}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      <section className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { href: "/itineraries/new", label: "Create itinerary", hint: "Start a new safari package" },
          { href: "/itineraries/new?intent=quote", label: "Create quotation", hint: "Price and issue a proposal" },
          { href: "/clients", label: "Manage clients", hint: "Contacts and traveller history" },
          { href: "/templates", label: "Manage templates", hint: "Reusable packages" },
        ].map((action) => (
          <Link
            key={action.href + action.label}
            href={action.href}
            className="card group flex flex-col justify-between p-5 transition hover:border-forest/30 hover:shadow-lift"
          >
            <span className="text-sm font-medium text-charcoal group-hover:text-forest">{action.label}</span>
            <span className="mt-1 text-xs text-muted">{action.hint}</span>
          </Link>
        ))}
      </section>
    </div>
  );
}
