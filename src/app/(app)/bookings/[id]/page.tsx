import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { StatusBadge } from "@/components/ui";
import { formatDate, formatDateRange, formatMoney } from "@/lib/format";
import { STATUS_LABELS } from "@/lib/constants";
import { parseWorkflow } from "@/lib/workflow";
import { deletePayment, markPaymentPaid } from "../actions";
import { AddPaymentForm, BookingActions } from "../booking-forms";

export const dynamic = "force-dynamic";

export default async function BookingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;

  const booking = await db.booking.findFirst({
    where: { id, operatorId: user.operatorId },
    include: {
      itinerary: { include: { client: true } },
      payments: { orderBy: { createdAt: "asc" } },
    },
  });
  if (!booking) notFound();

  const paid = booking.payments
    .filter((payment) => payment.status === "PAID")
    .reduce((sum, payment) => sum + payment.amount, 0);
  const balance = booking.totalAmount - paid;
  const workflowRow = await db.operator.findUniqueOrThrow({
    where: { id: user.operatorId },
    select: { workflowJson: true },
  });
  const workflow = parseWorkflow(workflowRow.workflowJson);
  const depositHint = workflow.requiresDepositBeforeConfirm
    ? `Confirm once at least ${formatMoney(booking.depositAmount, booking.currency)} of the deposit is recorded as paid.`
    : null;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Booking · {booking.itinerary.reference}</p>
          <div className="mt-1 flex items-center gap-3">
            <h1 className="font-display text-3xl text-charcoal">{booking.itinerary.title}</h1>
            <StatusBadge status={booking.status} />
          </div>
          <p className="mt-1 text-sm text-muted">
            {booking.itinerary.client?.name ?? "No client"} ·{" "}
            {formatDateRange(booking.itinerary.startDate, booking.itinerary.endDate)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/itineraries/${booking.itineraryId}`} className="btn-outline btn-sm">
            Open itinerary
          </Link>
          <Link href={`/preview/${booking.itineraryId}`} className="btn-ghost btn-sm">
            Client preview
          </Link>
          <a href={`/api/pdf/confirmation/${booking.itineraryId}`} target="_blank" className="btn-outline btn-sm">
            Confirmation PDF
          </a>
          {booking.status !== "CANCELLED" ? (
            <a href={`/api/pdf/invoice/${booking.itineraryId}`} target="_blank" className="btn-outline btn-sm">
              Invoice PDF
            </a>
          ) : null}
          <Link href="/bookings" className="btn-ghost btn-sm">
            All bookings
          </Link>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <div className="card p-4">
          <p className="text-[11px] uppercase tracking-wide text-muted">Trip total</p>
          <p className="mt-1 font-display text-2xl text-charcoal">{formatMoney(booking.totalAmount, booking.currency)}</p>
        </div>
        <div className="card p-4">
          <p className="text-[11px] uppercase tracking-wide text-muted">Paid</p>
          <p className="mt-1 font-display text-2xl text-forest">{formatMoney(paid, booking.currency)}</p>
        </div>
        <div className="card p-4">
          <p className="text-[11px] uppercase tracking-wide text-muted">Balance</p>
          <p className={`mt-1 font-display text-2xl ${balance > 0.005 ? "text-red-700" : "text-charcoal"}`}>
            {formatMoney(balance, booking.currency)}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-[11px] uppercase tracking-wide text-muted">Deposit</p>
          <p className="mt-1 font-display text-2xl text-charcoal">{formatMoney(booking.depositAmount, booking.currency)}</p>
        </div>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <AddPaymentForm bookingId={booking.id} currency={booking.currency} />

          <div className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-5 py-3">
              <h3 className="font-display text-lg text-charcoal">Payment ledger</h3>
              <span className="text-xs text-muted">{booking.payments.length} entries</span>
            </div>
            {booking.payments.length === 0 ? (
              <p className="px-5 py-6 text-sm text-muted">No payments recorded yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-line bg-ivory/60 text-left text-[11px] uppercase tracking-wide text-muted">
                      <th className="px-5 py-2 font-medium">Amount</th>
                      <th className="px-3 py-2 font-medium">Method</th>
                      <th className="px-3 py-2 font-medium">Status</th>
                      <th className="px-3 py-2 font-medium">Due / paid</th>
                      <th className="px-3 py-2 font-medium">Reference</th>
                      <th className="px-5 py-2 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {booking.payments.map((payment) => (
                      <tr key={payment.id} className="border-b border-line/70 last:border-0">
                        <td className="px-5 py-3 font-medium text-charcoal">
                          {formatMoney(payment.amount, payment.currency)}
                          {payment.notes ? <span className="block text-[11px] font-normal text-muted">{payment.notes}</span> : null}
                        </td>
                        <td className="px-3 py-3 text-xs text-muted">{payment.method.replaceAll("_", " ").toLowerCase()}</td>
                        <td className="px-3 py-3">
                          <span className={payment.status === "PAID" ? "chip border-forest/20 bg-forest/5 text-forest" : "chip border-gold/30 bg-gold-pale/40 text-gold"}>
                            {STATUS_LABELS[payment.status] ?? payment.status}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-xs text-muted">
                          {payment.paidAt
                            ? `Paid ${formatDate(payment.paidAt)}`
                            : payment.dueDate
                              ? `Due ${formatDate(payment.dueDate)}`
                              : "—"}
                        </td>
                        <td className="px-3 py-3 text-xs text-muted">{payment.reference ?? "—"}</td>
                        <td className="px-5 py-3">
                          <div className="flex justify-end gap-1">
                            {payment.status !== "PAID" ? (
                              <form action={markPaymentPaid.bind(null, payment.id)}>
                                <button type="submit" className="btn-outline btn-sm text-xs">
                                  Mark paid
                                </button>
                              </form>
                            ) : null}
                            <form action={deletePayment.bind(null, payment.id)}>
                              <button type="submit" className="btn-ghost btn-sm text-xs text-muted hover:text-red-700">
                                Delete
                              </button>
                            </form>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <BookingActions bookingId={booking.id} status={booking.status} depositHint={depositHint} />

          <div className="card p-5">
            <h3 className="font-display text-lg text-charcoal">Trip details</h3>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Travellers</dt>
                <dd className="text-charcoal">
                  {booking.itinerary.adults} adult{booking.itinerary.adults === 1 ? "" : "s"}
                  {booking.itinerary.children > 0 ? `, ${booking.itinerary.children} child` : ""}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Departure</dt>
                <dd className="text-charcoal">{booking.itinerary.startDate ? formatDate(booking.itinerary.startDate) : "—"}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Return</dt>
                <dd className="text-charcoal">{booking.itinerary.endDate ? formatDate(booking.itinerary.endDate) : "—"}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Currency</dt>
                <dd className="text-charcoal">{booking.currency}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Created</dt>
                <dd className="text-charcoal">{formatDate(booking.createdAt)}</dd>
              </div>
              {booking.confirmedAt ? (
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Confirmed</dt>
                  <dd className="text-charcoal">{formatDate(booking.confirmedAt)}</dd>
                </div>
              ) : null}
              {booking.cancellationReason ? (
                <div className="border-t border-line pt-2">
                  <dt className="text-muted">Cancellation reason</dt>
                  <dd className="mt-1 text-charcoal">{booking.cancellationReason}</dd>
                </div>
              ) : null}
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}
