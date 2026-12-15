"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { cancelSubscriptionAction, resumeSubscriptionAction } from "./actions";

export function CancelPlanButton({
  free,
  periodEndText,
}: {
  free: boolean;
  periodEndText: string | null;
}) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCancel() {
    setBusy(true);
    setError(null);
    const res = await cancelSubscriptionAction();
    setBusy(false);
    if (!res.ok) {
      setError(res.error ?? "We couldn’t update your subscription. Please try again.");
      return;
    }
    setConfirming(false);
    router.refresh();
  }

  if (!confirming) {
    return (
      <button type="button" className="btn-ghost btn-sm text-ivory/80 hover:bg-ivory/10 hover:text-ivory" onClick={() => setConfirming(true)}>
        {free ? "Cancel free plan" : "Cancel plan"}
      </button>
    );
  }

  return (
    <div className="mt-3 rounded-xl border border-ivory/20 bg-forest-deep/60 p-4 text-[13px] leading-relaxed text-ivory/85">
      <p className="font-medium text-ivory">
        {free ? "Cancel your free Starter plan?" : `End your plan on ${periodEndText ?? "the period end date"}?`}
      </p>
      <p className="mt-1 text-xs text-ivory/70">
        {free
          ? "Your workspace will move to the no-plan state: existing data stays, but plan allowances and tools no longer apply."
          : `You’ll keep full access until ${periodEndText ?? "the end of the current period"}. After that your workspace is limited to Starter allowances — your data is never deleted. Subscriptions don’t renew automatically.`}
      </p>
      {error ? (
        <p className="mt-2 text-xs font-medium text-[#F3C9C9]" role="alert">
          {error}
        </p>
      ) : null}
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          className="rounded-lg bg-gold-soft px-3 py-1.5 text-xs font-semibold text-forest-deep transition-colors hover:bg-gold-pale disabled:opacity-60"
          onClick={handleCancel}
          disabled={busy}
        >
          {busy ? "Updating…" : free ? "Yes, cancel free plan" : "Yes, end my plan"}
        </button>
        <button
          type="button"
          className="rounded-lg px-3 py-1.5 text-xs font-medium text-ivory/80 transition-colors hover:bg-ivory/10 hover:text-ivory disabled:opacity-60"
          onClick={() => setConfirming(false)}
          disabled={busy}
        >
          Keep my plan
        </button>
      </div>
    </div>
  );
}

export function ResumePlanButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleResume() {
    setBusy(true);
    setError(null);
    const res = await resumeSubscriptionAction();
    setBusy(false);
    if (!res.ok) {
      setError(res.error ?? "We couldn’t resume your plan. Please try again.");
      return;
    }
    router.refresh();
  }

  return (
    <div>
      <button type="button" className="btn-gold-ink btn-sm" onClick={handleResume} disabled={busy}>
        {busy ? "Resuming…" : "Keep my plan"}
      </button>
      {error ? (
        <p className="mt-2 text-xs font-medium text-red-700" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
