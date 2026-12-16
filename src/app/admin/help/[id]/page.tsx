import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { HELP_ACCESS_LABELS, HELP_STATUS_LABELS } from "@/lib/help/catalog";
import { getAdminGuide } from "@/lib/help/service";
import { getPlans } from "@/lib/subscription/plans";
import { GuideEditor, GuideStatusControls, type GuideEditorData } from "../help-admin-client";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const guide = await getAdminGuide(id).catch(() => null);
  return {
    title: guide ? `Edit “${guide.title}” · Admin · Things To Do and Safaris` : "Help guide · Admin",
  };
}

const STATUS_TONES: Record<string, string> = {
  PUBLISHED: "border-forest/20 bg-forest-mist text-forest",
  DRAFT: "border-amber-200 bg-amber-50 text-amber-900",
  ARCHIVED: "border-line bg-ivory text-muted",
};

export default async function AdminHelpEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [guide, plans] = await Promise.all([getAdminGuide(id), getPlans()]);
  if (!guide) notFound();

  const planList = guide.planIds
    .map((planId) => plans.find((plan) => plan.id === planId)?.name ?? planId)
    .sort();

  const editorGuide: GuideEditorData = {
    id: guide.id,
    slug: guide.slug,
    title: guide.title,
    category: guide.category,
    summary: guide.summary,
    language: guide.language,
    access: guide.access,
    planIds: guide.planIds,
    featured: guide.featured,
    sortOrder: guide.sortOrder,
    videoUrl: guide.videoUrl ?? "",
    videoTitle: guide.videoTitle ?? "",
    pdfMode: guide.pdfMode,
    status: guide.status,
    version: guide.version,
    body: guide.body,
    pdfAsset: guide.pdfAsset ? { fileName: guide.pdfAsset.fileName, sizeBytes: guide.pdfAsset.sizeBytes } : null,
    thumbnailAsset: guide.thumbnailAsset
      ? { fileName: guide.thumbnailAsset.fileName, sizeBytes: guide.thumbnailAsset.sizeBytes }
      : null,
  };

  return (
    <div>
      <p className="mb-3">
        <Link href="/admin/help" className="text-xs font-medium text-muted transition-colors hover:text-forest">
          ← Help &amp; Training Center admin
        </Link>
      </p>
      <PageHeader
        eyebrow="Platform admin"
        title={guide.title}
        description={`/help/${guide.slug} · ${guide.access === "PLANS" ? `Included in: ${planList.length ? planList.join(", ") : "no plans yet"}` : HELP_ACCESS_LABELS.FREE}`}
        actions={
          <span className={`chip ${STATUS_TONES[guide.status] ?? "border-line bg-white text-muted"}`}>
            {HELP_STATUS_LABELS[guide.status] ?? guide.status} · v{guide.version}
          </span>
        }
      />

      <div className="card mb-6 p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <dl className="grid flex-1 grid-cols-2 gap-x-6 gap-y-3 text-xs sm:grid-cols-4">
            <div>
              <dt className="font-semibold uppercase tracking-wider text-muted">Views</dt>
              <dd className="mt-0.5 font-display text-xl text-charcoal">{guide.views}</dd>
            </div>
            <div>
              <dt className="font-semibold uppercase tracking-wider text-muted">PDF downloads</dt>
              <dd className="mt-0.5 font-display text-xl text-charcoal">{guide.downloads}</dd>
            </div>
            <div>
              <dt className="font-semibold uppercase tracking-wider text-muted">Reading time</dt>
              <dd className="mt-0.5 font-display text-xl text-charcoal">{guide.readingMinutesEstimate} min</dd>
            </div>
            <div>
              <dt className="font-semibold uppercase tracking-wider text-muted">Last updated</dt>
              <dd className="mt-1 text-charcoal">{formatDate(guide.updatedAt)}</dd>
            </div>
          </dl>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line/70 pt-4">
          <p className="text-[11px] leading-relaxed text-muted">
            {guide.publishedAt ? `Published ${formatDate(guide.publishedAt)}. ` : "Never published. "}
            {guide.status === "PUBLISHED"
              ? "Saving content changes on a published guide bumps its version."
              : "This guide is not visible to partners yet."}
            {guide.bodyInvalid ? " The stored structured content could not be parsed — review the written content below." : ""}
          </p>
          <GuideStatusControls id={guide.id} slug={guide.slug} status={guide.status} title={guide.title} />
        </div>
      </div>

      {guide.bodyInvalid ? (
        <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-900">
          The stored structured content could not be read. The editor below shows an empty structure. If you save now, the
          existing content will be replaced by what is in the editor.
        </div>
      ) : null}

      <GuideEditor
        mode="edit"
        plans={plans.map((plan) => ({ id: plan.id, name: plan.name }))}
        guide={editorGuide}
      />
    </div>
  );
}
