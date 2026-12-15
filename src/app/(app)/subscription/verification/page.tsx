import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/ui";
import {
  categoryLabel,
  isProviderCategory,
  VERIFICATION_DOCUMENTS,
  VERIFICATION_STATUS_LABELS,
} from "@/lib/subscription/catalog";
import { formatDay } from "@/lib/subscription/dates";
import type { UploadValue } from "@/components/partner/dropzone";
import { VerificationClient } from "./client";

export const metadata: Metadata = {
  title: "Verification · Things To Do and Safaris",
};

export const dynamic = "force-dynamic";

export default async function SubscriptionVerificationPage() {
  const user = await requireUser();
  const profile = await db.partnerProfile.findUnique({
    where: { operatorId: user.operatorId },
    include: {
      documents: {
        include: { upload: { select: { id: true, fileName: true, sizeBytes: true } } },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!profile || !profile.category || !isProviderCategory(profile.category)) {
    return (
      <div>
        <PageHeader
          eyebrow="Verification"
          title="Business verification"
          description="Verification documents depend on your provider category."
        />
        <div className="card p-6 md:p-8">
          <h2 className="font-display text-2xl text-charcoal">Choose your category first</h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
            We tailor the documents we ask for to the type of tourism business you run. Pick your category — and complete
            your business profile — then come back here to upload your documents.
          </p>
          <Link href="/onboarding" className="btn-primary mt-5">
            Continue onboarding
          </Link>
        </div>
      </div>
    );
  }

  const docs: Record<string, UploadValue> = {};
  for (const doc of profile.documents) {
    docs[doc.type] = { id: doc.upload.id, fileName: doc.upload.fileName, sizeBytes: doc.upload.sizeBytes };
  }
  const definitions = VERIFICATION_DOCUMENTS[profile.category];
  const status = profile.verificationStatus;

  return (
    <div>
      <div className="mb-6">
        <Link href="/subscription" className="link-quiet text-xs font-medium">
          ← Back to subscription
        </Link>
      </div>
      <PageHeader
        eyebrow="Verification"
        title={`Verify your ${categoryLabel(profile.category).toLowerCase()} business`}
        description="Upload the documents below for our team to review. They are stored privately, never shown on your public profile."
        actions={
          <Link href="/policies/verification" className="btn-ghost">
            Read verification policy
          </Link>
        }
      />

      {status === "REJECTED" && profile.verificationNote ? (
        <div className="mb-5 rounded-2xl border border-red-200 bg-red-50/80 px-5 py-4 text-[13px] leading-relaxed text-red-900" role="alert">
          <p className="font-semibold">Reviewer feedback</p>
          <p className="mt-1">{profile.verificationNote}</p>
        </div>
      ) : null}

      {profile.verificationSubmittedAt ? (
        <p className="mb-5 text-xs text-muted">
          Last submitted {formatDay(profile.verificationSubmittedAt)} · Status:{" "}
          <span className="font-medium text-charcoal">{VERIFICATION_STATUS_LABELS[status] ?? status}</span>
        </p>
      ) : null}

      <VerificationClient category={profile.category} initialDocuments={docs} initialStatus={status} />

      <p className="mt-5 text-xs leading-relaxed text-muted">
        Required for {categoryLabel(profile.category).toLowerCase()}s:{" "}
        {definitions
          .filter((d) => d.required)
          .map((d) => d.label)
          .join(" · ")}
        .
      </p>
    </div>
  );
}
