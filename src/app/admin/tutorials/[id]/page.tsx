import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { formatDate } from "@/lib/format";
import {
  TUTORIAL_STATUS_LABELS,
  formatDuration,
  pairedLinesText,
  tutorialCategoryLabel,
  tutorialLevelLabel,
} from "@/lib/tutorial/catalog";
import { getAdminTutorial } from "@/lib/tutorial/service";
import { getPlans } from "@/lib/subscription/plans";
import { guideWordCount } from "@/lib/tutorial/catalog";
import { quickTutorialAction } from "../actions";
import { AdminNotice, TutorialEditor, type TutorialDraftValues } from "../tutorial-admin-client";
import { parseTutorialGuide } from "@/lib/tutorial/catalog";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const tutorial = await getAdminTutorial(id).catch(() => null);
  return {
    title: tutorial ? `Edit “${tutorial.title}” · Tutorials · Admin` : "Tutorial · Admin",
  };
}

const STATUS_TONES: Record<string, string> = {
  PUBLISHED: "border-forest/20 bg-forest-mist text-forest",
  DRAFT: "border-amber-200 bg-amber-50 text-amber-900",
  ARCHIVED: "border-line bg-ivory text-muted",
};

function StatusButton({ id, op, label, tone }: { id: string; op: string; label: string; tone?: string }) {
  return (
    <form action={quickTutorialAction} className="contents">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="op" value={op} />
      <button type="submit" className={tone ?? "btn-outline btn-sm"}>
        {label}
      </button>
    </form>
  );
}

export default async function AdminTutorialEditPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string; saved?: string }>;
}) {
  const { id } = await params;
  const flags = await searchParams;
  const [tutorial, plans] = await Promise.all([getAdminTutorial(id), getPlans()]);
  if (!tutorial) notFound();

  const guide = parseTutorialGuide(tutorial.guide ? JSON.stringify(tutorial.guide) : "");
  const initial: TutorialDraftValues = {
    id: tutorial.id,
    title: tutorial.title,
    slug: tutorial.slug,
    category: tutorial.category,
    level: tutorial.level,
    summary: tutorial.summary,
    language: tutorial.language,
    durationMinutes: String(tutorial.durationMinutes),
    youtubeUrl: tutorial.youtubeUrl ?? "",
    comingSoon: tutorial.comingSoon,
    access: tutorial.access,
    planIds: tutorial.planIds,
    featured: tutorial.featured,
    sequence: String(tutorial.sequence),
    status: tutorial.status,
    views: tutorial.views,
    updatedAt: tutorial.updatedAt,
    objectivesText: guide.objectives.join("\n"),
    stepsText: pairedLinesText(guide.steps),
    checklistText: guide.checklist.join("\n"),
    tipsText: guide.tips.join("\n"),
    mistakesText: pairedLinesText(guide.mistakes),
    appPath: guide.appPath ?? "",
    appLabel: guide.appLabel ?? "",
    relatedSlugsText: guide.relatedSlugs.join(", "),
  };
  const wordCount = guideWordCount(guide);
  const notice = flags.created
    ? "Draft lesson created. Add the YouTube link when the recording exists, then publish."
    : flags.saved
      ? "Lesson saved."
      : "";

  return (
    <div>
      <p className="mb-3">
        <Link href="/admin/tutorials" className="text-xs font-medium text-muted transition-colors hover:text-forest">
          ← Tutorial management
        </Link>
      </p>
      <PageHeader
        eyebrow="Platform admin"
        title={tutorial.title}
        description={`/tutorials/${tutorial.slug} · ${tutorial.access === "PLANS" ? `Included in: ${tutorial.planIds.length ? tutorial.planIds.join(", ") : "no plans yet"}` : "Free tutorial"}`}
        actions={
          <span className={`chip ${STATUS_TONES[tutorial.status] ?? "border-line bg-white text-muted"}`}>
            {TUTORIAL_STATUS_LABELS[tutorial.status] ?? tutorial.status}
          </span>
        }
      />

      {notice ? <AdminNotice message={notice} /> : null}

      <div className="card mb-6 p-5">
        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-xs sm:grid-cols-3 lg:grid-cols-6">
          <div>
            <dt className="font-semibold uppercase tracking-wider text-muted">Views</dt>
            <dd className="mt-0.5 font-display text-xl text-charcoal">{tutorial.views}</dd>
          </div>
          <div>
            <dt className="font-semibold uppercase tracking-wider text-muted">Sequence</dt>
            <dd className="mt-0.5 font-display text-xl text-charcoal">#{tutorial.sequence}</dd>
          </div>
          <div>
            <dt className="font-semibold uppercase tracking-wider text-muted">Duration</dt>
            <dd className="mt-0.5 font-display text-xl text-charcoal">{formatDuration(tutorial.durationMinutes)}</dd>
          </div>
          <div>
            <dt className="font-semibold uppercase tracking-wider text-muted">Guide words</dt>
            <dd className="mt-0.5 font-display text-xl text-charcoal">{wordCount}</dd>
          </div>
          <div>
            <dt className="font-semibold uppercase tracking-wider text-muted">Video</dt>
            <dd className="mt-1 text-charcoal">
              {tutorial.youtubeId ? (
                <span className="font-mono text-xs">{tutorial.youtubeId}</span>
              ) : tutorial.comingSoon ? (
                "Coming soon"
              ) : (
                "Not linked"
              )}
            </dd>
          </div>
          <div>
            <dt className="font-semibold uppercase tracking-wider text-muted">Last updated</dt>
            <dd className="mt-1 text-charcoal">{formatDate(tutorial.updatedAt)}</dd>
          </div>
        </dl>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line/70 pt-4">
          <p className="max-w-2xl text-[11px] leading-relaxed text-muted">
            {tutorial.publishedAt ? `Published ${formatDate(tutorial.publishedAt)}. ` : "Never published. "}
            {tutorialLevelLabel(tutorial.level)} · {tutorialCategoryLabel(tutorial.category)} · {tutorial.language}. Deleting a
            lesson removes its learner progress rows; PDFs already downloaded by partners remain on their devices.
          </p>
          <div className="flex flex-wrap items-center gap-1.5">
            {tutorial.status === "PUBLISHED" ? (
              <StatusButton id={tutorial.id} op="draft" label="Unpublish" />
            ) : (
              <StatusButton id={tutorial.id} op="publish" label="Publish" tone="btn-primary btn-sm" />
            )}
            <StatusButton id={tutorial.id} op="featured" label={tutorial.featured ? "Unfeature" : "Feature"} />
            <StatusButton id={tutorial.id} op="up" label="↑ Earlier" />
            <StatusButton id={tutorial.id} op="down" label="↓ Later" />
            <StatusButton id={tutorial.id} op="archive" label="Archive" />
            <a href={`/tutorials/${tutorial.slug}`} target="_blank" rel="noreferrer" className="btn-outline btn-sm">
              Preview ↗
            </a>
            <Link href="/admin/tutorials" className="btn-ghost btn-sm">
              All lessons
            </Link>
          </div>
        </div>
      </div>

      {tutorial.guideInvalid ? (
        <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-900">
          The stored written guide could not be read, so the editor shows it empty. Saving now replaces it with what is in the
          editor.
        </div>
      ) : null}

      <TutorialEditor initial={initial} plans={plans.map((plan) => ({ id: plan.id, name: plan.name }))} />
    </div>
  );
}
