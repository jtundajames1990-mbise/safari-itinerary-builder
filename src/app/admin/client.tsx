"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  confirmPaymentAction,
  failOrderAction,
  restoreSubscriptionAction,
  reviewVerificationAction,
  suspendSubscriptionAction,
  toggleEnquiryAction,
  type AdminResult,
} from "./actions";

function Feedback({ result }: { result: AdminResult | null }) {
  if (!result) return null;
  return (
    <p
      className={
        result.ok
          ? "rounded-lg border border-forest/25 bg-forest-mist px-3 py-2 text-xs font-medium text-forest-deep"
          : "rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800"
      }
      role={result.ok ? "status" : "alert"}
    >
      {result.ok ? result.message ?? "Done." : result.error ?? "Something went wrong."}
    </p>
  );
}

export function ConfirmPaymentForm({ orderId, defaultReference }: { orderId: string; defaultReference: string | null }) {
  const router = useRouter();
  const [reference, setReference] = useState(defaultReference ?? "");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<AdminResult | null>(null);

  async function submit() {
    setBusy(true);
    setResult(null);
    const res = await confirmPaymentAction(orderId, reference);
    setBusy(false);
    setResult(res);
    if (res.ok) router.refresh();
  }

  return (
    <div className="space-y-2">
      <label htmlFor={`ref-${orderId}`} className="label">
        Payment reference (optional)
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          id={`ref-${orderId}`}
          className="input sm:max-w-xs"
          value={reference}
          onChange={(event) => setReference(event.target.value)}
          placeholder="Bank transaction reference"
          maxLength={140}
        />
        <button type="button" className="btn-primary btn-sm flex-none" onClick={submit} disabled={busy}>
          {busy ? "Confirming…" : "Confirm payment received"}
        </button>
      </div>
      <Feedback result={result} />
    </div>
  );
}

export function FailOrderForm({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<AdminResult | null>(null);

  async function submit() {
    setBusy(true);
    setResult(null);
    const res = await failOrderAction(orderId, reason);
    setBusy(false);
    setResult(res);
    if (res.ok) {
      setReason("");
      router.refresh();
    }
  }

  return (
    <div className="space-y-2">
      <label htmlFor={`fail-${orderId}`} className="label">
        Reason (shared with the partner)
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          id={`fail-${orderId}`}
          className="input sm:max-w-md"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          placeholder="e.g. Transfer not received after 14 days"
          maxLength={300}
        />
        <button type="button" className="btn-outline btn-sm flex-none text-red-700" onClick={submit} disabled={busy}>
          {busy ? "Saving…" : "Mark as failed"}
        </button>
      </div>
      <Feedback result={result} />
    </div>
  );
}

export function SubscriptionActions({
  operatorId,
  suspended,
  operatorName,
}: {
  operatorId: string;
  suspended: boolean;
  operatorName: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<AdminResult | null>(null);

  async function restore() {
    setBusy(true);
    setResult(null);
    const res = await restoreSubscriptionAction(operatorId);
    setBusy(false);
    setResult(res);
    if (res.ok) router.refresh();
  }

  async function suspend() {
    setBusy(true);
    setResult(null);
    const res = await suspendSubscriptionAction(operatorId, reason);
    setBusy(false);
    setResult(res);
    if (res.ok) {
      setReason("");
      setOpen(false);
      router.refresh();
    }
  }

  if (suspended) {
    return (
      <div className="space-y-2">
        <button type="button" className="btn-outline btn-sm" onClick={restore} disabled={busy}>
          {busy ? "Restoring…" : "Restore subscription"}
        </button>
        <Feedback result={result} />
      </div>
    );
  }

  if (!open) {
    return (
      <button type="button" className="btn-outline btn-sm text-red-700" onClick={() => setOpen(true)}>
        Suspend…
      </button>
    );
  }

  return (
    <div className="space-y-2">
      <label htmlFor={`suspend-${operatorId}`} className="label">
        Reason for suspending {operatorName}
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          id={`suspend-${operatorId}`}
          className="input sm:max-w-xs"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          maxLength={300}
        />
        <button type="button" className="btn bg-red-600 text-white hover:bg-red-700 btn-sm flex-none" onClick={suspend} disabled={busy}>
          {busy ? "Suspending…" : "Confirm suspension"}
        </button>
        <button type="button" className="btn-ghost btn-sm flex-none" onClick={() => setOpen(false)} disabled={busy}>
          Cancel
        </button>
      </div>
      <Feedback result={result} />
    </div>
  );
}

export function VerificationReviewForm({ profileId }: { profileId: string }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<"APPROVE" | "REJECT" | null>(null);
  const [result, setResult] = useState<AdminResult | null>(null);

  async function submit(decision: "APPROVE" | "REJECT") {
    setBusy(decision);
    setResult(null);
    const res = await reviewVerificationAction(profileId, decision, note);
    setBusy(null);
    setResult(res);
    if (res.ok) {
      setNote("");
      router.refresh();
    }
  }

  return (
    <div className="space-y-2">
      <label htmlFor={`note-${profileId}`} className="label">
        Reviewer note {`(optional for approval — required to reject)`}
      </label>
      <textarea
        id={`note-${profileId}`}
        className="input min-h-[72px]"
        value={note}
        onChange={(event) => setNote(event.target.value)}
        maxLength={500}
        placeholder="Tell the partner what you checked, or what needs to be fixed."
      />
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-primary btn-sm" onClick={() => submit("APPROVE")} disabled={busy !== null}>
          {busy === "APPROVE" ? "Approving…" : "Approve verification"}
        </button>
        <button
          type="button"
          className="btn-outline btn-sm text-red-700"
          onClick={() => submit("REJECT")}
          disabled={busy !== null}
        >
          {busy === "REJECT" ? "Rejecting…" : "Reject with note"}
        </button>
      </div>
      <Feedback result={result} />
    </div>
  );
}

export function EnquiryToggleButton({ enquiryId, handled }: { enquiryId: string; handled: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggle() {
    setBusy(true);
    setError(null);
    const res = await toggleEnquiryAction(enquiryId);
    setBusy(false);
    if (!res.ok) {
      setError(res.error ?? "Couldn’t update this enquiry.");
      return;
    }
    router.refresh();
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button type="button" className="btn-outline btn-sm" onClick={toggle} disabled={busy}>
        {busy ? "Saving…" : handled ? "Reopen enquiry" : "Mark as handled"}
      </button>
      {error ? (
        <p className="text-xs font-medium text-red-700" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
