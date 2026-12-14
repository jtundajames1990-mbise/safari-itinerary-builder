"use client";

import { useActionState, useState } from "react";
import { acceptProposal, declineProposal, requestChanges } from "./actions";
import type { PublicActionState } from "./actions";

const initial: PublicActionState = {};

export function PublicActions({ token }: { token: string }) {
  const [mode, setMode] = useState<"none" | "changes" | "decline">("none");
  const [acceptState, acceptAction, acceptPending] = useActionState(
    acceptProposal.bind(null, token),
    initial,
  );
  const [changeState, changeAction, changePending] = useActionState(
    requestChanges.bind(null, token),
    initial,
  );
  const [declineState, declineAction, declinePending] = useActionState(
    declineProposal.bind(null, token),
    initial,
  );

  return (
    <div className="rounded-2xl border border-gold/40 bg-gold-pale/50 p-5 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl text-charcoal">Your decision</h2>
          <p className="mt-1 text-sm text-[#6B5328]">
            Accepting records your approval of version — it does not charge a card. Your operator will confirm the
            deposit and booking separately.
          </p>
        </div>
        <div className="flex gap-2">
          <a href={`/api/pdf/public/${token}/itinerary`} className="btn-outline btn-sm" target="_blank">
            Download PDF
          </a>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <form action={acceptAction} className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label className="label">Your name (optional)</label>
            <input className="input" name="clientName" placeholder="Lead traveller or agent" />
          </div>
          <label className="flex items-center gap-2 pb-2 text-xs text-charcoal">
            <input type="checkbox" required className="h-4 w-4 rounded border-line text-forest focus:ring-forest" />
            I accept this proposal
          </label>
          <button type="submit" className="btn-primary" disabled={acceptPending}>
            {acceptPending ? "Submitting…" : "Accept proposal"}
          </button>
        </form>
      </div>
      {acceptState.error ? <p className="mt-2 text-xs text-red-700">{acceptState.error}</p> : null}

      <div className="mt-4 flex flex-wrap gap-2 text-sm">
        <button
          type="button"
          className="btn-outline btn-sm"
          onClick={() => setMode(mode === "changes" ? "none" : "changes")}
        >
          Request changes
        </button>
        <button
          type="button"
          className="btn-ghost btn-sm"
          onClick={() => setMode(mode === "decline" ? "none" : "decline")}
        >
          Decline
        </button>
      </div>

      {mode === "changes" ? (
        <form action={changeAction} className="mt-3 space-y-2 rounded-xl border border-line bg-white p-4">
          <label className="label">What would you like to change?</label>
          <textarea
            className="input"
            name="message"
            rows={3}
            required
            placeholder="e.g. Add a second night in the Serengeti and upgrade the Zanzibar stay."
          />
          <input className="input" name="clientName" placeholder="Your name (optional)" />
          <div className="flex items-center gap-3">
            <button type="submit" className="btn-primary btn-sm" disabled={changePending}>
              {changePending ? "Sending…" : "Send change request"}
            </button>
            {changeState.error ? <span className="text-xs text-red-700">{changeState.error}</span> : null}
          </div>
        </form>
      ) : null}

      {mode === "decline" ? (
        <form action={declineAction} className="mt-3 space-y-2 rounded-xl border border-line bg-white p-4">
          <label className="label">Reason (optional)</label>
          <textarea className="input" name="message" rows={2} placeholder="Let the operator know why." />
          <div className="flex items-center gap-3">
            <button type="submit" className="btn-danger btn-sm" disabled={declinePending}>
              {declinePending ? "Submitting…" : "Decline proposal"}
            </button>
            {declineState.error ? <span className="text-xs text-red-700">{declineState.error}</span> : null}
          </div>
        </form>
      ) : null}
    </div>
  );
}
