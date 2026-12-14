"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { FormMessage, StatusBadge } from "@/components/ui";
import { formatDate, formatMoney } from "@/lib/format";
import {
  createBookingForItinerary,
  createShareLink,
  issueProposal,
  revokeShareLink,
} from "@/app/(app)/itineraries/[id]/actions";
import type { ActionState, ShareState } from "@/app/(app)/itineraries/[id]/actions";
import type { FeedbackDTO, ProposalDTO, ShareLinkDTO } from "./types";

const initial: ActionState = {};
const initialShare: ShareState = {};

function ShareCreator({ itineraryId, proposalId }: { itineraryId: string; proposalId: string }) {
  const [state, formAction, pending] = useActionState(
    createShareLink.bind(null, itineraryId, proposalId),
    initialShare,
  );
  const [copied, setCopied] = useState(false);

  return (
    <div className="mt-4 rounded-xl border border-line bg-ivory/70 p-4">
      <p className="text-sm font-medium text-charcoal">Create a secure client link</p>
      <p className="mt-1 text-xs text-muted">
        The raw link is shown once and stores only a hash server-side. revoke anytime.
      </p>
      <form action={formAction} className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="sm:w-48">
          <label className="label">Expires</label>
          <select className="input" name="expiryDays" defaultValue="14">
            <option value="7">In 7 days</option>
            <option value="14">In 14 days</option>
            <option value="30">In 30 days</option>
            <option value="0">No expiry</option>
          </select>
        </div>
        <button type="submit" className="btn-gold" disabled={pending}>
          {pending ? "Creating…" : "Create share link"}
        </button>
      </form>
      {state.error ? <p className="mt-2 text-xs text-red-700">{state.error}</p> : null}
      {state.url ? (
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input className="input font-mono text-xs" readOnly value={state.url} onFocus={(e) => e.currentTarget.select()} />
          <button
            type="button"
            className="btn-outline"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(state.url ?? "");
                setCopied(true);
              } catch {
                setCopied(false);
              }
            }}
          >
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      ) : null}
      <p className="mt-2 text-[11px] text-muted">{state.success}</p>
    </div>
  );
}

export function ProposalTab({
  itineraryId,
  status,
  issues,
  proposals,
  shares,
  feedback,
  bookingId,
}: {
  itineraryId: string;
  status: string;
  issues: string[];
  proposals: ProposalDTO[];
  shares: ShareLinkDTO[];
  feedback: FeedbackDTO[];
  bookingId: string | null;
}) {
  const [state, formAction, pending] = useActionState(issueProposal.bind(null, itineraryId), initial);
  const canIssue = issues.length === 0;
  const latest = proposals[0] ?? null;
  const latestShares = latest ? shares.filter((share) => share.proposalId === latest.id) : [];

  return (
    <div className="space-y-6">
      <section className="card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-xl text-charcoal">Issue proposal</h2>
            <p className="mt-1 max-w-2xl text-sm text-muted">
              Issuing freezes a pricing snapshot for this version. Later supplier changes will not silently alter
              an issued quote. Clients never see costs, margins or internal notes.
            </p>
          </div>
          <StatusBadge status={status} />
        </div>

        {issues.length > 0 ? (
          <ul className="mt-4 space-y-1 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            {issues.map((issue) => (
              <li key={issue}>• {issue}</li>
            ))}
          </ul>
        ) : null}

        <form action={formAction} className="mt-4 flex flex-wrap items-center gap-3">
          <button type="submit" className="btn-primary" disabled={pending || !canIssue}>
            {pending ? "Issuing…" : proposals.length === 0 ? "Issue proposal v1" : `Issue proposal v${proposals[0].version + 1}`}
          </button>
          <FormMessage error={state.error} success={state.success} />
        </form>

        {latest ? <ShareCreator itineraryId={itineraryId} proposalId={latest.id} /> : null}
      </section>

      <section className="card p-6">
        <h2 className="font-display text-xl text-charcoal">Versions</h2>
        {proposals.length === 0 ? (
          <p className="mt-3 text-sm text-muted">No proposals issued yet.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="table-base min-w-[560px]">
              <thead>
                <tr>
                  <th>Version</th>
                  <th>Issued</th>
                  <th className="text-right">Selling</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {proposals.map((proposal) => (
                  <tr key={proposal.id}>
                    <td className="font-medium">v{proposal.version}</td>
                    <td className="text-xs text-muted">{formatDate(proposal.issuedAt)}</td>
                    <td className="text-right text-sm">{formatMoney(proposal.totalSelling, proposal.currency)}</td>
                    <td>
                      <StatusBadge status={proposal.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl text-charcoal">Secure share links</h2>
          {bookingId ? (
            <Link href={`/bookings/${bookingId}`} className="btn-outline btn-sm">
              Open booking
            </Link>
          ) : ["ACCEPTED", "BOOKING_PENDING"].includes(status) ? (
            <form action={createBookingForItinerary.bind(null, itineraryId)}>
              <button type="submit" className="btn-gold btn-sm">
                Create booking record
              </button>
            </form>
          ) : null}
        </div>
        {shares.length === 0 ? (
          <p className="mt-3 text-sm text-muted">No share links yet. Issue a proposal, then create one above.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="table-base min-w-[640px]">
              <thead>
                <tr>
                  <th>Version</th>
                  <th>Created</th>
                  <th>Expires</th>
                  <th>Status</th>
                  <th>Last opened</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {shares.map((share) => {
                  const expired = share.expiresAt ? new Date(share.expiresAt) <= new Date() : false;
                  const shareStatus = share.revokedAt ? "REVOKED" : expired ? "EXPIRED" : "ISSUED";
                  return (
                    <tr key={share.id}>
                      <td>v{share.version}</td>
                      <td className="text-xs text-muted">{formatDate(share.createdAt)}</td>
                      <td className="text-xs text-muted">{share.expiresAt ? formatDate(share.expiresAt) : "Never"}</td>
                      <td>
                        <StatusBadge status={shareStatus} />
                      </td>
                      <td className="text-xs text-muted">
                        {share.lastAccessedAt ? formatDate(share.lastAccessedAt) : "—"}
                      </td>
                      <td className="text-right">
                        {!share.revokedAt && !expired && share.proposalId === latest?.id ? (
                          <form action={revokeShareLink.bind(null, itineraryId, share.id)}>
                            <button type="submit" className="btn-ghost btn-sm text-red-700 hover:bg-red-50">
                              Revoke
                            </button>
                          </form>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {latestShares.length === 0 && shares.length > 0 ? (
          <p className="mt-2 text-xs text-muted">Links belong to earlier versions. Create a fresh link for the latest proposal.</p>
        ) : null}
      </section>

      <section className="card p-6">
        <h2 className="font-display text-xl text-charcoal">Client activity</h2>
        {feedback.length === 0 ? (
          <p className="mt-3 text-sm text-muted">No client responses yet.</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {feedback.map((entry) => (
              <li key={entry.id} className="rounded-xl border border-line bg-ivory/60 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                  <span className="chip border-line bg-white text-charcoal">
                    {entry.type === "ACCEPT"
                      ? "Accepted"
                      : entry.type === "DECLINE"
                        ? "Declined"
                        : entry.type === "CHANGE_REQUEST"
                          ? "Change requested"
                          : "Comment"}
                  </span>
                  <span>
                    v{entry.versionInt} · {formatDate(entry.createdAt)}
                    {entry.clientName ? ` · ${entry.clientName}` : ""}
                  </span>
                </div>
                {entry.message ? <p className="mt-2 text-sm text-charcoal">{entry.message}</p> : null}
              </li>
            ))}
          </ul>
        )}
        <p className="mt-4 text-xs text-muted">
          Opening a proposal is logged but never treated as acceptance. Client actions are validated server-side
          against the token, its expiry and the proposal status.
        </p>
      </section>
    </div>
  );
}
