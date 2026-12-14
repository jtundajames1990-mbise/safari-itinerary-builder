"use client";

import { useActionState } from "react";
import { FormMessage } from "@/components/ui";
import { PAYMENT_METHODS } from "@/lib/payments";
import { addPayment, cancelBooking, completeBooking, confirmBooking } from "@/app/(app)/bookings/actions";
import type { BookingState } from "@/app/(app)/bookings/actions";

const initial: BookingState = {};

const METHOD_LABELS: Record<string, string> = {
  BANK_TRANSFER: "Bank transfer",
  CASH: "Cash",
  CARD_TERMINAL: "Card terminal",
  OTHER: "Other",
};

export function AddPaymentForm({ bookingId, currency }: { bookingId: string; currency: string }) {
  const [state, formAction, pending] = useActionState(addPayment.bind(null, bookingId), initial);
  return (
    <form action={formAction} className="card p-5">
      <h3 className="font-display text-lg text-charcoal">Record a payment</h3>
      <p className="mt-1 text-xs text-muted">
        Log what was requested or received in {currency}. Nothing is charged automatically.
      </p>
      <div className="mt-4 grid gap-3 md:grid-cols-4">
        <div>
          <label className="label">Amount *</label>
          <input className="input" name="amount" type="number" min="0.01" step="0.01" required />
        </div>
        <div>
          <label className="label">Method</label>
          <select className="input" name="method" defaultValue="BANK_TRANSFER">
            {PAYMENT_METHODS.map((method) => (
              <option key={method} value={method}>
                {METHOD_LABELS[method] ?? method}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Due date</label>
          <input className="input" name="dueDate" type="date" />
        </div>
        <div>
          <label className="label">Reference</label>
          <input className="input" name="reference" placeholder="Bank ref / receipt no." />
        </div>
        <div className="md:col-span-3">
          <label className="label">Notes</label>
          <input className="input" name="notes" placeholder="Deposit, balance, instalment…" />
        </div>
        <div className="flex items-end">
          <button type="submit" className="btn-primary w-full" disabled={pending}>
            {pending ? "Saving…" : "Add payment"}
          </button>
        </div>
        <div className="md:col-span-4">
          <FormMessage error={state.error} success={state.success} />
        </div>
      </div>
    </form>
  );
}

export function BookingActions({
  bookingId,
  status,
  depositHint,
}: {
  bookingId: string;
  status: string;
  depositHint: string | null;
}) {
  const [confirmState, confirmAction, confirmPending] = useActionState(confirmBooking.bind(null, bookingId), initial);
  const [completeState, completeAction, completePending] = useActionState(completeBooking.bind(null, bookingId), initial);
  const [cancelState, cancelAction, cancelPending] = useActionState(cancelBooking.bind(null, bookingId), initial);

  const cancellable = status !== "CANCELLED" && status !== "COMPLETED";

  return (
    <div className="card p-5">
      <h3 className="font-display text-lg text-charcoal">Booking workflow</h3>
      {status === "PENDING" ? (
        <div className="mt-3">
          <p className="text-xs text-muted">
            {depositHint ?? "Confirm once the traveller has committed and the deposit requirement is met."}
          </p>
          <form action={confirmAction} className="mt-3">
            <button type="submit" className="btn-primary btn-sm" disabled={confirmPending}>
              {confirmPending ? "Confirming…" : "Confirm booking"}
            </button>
          </form>
          <FormMessage error={confirmState.error} success={confirmState.success} />
        </div>
      ) : null}
      {status === "CONFIRMED" ? (
        <div className="mt-3">
          <p className="text-xs text-muted">Mark the trip complete once the traveller has returned.</p>
          <form action={completeAction} className="mt-3">
            <button type="submit" className="btn-outline btn-sm" disabled={completePending}>
              {completePending ? "Updating…" : "Mark trip completed"}
            </button>
          </form>
          <FormMessage error={completeState.error} success={completeState.success} />
        </div>
      ) : null}
      {status === "COMPLETED" ? (
        <p className="mt-3 text-xs text-muted">This trip is complete. Records remain available for reference.</p>
      ) : null}
      {status === "CANCELLED" ? (
        <p className="mt-3 text-xs text-muted">This booking was cancelled.</p>
      ) : null}

      {cancellable ? (
        <details className="mt-4 border-t border-line pt-4">
          <summary className="btn-ghost btn-sm cursor-pointer list-none text-xs text-muted hover:text-red-700">
            Cancel this booking
          </summary>
          <form action={cancelAction} className="mt-3 grid gap-3">
            <div>
              <label className="label">Cancellation reason *</label>
              <input className="input" name="reason" required minLength={3} placeholder="Why is this trip being cancelled?" />
            </div>
            <button type="submit" className="btn-outline btn-sm w-fit border-red-200 text-red-700" disabled={cancelPending}>
              {cancelPending ? "Cancelling…" : "Confirm cancellation"}
            </button>
            <FormMessage error={cancelState.error} success={cancelState.success} />
          </form>
        </details>
      ) : null}
    </div>
  );
}
