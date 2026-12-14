import { headers } from "next/headers";
import { db } from "@/lib/db";
import { ProposalView } from "@/components/proposal-view";
import { PublicActions } from "./public-actions";
import { hashToken, shareTokenUsable } from "@/lib/tokens";
import { proposalActionsAllowed } from "@/lib/workflow";
import { parseSnapshot } from "@/lib/proposal";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

function Unavailable({ detail }: { detail?: string }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-ivory px-6 py-16">
      <div className="w-full max-w-lg rounded-2xl border border-line bg-white p-10 text-center shadow-card">
        <svg width="40" height="40" viewBox="0 0 34 34" fill="none" className="mx-auto" aria-hidden="true">
          <circle cx="17" cy="17" r="15.5" stroke="#B08D57" strokeWidth="1" />
          <circle cx="17" cy="17" r="5" fill="#B08D57" />
        </svg>
        <h1 className="mt-5 font-display text-2xl text-charcoal">This proposal link is unavailable</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          {detail ??
            "The link may have expired, been revoked by the operator, or never existed. Ask your tour operator for a fresh, secure link."}
        </p>
        <p className="mt-6 text-[11px] uppercase tracking-luxe text-muted">Safari Atelier · Secure proposals</p>
      </div>
    </main>
  );
}

export default async function PublicProposalPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ response?: string }>;
}) {
  const { token } = await params;
  const { response } = await searchParams;

  const requestHeaders = await headers();
  const ip = clientIp(requestHeaders);
  const pageLimit = rateLimit(`proposal-page:${ip}`, 120, 60_000);
  if (!pageLimit.allowed) {
    return <Unavailable detail="Too many requests from this connection. Please wait a minute and refresh." />;
  }

  const tokenRecord = await db.proposalShareToken.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { proposal: true },
  });

  if (!tokenRecord) return <Unavailable />;
  if (!shareTokenUsable({ revokedAt: tokenRecord.revokedAt, expiresAt: tokenRecord.expiresAt })) {
    return <Unavailable detail="This secure link has expired or was revoked by the operator." />;
  }

  await db.proposalShareToken.update({
    where: { id: tokenRecord.id },
    data: { lastAccessedAt: new Date() },
  });

  const proposal = tokenRecord.proposal;
  const snapshot = parseSnapshot(proposal.snapshotJson);
  const open = proposalActionsAllowed(proposal.status);

  let banner: React.ReactNode = null;
  if (response === "accepted") {
    banner = (
      <div className="mb-6 rounded-xl border border-forest/25 bg-forest-mist px-5 py-4 text-sm text-forest">
        <strong className="font-semibold">Acceptance recorded.</strong> Thank you — your operator will confirm the
        deposit and booking details with you.
      </div>
    );
  } else if (response === "declined") {
    banner = (
      <div className="mb-6 rounded-xl border border-line bg-white px-5 py-4 text-sm text-muted">
        Your decline has been recorded and shared with the operator.
      </div>
    );
  } else if (response === "changes") {
    banner = (
      <div className="mb-6 rounded-xl border border-gold/40 bg-gold-pale px-5 py-4 text-sm text-[#6B5328]">
        Your change request has been sent. The operator will issue a revised proposal.
      </div>
    );
  } else if (proposal.status === "ACCEPTED") {
    banner = (
      <div className="mb-6 rounded-xl border border-forest/25 bg-forest-mist px-5 py-4 text-sm text-forest">
        This proposal was accepted{proposal.responseAt ? ` on ${formatDate(proposal.responseAt)}` : ""}. Your operator
        will confirm the booking.
      </div>
    );
  } else if (proposal.status === "DECLINED") {
    banner = (
      <div className="mb-6 rounded-xl border border-line bg-white px-5 py-4 text-sm text-muted">
        This proposal was declined.
      </div>
    );
  } else if (proposal.status === "CHANGES_REQUESTED") {
    banner = (
      <div className="mb-6 rounded-xl border border-gold/40 bg-gold-pale px-5 py-4 text-sm text-[#6B5328]">
        A change request was submitted for this version. A revised proposal will follow.
      </div>
    );
  } else if (proposal.status === "SUPERSEDED") {
    banner = (
      <div className="mb-6 rounded-xl border border-line bg-white px-5 py-4 text-sm text-muted">
        A newer version of this proposal has been issued. Please refer to the latest secure link from your operator.
      </div>
    );
  }

  return (
    <ProposalView
      snapshot={snapshot}
      banner={banner}
      actions={open ? <PublicActions token={token} /> : undefined}
    />
  );
}
