import type { Metadata } from "next";
import clsx from "clsx";
import { PageHeader } from "@/components/ui";
import { db } from "@/lib/db";
import { categoryLabel, VERIFICATION_DOCUMENTS, VERIFICATION_STATUS_LABELS } from "@/lib/subscription/catalog";
import { formatDayTime } from "@/lib/subscription/dates";
import { FileIcon, ShieldIcon } from "@/components/public/icons";
import { VerificationReviewForm } from "../client";

export const metadata: Metadata = {
  title: "Verifications · Admin · Things To Do and Safaris",
};

export const dynamic = "force-dynamic";

function statusChip(status: string): string {
  switch (status) {
    case "VERIFIED":
      return "border-forest/25 bg-forest-mist text-forest-deep";
    case "PENDING":
      return "border-[#C79A45]/45 bg-gold-pale text-[#5E4722]";
    case "REJECTED":
      return "border-red-200 bg-red-50 text-red-700";
    default:
      return "border-line bg-ivory text-muted";
  }
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 102.4) / 10} KB`;
  return `${Math.round(bytes / 1024 / 102.4) / 10} MB`;
}

export default async function AdminVerificationsPage() {
  const profiles = await db.partnerProfile.findMany({
    where: { verificationStatus: { not: "NOT_SUBMITTED" } },
    orderBy: [{ verificationSubmittedAt: "desc" }, { updatedAt: "desc" }],
    take: 100,
    include: {
      operator: { select: { id: true, name: true, email: true } },
      documents: {
        include: { upload: { select: { id: true, fileName: true, mimeType: true, sizeBytes: true } } },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  const pending = profiles.filter((profile) => profile.verificationStatus === "PENDING");
  const reviewed = profiles.filter((profile) => profile.verificationStatus !== "PENDING");

  return (
    <div>
      <PageHeader
        eyebrow="Platform admin"
        title="Business verifications"
        description="Review the documents partners submit with their business profile. Approving marks the profile verified; rejecting sends your note back so they can fix the documents and resubmit."
      />

      {pending.length === 0 ? (
        <div className="card mb-8 flex items-center gap-3 p-5 text-sm text-muted">
          <ShieldIcon className="h-4 w-4 flex-none text-forest" />
          No verification submissions are waiting for review.
        </div>
      ) : (
        <section aria-labelledby="pending-heading" className="mb-10">
          <h2 id="pending-heading" className="font-display text-2xl text-charcoal">
            Awaiting review ({pending.length})
          </h2>
          <div className="mt-4 space-y-5">
            {pending.map((profile) => {
              const defs = profile.category && profile.category in VERIFICATION_DOCUMENTS
                ? VERIFICATION_DOCUMENTS[profile.category as keyof typeof VERIFICATION_DOCUMENTS]
                : [];
              const labelFor = (type: string) => defs.find((def) => def.type === type)?.label ?? type;
              return (
                <article key={profile.id} className="card p-5 md:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-display text-lg text-charcoal">{profile.operator.name}</h3>
                      <p className="mt-0.5 text-xs text-muted">
                        {profile.operator.email} · {categoryLabel(profile.category)} ·{" "}
                        {profile.verificationSubmittedAt ? `submitted ${formatDayTime(profile.verificationSubmittedAt)}` : "submitted recently"}
                      </p>
                      {profile.headline ? <p className="mt-1.5 text-sm text-charcoal">{profile.headline}</p> : null}
                      {profile.city || profile.region ? (
                        <p className="mt-0.5 text-xs text-muted">
                          {[profile.city, profile.region].filter(Boolean).join(", ")}
                          {profile.languages ? ` · ${profile.languages}` : ""}
                        </p>
                      ) : null}
                    </div>
                    <span className={clsx("chip", statusChip(profile.verificationStatus))}>
                      {VERIFICATION_STATUS_LABELS[profile.verificationStatus] ?? profile.verificationStatus}
                    </span>
                  </div>

                  <div className="mt-4 border-t border-line pt-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.1em] text-muted">Submitted documents</p>
                    {profile.documents.length === 0 ? (
                      <p className="mt-2 text-sm text-muted">No documents were submitted with this profile.</p>
                    ) : (
                      <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                        {profile.documents.map((doc) => (
                          <li key={doc.id}>
                            <a
                              href={`/api/uploads/${doc.upload.id}`}
                              target="_blank"
                              rel="noreferrer"
                              className="flex items-center gap-3 rounded-xl border border-line bg-ivory/40 px-3 py-2.5 transition-colors hover:border-forest/30 hover:bg-forest-mist/40"
                            >
                              <FileIcon className="h-4 w-4 flex-none text-forest" />
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-medium text-charcoal">
                                  {labelFor(doc.type)}
                                </span>
                                <span className="block truncate text-[11px] text-muted">
                                  {doc.upload.fileName} · {formatBytes(doc.upload.sizeBytes)} · opens in a new tab
                                </span>
                              </span>
                              <span className="text-[11px] font-medium text-forest">View</span>
                            </a>
                          </li>
                        ))}
                      </ul>
                    )}
                    <p className="mt-2 text-[11px] text-muted">
                      Required for {categoryLabel(profile.category).toLowerCase()}s:{" "}
                      {defs
                        .filter((def) => def.required)
                        .map((def) => def.label)
                        .join(" · ") || "—"}
                      .
                    </p>
                  </div>

                  <div className="mt-4 rounded-xl border border-line bg-ivory/50 p-4">
                    <VerificationReviewForm profileId={profile.id} />
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      <section aria-labelledby="reviewed-heading">
        <h2 id="reviewed-heading" className="font-display text-2xl text-charcoal">
          Reviewed submissions
        </h2>
        {reviewed.length === 0 ? (
          <div className="card mt-4 p-6 text-center text-sm text-muted">No reviewed submissions yet.</div>
        ) : (
          <div className="mt-4 space-y-3">
            {reviewed.map((profile) => (
              <article key={profile.id} className="card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-display text-lg text-charcoal">{profile.operator.name}</h3>
                    <p className="mt-0.5 text-xs text-muted">
                      {profile.operator.email} · {categoryLabel(profile.category)} ·{" "}
                      {profile.verifiedAt
                        ? `verified ${formatDayTime(profile.verifiedAt)}`
                        : profile.verificationSubmittedAt
                          ? `submitted ${formatDayTime(profile.verificationSubmittedAt)}`
                          : "—"}
                      {` · ${profile.documents.length} document${profile.documents.length === 1 ? "" : "s"}`}
                    </p>
                    {profile.verificationNote ? (
                      <p className="mt-1.5 rounded-lg bg-ivory px-3 py-1.5 text-xs text-charcoal/80">
                        Reviewer note: {profile.verificationNote}
                      </p>
                    ) : null}
                  </div>
                  <span className={clsx("chip", statusChip(profile.verificationStatus))}>
                    {VERIFICATION_STATUS_LABELS[profile.verificationStatus] ?? profile.verificationStatus}
                  </span>
                </div>
                {profile.documents.length > 0 ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {profile.documents.map((doc) => (
                      <a
                        key={doc.id}
                        href={`/api/uploads/${doc.upload.id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="chip border-line bg-white text-xs text-charcoal hover:border-forest/30"
                      >
                        {doc.upload.fileName}
                      </a>
                    ))}
                  </div>
                ) : null}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
