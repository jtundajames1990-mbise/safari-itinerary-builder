import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { TUTORIAL_CATEGORIES, TUTORIAL_STATUS_LABELS, formatDuration, tutorialCategoryLabel, tutorialLevelLabel } from "@/lib/tutorial/catalog";
import { listAdminTutorials } from "@/lib/tutorial/service";
import { quickTutorialAction } from "./actions";
import { AdminNotice, TutorialQuickActions } from "./tutorial-admin-client";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tutorial Management · Admin · Things To Do and Safaris",
};

const STATUS_TONES: Record<string, string> = {
  PUBLISHED: "border-forest/20 bg-forest-mist text-forest",
  DRAFT: "border-amber-200 bg-amber-50 text-amber-900",
  ARCHIVED: "border-line bg-ivory text-muted",
};

function ActionButton({ op, id, label, tone }: { op: string; id: string; label: string; tone?: string }) {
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

export default async function AdminTutorialsPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string; level?: string; category?: string }>;
}) {
  const params = await searchParams;
  const notice = (params.notice ?? "").slice(0, 300);
  const isError = params.level === "error";
  const categoryFilter = TUTORIAL_CATEGORIES.some((item) => item.id === params.category) ? params.category! : "";

  const all = await listAdminTutorials();
  const rows = categoryFilter ? all.filter((tutorial) => tutorial.category === categoryFilter) : all;
  const published = all.filter((tutorial) => tutorial.status === "PUBLISHED").length;
  const drafts = all.filter((tutorial) => tutorial.status === "DRAFT").length;
  const archived = all.filter((tutorial) => tutorial.status === "ARCHIVED").length;
  const withVideo = all.filter((tutorial) => Boolean(tutorial.youtubeId)).length;
  const featured = all.filter((tutorial) => tutorial.featured).length;
  const totalViews = all.reduce((sum, tutorial) => sum + tutorial.views, 0);
  const totalMinutes = all.reduce((sum, tutorial) => sum + tutorial.durationMinutes, 0);

  return (
    <div>
      <PageHeader
        eyebrow="Platform admin"
        title="Tutorial Management"
        description="Publish video lessons, link their YouTube addresses, order the learning path and edit the written guides that accompany each video. Only platform admins can change this content, and no video file is ever stored on this site."
        actions={
          <>
            <Link href="/admin/tutorials/new" className="btn-primary btn-sm">
              New lesson
            </Link>
            <Link href="/tutorials" className="btn-outline btn-sm">
              Open learning center
            </Link>
          </>
        }
      />

      {notice ? <AdminNotice message={notice} tone={isError ? "error" : "success"} /> : null}

      <div className="mb-6 flex flex-wrap gap-2 text-xs text-muted">
        <span className="chip border-forest/20 bg-forest-mist text-forest">{published} published</span>
        <span className="chip border-amber-200 bg-amber-50 text-amber-900">{drafts} drafts</span>
        <span className="chip border-line bg-white text-muted">{archived} archived</span>
        <span className="chip border-gold/30 bg-gold-pale/60 text-[#7A5E33]">
          {withVideo} of {all.length} with video
        </span>
        <span className="chip border-line bg-white text-muted">{featured} featured</span>
        <span className="chip border-line bg-white text-muted">
          {totalViews} lesson views · {formatDuration(totalMinutes)} of content
        </span>
      </div>

      <div className="card mb-6 flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm leading-relaxed text-muted">
          Lessons without a linked YouTube video are published as written guides and clearly labelled{" "}
          <strong className="font-medium text-charcoal">video coming soon</strong>. Never paste a placeholder link to make a
          player appear.
        </p>
        <div className="flex flex-wrap gap-1.5">
          <Link
            href="/admin/tutorials"
            className={categoryFilter ? "btn-outline btn-sm" : "btn-sm btn-primary"}
          >
            All categories
          </Link>
          {TUTORIAL_CATEGORIES.map((item) => (
            <Link
              key={item.id}
              href={`/admin/tutorials?category=${item.id}`}
              className={categoryFilter === item.id ? "btn-sm btn-primary" : "btn-outline btn-sm"}
            >
              {item.label}
            </Link>
          ))}
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="card p-8 text-center">
          <p className="font-display text-xl text-charcoal">No lessons here yet</p>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
            Create a lesson, or run <code className="rounded bg-ivory px-1.5 py-0.5 text-xs">npm run db:seed</code> to load the
            45-lesson starter library that ships with the platform.
          </p>
          <Link href="/admin/tutorials/new" className="btn-primary btn-sm mt-4">
            Create a lesson
          </Link>
        </div>
      ) : (
        <div className="card divide-y divide-line/70">
          {rows.map((tutorial) => (
            <article
              key={tutorial.id}
              className="flex flex-col gap-3 px-4 py-4 lg:flex-row lg:items-center lg:justify-between lg:px-5"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className={`chip text-[10px] ${STATUS_TONES[tutorial.status] ?? "border-line bg-white text-muted"}`}>
                    {TUTORIAL_STATUS_LABELS[tutorial.status] ?? tutorial.status}
                  </span>
                  <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7A5E33]">
                    #{tutorial.sequence} · {tutorialCategoryLabel(tutorial.category)}
                  </span>
                  <span className="chip border-line bg-white text-[10px] text-muted">{tutorialLevelLabel(tutorial.level)}</span>
                  {tutorial.youtubeId ? (
                    <span className="chip border-forest/20 bg-forest-mist text-[10px] text-forest">Video linked</span>
                  ) : tutorial.comingSoon ? (
                    <span className="chip border-amber-200 bg-amber-50 text-[10px] text-amber-900">Video coming soon</span>
                  ) : null}
                  {tutorial.featured ? (
                    <span className="chip border-gold/30 bg-gold-pale/60 text-[10px] text-[#7A5E33]">Featured</span>
                  ) : null}
                </div>
                <h2 className="mt-1.5 font-display text-lg leading-snug text-charcoal">
                  <Link href={`/admin/tutorials/${tutorial.id}`} className="transition-colors hover:text-forest">
                    {tutorial.title}
                  </Link>
                </h2>
                <p className="mt-0.5 text-[11px] leading-relaxed text-muted">
                  <span className="font-mono">/tutorials/{tutorial.slug}</span> ·{" "}
                  {tutorial.access === "PLANS"
                    ? `Included in ${tutorial.planIds.length ? tutorial.planIds.join(", ") : "no plans — assign one"}`
                    : "Free tutorial"}{" "}
                  · {tutorial.stepCount} steps · {tutorial.objectiveCount} objectives · {formatDuration(tutorial.durationMinutes)}
                  {tutorial.guideCharacters === 0 ? " · no written guide" : ""}
                </p>
              </div>
              <div className="flex flex-col gap-2 lg:items-end">
                <p className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted">
                  <span>{tutorial.views} views</span>
                  <span>Updated {formatDate(tutorial.updatedAt)}</span>
                </p>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Link href={`/admin/tutorials/${tutorial.id}`} className="btn-outline btn-sm">
                    Edit
                  </Link>
                  <a href={`/tutorials/${tutorial.slug}`} target="_blank" rel="noreferrer" className="btn-outline btn-sm">
                    Preview ↗
                  </a>
                  <TutorialQuickActions id={tutorial.id} />
                  {tutorial.status !== "PUBLISHED" ? (
                    <ActionButton op="publish" id={tutorial.id} label="Publish" tone="btn-primary btn-sm" />
                  ) : (
                    <ActionButton op="draft" id={tutorial.id} label="Unpublish" />
                  )}
                  {tutorial.youtubeId ? null : (
                    <ActionButton op="coming-soon" id={tutorial.id} label={tutorial.comingSoon ? "Clear coming soon" : "Mark coming soon"} />
                  )}
                  <ActionButton op="featured" id={tutorial.id} label={tutorial.featured ? "Unfeature" : "Feature"} />
                  <ActionButton op="up" id={tutorial.id} label="↑" />
                  <ActionButton op="down" id={tutorial.id} label="↓" />
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <p className="mt-6 text-[11px] leading-relaxed text-muted">
        Sequence numbers control the recommended learning path. Use ↑ and ↓ to swap a lesson with its neighbour, or edit the
        number in the lesson editor when you want a bigger jump. Deleting a lesson also removes its learner progress rows.
      </p>
    </div>
  );
}
