import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { EmptyState, PageHeader, Pagination, StatusBadge } from "@/components/ui";
import { formatDateRange, formatMoney } from "@/lib/format";
import { BOOKING_STATUSES, STATUS_LABELS } from "@/lib/constants";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 12;

export default async function BookingsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; page?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const q = (params.q ?? "").trim();
  const status = BOOKING_STATUSES.includes((params.status ?? "") as (typeof BOOKING_STATUSES)[number]) ? params.status! : "";
  const page = Math.max(Number(params.page ?? "1") || 1, 1);

  const where: Prisma.BookingWhereInput = { operatorId: user.operatorId };
  if (status) where.status = status;
  if (q) {
    where.itinerary = {
      is: {
        OR: [
          { title: { contains: q } },
          { reference: { contains: q } },
          { client: { is: { name: { contains: q } } } },
        ],
      },
    };
  }

  const [bookings, total] = await Promise.all([
    db.booking.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { itinerary: { include: { client: true } }, payments: true },
    }),
    db.booking.count({ where }),
  ]);
  const totalPages = Math.max(Math.ceil(total / PAGE_SIZE), 1);
  const query = new URLSearchParams();
  if (q) query.set("q", q);
  if (status) query.set("status", status);

  return (
    <div>
      <PageHeader
        eyebrow="Reservations"
        title="Bookings"
        description="Track confirmed trips, deposits and balances in one place. Bookings are created from accepted proposals."
      />

      <form method="get" className="mb-5 flex flex-wrap items-center gap-2">
        <input className="input max-w-sm" name="q" defaultValue={q} placeholder="Search reference, trip or client" />
        <select className="input max-w-[180px]" name="status" defaultValue={status}>
          <option value="">All statuses</option>
          {BOOKING_STATUSES.map((value) => (
            <option key={value} value={value}>
              {STATUS_LABELS[value] ?? value}
            </option>
          ))}
        </select>
        <button type="submit" className="btn-outline">
          Filter
        </button>
        {q || status ? (
          <Link href="/bookings" className="btn-ghost">
            Reset
          </Link>
        ) : null}
      </form>

      {bookings.length === 0 ? (
        <EmptyState
          title="No bookings here"
          description="When a traveller accepts a proposal, a booking appears automatically (if enabled in workflow settings) — or create one from the proposal tab."
        />
      ) : (
        <div className="space-y-3">
          {bookings.map((booking) => {
            const paid = booking.payments
              .filter((payment) => payment.status === "PAID")
              .reduce((sum, payment) => sum + payment.amount, 0);
            const balance = booking.totalAmount - paid;
            return (
              <Link
                key={booking.id}
                href={`/bookings/${booking.id}`}
                className="card flex flex-col gap-3 p-5 transition hover:border-gold/60 md:flex-row md:items-center md:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs tracking-wide text-gold">{booking.itinerary.reference}</span>
                    <StatusBadge status={booking.status} />
                  </div>
                  <p className="mt-1 truncate font-display text-lg text-charcoal">{booking.itinerary.title}</p>
                  <p className="mt-0.5 text-xs text-muted">
                    {booking.itinerary.client?.name ?? "No client"} ·{" "}
                    {formatDateRange(booking.itinerary.startDate, booking.itinerary.endDate)}
                  </p>
                </div>
                <div className="flex shrink-0 items-end gap-6 md:flex-col md:items-end md:gap-1">
                  <div className="text-right">
                    <p className="text-[11px] uppercase tracking-wide text-muted">Paid</p>
                    <p className="text-sm font-medium text-charcoal">{formatMoney(paid, booking.currency)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] uppercase tracking-wide text-muted">Balance</p>
                    <p className={`text-sm font-medium ${balance > 0.005 ? "text-red-700" : "text-forest"}`}>
                      {formatMoney(balance, booking.currency)}
                    </p>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} baseHref={`/bookings${query.toString() ? `?${query}` : ""}`} />
    </div>
  );
}
