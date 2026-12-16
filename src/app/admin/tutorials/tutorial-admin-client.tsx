"use client";

/**
 * Admin editor for one tutorial lesson. Everything that writes to the database goes
 * through the server actions in ./actions.ts, which re-check platform admin rights,
 * validate the YouTube link and normalise the written guide.
 */
import { useEffect, useMemo, useState, useActionState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  TUTORIAL_ACCESS_LABELS,
  TUTORIAL_APP_PATHS,
  TUTORIAL_CATEGORIES,
  TUTORIAL_LEVELS,
  TUTORIAL_MAX_CHECKLIST,
  TUTORIAL_MAX_MISTAKES,
  TUTORIAL_MAX_STEPS,
  TUTORIAL_MAX_TIPS,
  formatDuration,
  parseYouTubeId,
  tutorialSlugify,
  youTubeThumbnailUrl,
  youTubeWatchUrl,
} from "@/lib/tutorial/catalog";
import { quickTutorialAction, saveTutorialFormAction, type TutorialFormState } from "./actions";

export interface TutorialDraftValues {
  id?: string;
  title: string;
  slug: string;
  category: string;
  level: string;
  summary: string;
  language: string;
  durationMinutes: string;
  youtubeUrl: string;
  comingSoon: boolean;
  access: string;
  planIds: string[];
  featured: boolean;
  sequence: string;
  status?: string;
  views?: number;
  updatedAt?: string;
  objectivesText: string;
  stepsText: string;
  checklistText: string;
  tipsText: string;
  mistakesText: string;
  appPath: string;
  appLabel: string;
  relatedSlugsText: string;
}

const TEXT_ROWS = 5;

function countLines(value: string): number {
  return value.split(/\r?\n/).filter((line) => line.trim()).length;
}

function countPaired(value: string): number {
  return value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => Boolean(line) && line.includes("|"))
    .filter((line) => line.split("|")[0].trim()).length;
}

export function TutorialEditor({
  initial,
  plans,
}: {
  initial: TutorialDraftValues;
  plans: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [feedback, formAction] = useActionState<TutorialFormState, FormData>(saveTutorialFormAction, {});
  const editing = Boolean(initial.id);
  // Held in state rather than read off the server props so a rejected save keeps
  // what the admin typed, and so the slug preview, counters and thumbnail
  // update while editing instead of only after a reload.
  const [state, setState] = useState<TutorialDraftValues>(initial);
  const youtubeId = parseYouTubeId(state.youtubeUrl);

  function setField<K extends keyof TutorialDraftValues>(key: K, value: TutorialDraftValues[K]) {
    setState((prev) => ({ ...prev, [key]: value }));
  }

  useEffect(() => {
    if (feedback.ok && feedback.created && feedback.id) {
      router.replace(`/admin/tutorials/${feedback.id}?created=1`);
    }
  }, [feedback, router]);

  const stats = useMemo(
    () => ({
      objectives: countLines(state.objectivesText),
      steps: countPaired(state.stepsText),
      checklist: countLines(state.checklistText),
      tips: countLines(state.tipsText),
      mistakes: countPaired(state.mistakesText),
    }),
    [state.objectivesText, state.stepsText, state.checklistText, state.tipsText, state.mistakesText],
  );
  const guideLines = stats.objectives + stats.steps + stats.checklist + stats.tips + stats.mistakes;

  return (
    <form className="space-y-6" action={formAction}>
      {editing ? <input type="hidden" name="id" value={initial.id} /> : null}
      {feedback.error ? (
        <p className="rounded-xl border border-red-200 bg-red-50/80 px-4 py-3 text-sm text-red-800">{feedback.error}</p>
      ) : null}
      {feedback.ok && !feedback.created ? (
        <p className="rounded-xl border border-forest/20 bg-forest-mist px-4 py-3 text-sm text-forest">
          {feedback.message ?? "Saved."}
        </p>
      ) : null}
      <section className="card p-5 md:p-6">
        <p className="eyebrow-ink">Lesson details</p>
        <h2 className="mt-1 font-display text-xl text-charcoal">What this lesson teaches</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <label htmlFor="title" className="label">
              Title
            </label>
            <input
              id="title"
              name="title"
              className="input"
              required
              maxLength={140}
              value={state.title}
              onChange={(event) => setField("title", event.target.value)}
              placeholder="How to add a day to a safari itinerary"
            />
            <p className="mt-1 text-[11px] text-muted">
              Slug: <span className="font-mono">/tutorials/{state.slug || (state.title ? tutorialSlugify(state.title) : "lesson-slug")}</span>
            </p>
          </div>
          <div>
            <label htmlFor="slug" className="label">
              Slug (optional)
            </label>
            <input
              id="slug"
              name="slug"
              className="input font-mono text-sm"
              maxLength={80}
              value={state.slug}
              onChange={(event) => setField("slug", event.target.value)}
              placeholder="leave blank to generate from the title"
            />
          </div>
          <div>
            <label htmlFor="category" className="label">
              Category
            </label>
            <select
              id="category"
              name="category"
              className="input"
              value={state.category}
              onChange={(event) => setField("category", event.target.value)}
            >
              {TUTORIAL_CATEGORIES.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="level" className="label">
              Difficulty
            </label>
            <select
              id="level"
              name="level"
              className="input"
              value={state.level}
              onChange={(event) => setField("level", event.target.value)}
            >
              {TUTORIAL_LEVELS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label} — {item.hint}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="language" className="label">
              Language
            </label>
            <input
              id="language"
              name="language"
              className="input"
              maxLength={40}
              value={state.language}
              onChange={(event) => setField("language", event.target.value)}
            />
          </div>
          <div>
            <label htmlFor="durationMinutes" className="label">
              Estimated duration (minutes)
            </label>
            <input
              id="durationMinutes"
              name="durationMinutes"
              type="number"
              min={1}
              max={600}
              className="input"
              value={state.durationMinutes}
              onChange={(event) => setField("durationMinutes", event.target.value)}
            />
          </div>
          <div>
            <label htmlFor="sequence" className="label">
              Learning sequence number
            </label>
            <input
              id="sequence"
              name="sequence"
              type="number"
              min={0}
              max={99999}
              className="input"
              value={state.sequence}
              onChange={(event) => setField("sequence", event.target.value)}
            />
            <p className="mt-1 text-[11px] leading-relaxed text-muted">
              Lessons are ordered by this number on the learning center pages. Use the move buttons to swap positions without
              editing numbers.
            </p>
          </div>
          <div className="md:col-span-2">
            <label htmlFor="summary" className="label">
              Summary
            </label>
            <textarea
              id="summary"
              name="summary"
              className="input min-h-[80px]"
              required
              maxLength={400}
              value={state.summary}
              onChange={(event) => setField("summary", event.target.value)}
              placeholder="One or two sentences shown on the lesson card and in search results."
            />
            <p className="mt-1 text-[11px] text-muted">{state.summary.trim().length}/400 characters</p>
          </div>
        </div>
      </section>

      <section className="card p-5 md:p-6">
        <p className="eyebrow-ink">YouTube video</p>
        <h2 className="mt-1 font-display text-xl text-charcoal">Link the recorded lesson</h2>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">
          Paste the YouTube address of the recording. Only the video id is stored — no video file is uploaded to this site. The
          thumbnail and the privacy-enhanced player are generated from that id.
        </p>
        <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_260px]">
          <div>
            <label htmlFor="youtubeUrl" className="label">
              YouTube URL
            </label>
            <input
              id="youtubeUrl"
              name="youtubeUrl"
              className="input font-mono text-sm"
              maxLength={300}
              value={state.youtubeUrl}
              onChange={(event) => setField("youtubeUrl", event.target.value)}
              placeholder="https://www.youtube.com/watch?v=…"
            />
            <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
              {youtubeId ? (
                <>
                  <span className="chip border-forest/20 bg-forest-mist text-forest">Valid id: {youtubeId}</span>
                  <a
                    href={youTubeWatchUrl(youtubeId)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="link-quiet font-medium"
                  >
                    Open on YouTube ↗
                  </a>
                </>
              ) : state.youtubeUrl.trim() ? (
                <span className="chip border-amber-200 bg-amber-50 text-amber-900">
                  Not recognised as a YouTube video link
                </span>
              ) : (
                <span className="chip border-line bg-white text-muted">No video linked yet</span>
              )}
            </div>
            <label className="mt-4 flex items-start gap-2.5 text-sm text-charcoal/85">
              <input
                type="checkbox"
                name="comingSoon"
                className="mt-1"
                checked={state.comingSoon}
                onChange={(event) => setField("comingSoon", event.target.checked)}
              />
              <span>
                Show “video coming soon” on this lesson
                <span className="mt-0.5 block text-[11px] leading-relaxed text-muted">
                  Saved automatically while no video is linked, so an unrecorded lesson is never presented as a live video.
                </span>
              </span>
            </label>
          </div>
          <div>
            <p className="label">Thumbnail preview</p>
            {youtubeId ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={youTubeThumbnailUrl(youtubeId)}
                alt="Thumbnail from the linked YouTube video"
                className="aspect-video w-full rounded-xl border border-line object-cover"
                loading="lazy"
              />
            ) : (
              <div className="flex aspect-video w-full items-center justify-center rounded-xl border border-dashed border-line bg-forest px-3 text-center text-[11px] font-semibold uppercase tracking-[0.14em] text-gold-soft">
                Video coming soon panel
              </div>
            )}
            <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
              Thumbnails load from YouTube when the lesson is opened; nothing is stored on our servers.
            </p>
          </div>
        </div>
      </section>

      <section className="card p-5 md:p-6">
        <p className="eyebrow-ink">Written guide</p>
        <h2 className="mt-1 font-display text-xl text-charcoal">
          Steps the learner can follow without the video
        </h2>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">
          One item per line. For steps and mistakes use <code className="rounded bg-ivory px-1.5 py-0.5 text-xs">title | detail</code>{" "}
          with a pipe. This content also generates the downloadable PDF, so describe only what the product really does.
        </p>
        <div className="mt-4 space-y-4">
          <div>
            <label htmlFor="objectivesText" className="label">
              Learning objectives ({stats.objectives}/{TUTORIAL_MAX_CHECKLIST})
            </label>
            <textarea
              id="objectivesText"
              name="objectivesText"
              className="input min-h-[100px] font-mono text-sm"
              rows={TEXT_ROWS * 2}
              value={state.objectivesText}
              onChange={(event) => setField("objectivesText", event.target.value)}
              placeholder={"Price a 6-day northern circuit in under an hour\nExplain every line of the quotation to a client"}
            />
          </div>
          <div>
            <label htmlFor="stepsText" className="label">
              Step by step ({stats.steps}/{TUTORIAL_MAX_STEPS})
            </label>
            <textarea
              id="stepsText"
              name="stepsText"
              className="input min-h-[220px] font-mono text-sm"
              rows={12}
              value={state.stepsText}
              onChange={(event) => setField("stepsText", event.target.value)}
              placeholder={"Open the Days tab | Press Add day and pick the destination"}
            />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="checklistText" className="label">
                Checklist ({stats.checklist}/{TUTORIAL_MAX_CHECKLIST})
              </label>
              <textarea
                id="checklistText"
                name="checklistText"
                className="input min-h-[120px] font-mono text-sm"
                rows={6}
                value={state.checklistText}
                onChange={(event) => setField("checklistText", event.target.value)}
              />
            </div>
            <div>
              <label htmlFor="tipsText" className="label">
                Operator tips ({stats.tips}/{TUTORIAL_MAX_TIPS})
              </label>
              <textarea
                id="tipsText"
                name="tipsText"
                className="input min-h-[120px] font-mono text-sm"
                rows={6}
                value={state.tipsText}
                onChange={(event) => setField("tipsText", event.target.value)}
              />
            </div>
          </div>
          <div>
            <label htmlFor="mistakesText" className="label">
              Common mistakes and fixes ({stats.mistakes}/{TUTORIAL_MAX_MISTAKES})
            </label>
            <textarea
              id="mistakesText"
              name="mistakesText"
              className="input min-h-[120px] font-mono text-sm"
              rows={6}
              value={state.mistakesText}
              onChange={(event) => setField("mistakesText", event.target.value)}
              placeholder={"Forgetting the single supplement | Add it under Pricing → Supplements"}
            />
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <label htmlFor="appPath" className="label">
                In-app page
              </label>
              <select
                id="appPath"
                name="appPath"
                className="input"
                value={state.appPath}
                onChange={(event) => setField("appPath", event.target.value)}
              >
                <option value="">No in-app link</option>
                {TUTORIAL_APP_PATHS.map((path) => (
                  <option key={path} value={path}>
                    {path}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="appLabel" className="label">
                Link label
              </label>
              <input
                id="appLabel"
                name="appLabel"
                className="input"
                maxLength={120}
                value={state.appLabel}
                onChange={(event) => setField("appLabel", event.target.value)}
              />
            </div>
            <div>
              <label htmlFor="relatedSlugsText" className="label">
                Related lesson slugs
              </label>
              <input
                id="relatedSlugsText"
                name="relatedSlugsText"
                className="input font-mono text-sm"
                value={state.relatedSlugsText}
                onChange={(event) => setField("relatedSlugsText", event.target.value)}
                placeholder="slug-one, slug-two"
              />
            </div>
          </div>
          <p className="text-[11px] leading-relaxed text-muted">
            {guideLines > 0
              ? `${guideLines} written guide line${guideLines === 1 ? "" : "s"} · ${formatDuration(Number(state.durationMinutes) || 0)} estimated · PDF download available once published.`
              : "No written guide yet. A lesson can still be published with a video, but partners then have nothing to read."}
          </p>
        </div>
      </section>

      <section className="card p-5 md:p-6">
        <p className="eyebrow-ink">Visibility</p>
        <h2 className="mt-1 font-display text-xl text-charcoal">Who can use this lesson</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <span className="label">Access</span>
            <div className="mt-1 space-y-1.5">
              {(["FREE", "PLANS"] as const).map((mode) => (
                <label key={mode} className="flex items-center gap-2 text-sm text-charcoal/85">
                  <input
                    type="radio"
                    name="access"
                    value={mode}
                    checked={state.access === mode}
                    onChange={() => setField("access", mode)}
                  />
                  {TUTORIAL_ACCESS_LABELS[mode]}
                </label>
              ))}
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
              Plan mapping only changes what the entitlement rules unlock; it never grants an account a plan.
            </p>
          </div>
          <div>
            <span className="label">Included plans</span>
            <div className="mt-1 space-y-1.5">
              {plans.length === 0 ? (
                <p className="text-sm text-muted">No plans exist yet.</p>
              ) : (
                plans.map((plan) => (
                  <label key={plan.id} className="flex items-center gap-2 text-sm text-charcoal/85">
                    <input
                      type="checkbox"
                      name="planIds"
                      value={plan.id}
                      checked={state.planIds.includes(plan.id)}
                      onChange={(event) =>
                        setField(
                          "planIds",
                          event.target.checked
                            ? [...state.planIds, plan.id].sort()
                            : state.planIds.filter((selected) => selected !== plan.id),
                        )
                      }
                    />
                    {plan.name}
                  </label>
                ))
              )}
            </div>
          </div>
          <div className="md:col-span-2">
            <label className="flex items-start gap-2.5 text-sm text-charcoal/85">
              <input
                type="checkbox"
                name="featured"
                className="mt-1"
                checked={state.featured}
                onChange={(event) => setField("featured", event.target.checked)}
              />
              <span>
                Featured lesson
                <span className="mt-0.5 block text-[11px] leading-relaxed text-muted">
                  Featured lessons appear in the featured row on the learning center home page.
                </span>
              </span>
            </label>
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-2">
        <button type="submit" className="btn-primary btn-sm">
          {editing ? "Save lesson" : "Create draft lesson"}
        </button>
        {editing ? (
          <Link href={`/admin/tutorials/${initial.id}`} className="btn-ghost btn-sm">
            Reload saved values
          </Link>
        ) : null}
        <Link href="/admin/tutorials" className="btn-outline btn-sm">
          Back to lesson list
        </Link>
        {editing ? (
          <a href={`/tutorials/${state.slug}`} target="_blank" rel="noreferrer" className="btn-outline btn-sm">
            Preview as partner ↗
          </a>
        ) : null}
      </div>
      {editing ? (
        <p className="mt-2 text-[11px] leading-relaxed text-muted">
          Status: <strong>{state.status?.toLowerCase() ?? "draft"}</strong>
          {typeof state.views === "number" ? ` · ${state.views} lesson views` : ""}
          {state.updatedAt ? ` · updated ${new Date(state.updatedAt).toLocaleDateString()}` : ""}
        </p>
      ) : null}
    </form>
  );
}

/** Inline confirmation banner used across the tutorial admin screens. */
export function AdminNotice({ message, tone = "success" }: { message: string; tone?: "success" | "error" }) {
  return (
    <p
      className={
        tone === "error"
          ? "mb-6 rounded-xl border border-red-200 bg-red-50/80 px-4 py-3 text-sm text-red-800"
          : "mb-6 rounded-xl border border-forest/20 bg-forest-mist px-4 py-3 text-sm text-forest"
      }
      role="status"
    >
      {message}
    </p>
  );
}

/** Destructive actions that need a confirmation step before the server action runs. */
export function TutorialQuickActions({ id }: { id: string }) {
  return (
    <>
      <form
        action={quickTutorialAction}
        onSubmit={(event) => {
          if (!window.confirm("Archive this lesson? Partners will no longer see it, but the record and progress data are kept.")) {
            event.preventDefault();
          }
        }}
        className="contents"
      >
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="op" value="archive" />
        <button type="submit" className="btn-outline btn-sm">
          Archive
        </button>
      </form>
      <form
        action={quickTutorialAction}
        onSubmit={(event) => {
          if (!window.confirm("Delete this lesson permanently? Learner progress for it is removed too. Downloaded PDFs on partner devices stay as they are.")) {
            event.preventDefault();
          }
        }}
        className="contents"
      >
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="op" value="delete" />
        <button type="submit" className="btn-sm btn border-red-200 text-red-700 hover:bg-red-50">
          Delete
        </button>
      </form>
    </>
  );
}
