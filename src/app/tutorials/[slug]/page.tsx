import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import {
  formatDuration,
  guideHasContent,
  tutorialCategoryLabel,
  tutorialLevelLabel,
} from "@/lib/tutorial/catalog";
import { evaluateTutorialAccess, getTutorialEntitlement, tutorialBadgeLabel, videoStateOf } from "@/lib/tutorial/access";
import {
  getRelatedTutorialCards,
  getTutorialDetail,
  getTutorialMeta,
  incrementTutorialViews,
  listTutorialCards,
  sequenceNeighbors,
  touchTutorialProgress,
} from "@/lib/tutorial/service";
import { getHelpCenterSettings } from "@/lib/help/service";
import { loadPlanNames } from "@/lib/tutorial/access";
import { tutorialPdfHref } from "@/lib/tutorial/tokens";
import { CheckIcon, ClockIcon, DownloadIcon, FileIcon, MailIcon, PhoneIcon } from "@/components/public/icons";
import { toggleTutorialCompleteForm } from "../actions";
import { TutorialFrame } from "../tutorial-frame";
import { AccessBadge, SectionHeading, TutorialCardItem } from "../ui";
import { TutorialPlayer } from "../video-player";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const meta = await getTutorialMeta(slug).catch(() => null);
  if (!meta || meta.status !== "PUBLISHED") {
    return { title: "Tutorial · Things To Do and Safaris Marketplace" };
  }
  return {
    title: `${meta.title} · Tutorials & Learning Center`,
    description: meta.summary,
  };
}

export default async function TutorialLessonPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const session = await getSession();
  const userId = session?.id ?? null;

  const [meta, entitlement, settings, planNames] = await Promise.all([
    getTutorialMeta(slug, userId),
    getTutorialEntitlement(),
    getHelpCenterSettings(),
    loadPlanNames(),
  ]);
  if (!meta) notFound();

  const access = evaluateTutorialAccess(
    { status: meta.status, access: meta.access, planIds: meta.planIds },
    entitlement,
    { publicFreeGuides: settings.publicFreeGuides, planNames },
  );
  // The written guide body is loaded only once access is granted, so a locked
  // lesson page never carries lesson content in its payload.
  const detail = access.allowed ? await getTutorialDetail(slug, userId) : null;
  const tutorial = detail ?? meta;
  const allowed = Boolean(detail);
  const guide = detail?.guide ?? null;
  const videoState = videoStateOf(tutorial);

  const publishedAll = await listTutorialCards({ userId });
  const nav = sequenceNeighbors(publishedAll, tutorial.id);
  const related = detail ? await getRelatedTutorialCards({ category: tutorial.category, excludeId: tutorial.id, userId }) : [];

  if (detail && detail.status === "PUBLISHED") {
    await incrementTutorialViews(detail.id);
    if (userId) await touchTutorialProgress(detail.id, userId);
  }

  const hasGuide = Boolean(guide && guideHasContent(guide));
  const pdfHref = allowed ? tutorialPdfHref(tutorial.slug, userId) : null;
  const contact = settings.contact;
  const hasContact = Boolean(contact.email || contact.phone || contact.hours);

  return (
    <TutorialFrame>
      <div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Link href="/tutorials" className="text-xs font-medium text-muted transition-colors hover:text-forest">
            ← Tutorials &amp; Learning Center
          </Link>
          <Link href="/dashboard" className="btn-outline btn-sm self-start sm:self-auto">
            Back to Dashboard
          </Link>
        </div>

        {access.reason === "PREVIEW" ? (
          <div className="mt-4 rounded-xl border border-gold/40 bg-gold-pale/60 px-4 py-3 text-xs text-[#5C4522]">
            <p className="font-semibold uppercase tracking-wider">Admin preview</p>
            <p className="mt-1 leading-relaxed">
              {tutorial.status === "PUBLISHED" ? (
                <>
                  This lesson is live. Your platform admin account can preview every lesson even when a workspace plan does not
                  include it — partners still see the normal access rules.{" "}
                </>
              ) : (
                <>
                  This lesson is <strong>{tutorial.status.toLowerCase()}</strong> and is only visible to platform admins.
                  Partners cannot open or download it until it is published.{" "}
                </>
              )}
              <Link href={`/admin/tutorials/${tutorial.id}`} className="font-medium underline underline-offset-2">
                Edit in admin
              </Link>
              .
            </p>
          </div>
        ) : null}

        <header className="mt-4 border-b border-line pb-6">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="eyebrow-ink">{tutorialCategoryLabel(tutorial.category)}</span>
            <AccessBadge tutorial={tutorial} access={access} />
            {tutorial.completed ? (
              <span className="chip border-forest/20 bg-forest text-ivory">
                <CheckIcon className="h-3 w-3" />
                Completed
              </span>
            ) : null}
            {videoState === "ready" ? <span className="chip border-gold/30 bg-gold-pale/60 text-[#7A5E33]">Video tutorial</span> : null}
            {hasGuide ? <span className="chip border-line bg-white text-muted">Written guide</span> : null}
          </div>
          <h1 className="mt-3 max-w-3xl font-display text-3xl leading-tight text-charcoal md:text-4xl">{tutorial.title}</h1>
          <p className="mt-3 max-w-3xl text-[15px] leading-relaxed text-muted">{tutorial.summary}</p>

          <dl className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted">
            <div className="flex items-center gap-1.5">
              <dt className="font-semibold uppercase tracking-wider text-[#7A5E33]">Level</dt>
              <dd>{tutorialLevelLabel(tutorial.level)}</dd>
            </div>
            <div className="flex items-center gap-1.5">
              <dt className="font-semibold uppercase tracking-wider text-[#7A5E33]">Duration</dt>
              <dd>{formatDuration(tutorial.durationMinutes)}</dd>
            </div>
            <div className="flex items-center gap-1.5">
              <dt className="font-semibold uppercase tracking-wider text-[#7A5E33]">Language</dt>
              <dd>{tutorial.language}</dd>
            </div>
            {nav.total > 0 && nav.position > 0 ? (
              <div className="flex items-center gap-1.5">
                <dt className="font-semibold uppercase tracking-wider text-[#7A5E33]">In sequence</dt>
                <dd>
                  Lesson {nav.position} of {nav.total}
                </dd>
              </div>
            ) : null}
            <div className="flex items-center gap-1.5">
              <dt className="font-semibold uppercase tracking-wider text-[#7A5E33]">Updated</dt>
              <dd>{formatDate(tutorial.updatedAt)}</dd>
            </div>
          </dl>
        </header>

        {!allowed ? (
          <section className="card mt-6 p-6 md:p-8" aria-labelledby="tutorial-access-heading">
            <p className="eyebrow-ink">Access status</p>
            <h2 id="tutorial-access-heading" className="mt-2 font-display text-2xl text-charcoal">
              {tutorialBadgeLabel(tutorial, access)}
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-charcoal/80">{access.message}</p>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              {access.reason === "LOGIN_REQUIRED" ? (
                <>
                  <Link href="/login" className="btn-primary btn-sm">
                    Sign in to your workspace
                  </Link>
                  <Link href="/onboarding" className="btn-outline btn-sm">
                    Become a Partner
                  </Link>
                </>
              ) : (
                <>
                  {access.reason === "SUBSCRIPTION_INACTIVE" ||
                  access.reason === "PLAN_NOT_INCLUDED" ||
                  access.reason === "SUBSCRIPTION_REQUIRED" ? (
                    <>
                      <Link href="/subscription" className="btn-primary btn-sm">
                        Manage subscription
                      </Link>
                      <Link href="/subscription/plans" className="btn-outline btn-sm">
                        Compare plans
                      </Link>
                    </>
                  ) : null}
                  <Link href="/tutorials" className="btn-outline btn-sm">
                    Browse available lessons
                  </Link>
                </>
              )}
            </div>
            <p className="mt-4 text-xs leading-relaxed text-muted">
              Lessons marked free and lessons included in your current plan stay available. If you downloaded this lesson&apos;s
              written guide earlier, that copy is on your device and cannot be revoked remotely.
            </p>
          </section>
        ) : (
          <>
            {/* Player */}
            <section className="mt-6" aria-labelledby="lesson-video-heading" id="lesson-video">
              <h2 className="sr-only" id="lesson-video-heading">
                Video walkthrough
              </h2>
              {videoState === "ready" && tutorial.youtubeId ? (
                <TutorialPlayer
                  videoId={tutorial.youtubeId}
                  title={tutorial.title}
                  durationMinutes={tutorial.durationMinutes}
                />
              ) : (
                <div className="rounded-2xl border border-dashed border-line bg-ivory/70 px-5 py-6">
                  <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#7A5E33]">
                    <ClockIcon className="h-3.5 w-3.5" />
                    {videoState === "coming-soon" ? "Video coming soon" : "No video recorded yet"}
                  </p>
                  <p className="mt-2 max-w-2xl text-sm leading-relaxed text-charcoal/80">
                    {videoState === "coming-soon"
                      ? "This lesson is being filmed. The written walkthrough below covers the same steps with the exact button names, so you can finish the task now rather than wait for the video."
                      : "There is no video for this lesson yet, so nothing is embedded here. Follow the written steps below — they are the same content our team shows on camera."}
                  </p>
                </div>
              )}
              {videoState === "ready" ? (
                <p className="mt-2 text-[11px] leading-relaxed text-muted">
                  If the player stays blank, YouTube is blocking embedding for this video or it has been made private — use the
                  Open on YouTube button, and tell us so we can republish the lesson.
                </p>
              ) : null}
            </section>

            {/* Action row */}
            <div className="mt-5 flex flex-wrap items-center gap-2">
              {pdfHref && hasGuide ? (
                <a href={pdfHref} className="btn-primary btn-sm">
                  <DownloadIcon className="h-3.5 w-3.5" />
                  Download written guide (PDF)
                </a>
              ) : (
                <span className="chip border-line bg-white text-muted">Written guide coming soon</span>
              )}
              {detail?.guide.appPath ? (
                <Link href={detail.guide.appPath} className="btn-outline btn-sm">
                  {detail.guide.appLabel ?? "Open this feature"}
                </Link>
              ) : null}
              {detail?.youtubeId ? (
                <a
                  href={`https://www.youtube.com/watch?v=${encodeURIComponent(detail.youtubeId)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-ghost btn-sm"
                >
                  Open on YouTube
                </a>
              ) : null}
            </div>

            {/* Written guide */}
            <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_250px]">
              <article className="min-w-0 space-y-6" id="guide-content">
                {detail?.guideInvalid ? (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-900">
                    This lesson&apos;s written guide could not be read in full, so the blocks below may be incomplete. An
                    administrator can repair it in the tutorial editor.
                  </div>
                ) : null}

                {!guide || !hasGuide ? (
                  <div className="card p-6 text-sm leading-relaxed text-muted">
                    The written guide for this lesson has not been drafted yet.{" "}
                    {videoState === "ready"
                      ? "Use the video above, and tell us what you would like written down."
                      : "This lesson is still being prepared — check back soon."}
                  </div>
                ) : null}

                {guide && guide.objectives.length > 0 ? (
                  <section className="card p-5 md:p-6" aria-labelledby="objectives-heading">
                    <p className="eyebrow-ink">What you will be able to do</p>
                    <h2 id="objectives-heading" className="mt-1 font-display text-xl text-charcoal">
                      Learning objectives
                    </h2>
                    <ul className="mt-3 space-y-2">
                      {guide.objectives.map((item, index) => (
                        <li key={index} className="flex items-start gap-2.5 text-sm leading-relaxed text-charcoal/85">
                          <CheckIcon className="mt-0.5 h-4 w-4 flex-none text-forest" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </section>
                ) : null}

                {guide && guide.steps.length > 0 ? (
                  <section className="card p-5 md:p-6" aria-labelledby="steps-heading">
                    <p className="eyebrow-ink">Step by step</p>
                    <h2 id="steps-heading" className="mt-1 font-display text-xl text-charcoal">
                      How to do it
                    </h2>
                    <ol className="mt-4 space-y-4">
                      {guide.steps.map((step, index) => (
                        <li key={index} className="flex gap-3">
                          <span className="mt-0.5 flex h-6 w-6 flex-none items-center justify-center rounded-full border border-gold/40 bg-gold-pale/60 text-xs font-semibold text-[#7A5E33]">
                            {index + 1}
                          </span>
                          <div className="min-w-0">
                            <p className="font-medium leading-snug text-charcoal">{step.title}</p>
                            {step.detail ? (
                              <p className="mt-0.5 text-sm leading-relaxed text-muted">{step.detail}</p>
                            ) : null}
                          </div>
                        </li>
                      ))}
                    </ol>
                  </section>
                ) : null}

                {guide && guide.mistakes.length > 0 ? (
                  <section className="card overflow-hidden" aria-labelledby="mistakes-heading">
                    <div className="border-b border-line px-5 py-4">
                      <p className="eyebrow-ink">Watch out for</p>
                      <h2 id="mistakes-heading" className="mt-1 font-display text-xl text-charcoal">
                        Common mistakes and how to fix them
                      </h2>
                    </div>
                    <ul className="divide-y divide-line/70">
                      {guide.mistakes.map((entry, index) => (
                        <li key={index} className="px-5 py-4">
                          <p className="text-sm font-semibold leading-snug text-charcoal">{entry.problem}</p>
                          <p className="mt-1 text-sm leading-relaxed text-muted">{entry.fix}</p>
                        </li>
                      ))}
                    </ul>
                  </section>
                ) : null}
              </article>

              <aside className="space-y-5 lg:sticky lg:top-6 lg:self-start">
                {guide && guide.checklist.length > 0 ? (
                  <div className="card p-5">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7A5E33]">Checklist</p>
                    <p className="mt-1 font-display text-[17px] leading-snug text-charcoal">Before you move on</p>
                    <ul className="mt-3 space-y-2">
                      {guide.checklist.map((item, index) => (
                        <li key={index} className="flex items-start gap-2.5 text-sm leading-relaxed text-charcoal/85">
                          <span className="mt-0.5 h-4 w-4 flex-none rounded border border-line bg-ivory" aria-hidden="true" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                {guide && guide.tips.length > 0 ? (
                  <div className="card p-5">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7A5E33]">Operator tips</p>
                    <ul className="mt-3 space-y-2.5">
                      {guide.tips.map((item, index) => (
                        <li key={index} className="text-sm leading-relaxed text-charcoal/85">
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                {guide?.appPath ? (
                  <div className="card p-5">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7A5E33]">Do it in the app</p>
                    <Link href={guide.appPath} className="btn-primary btn-sm mt-3 w-full justify-center">
                      {guide.appLabel ?? "Open the page"}
                    </Link>
                    <p className="mt-2 text-[11px] leading-relaxed text-muted">
                      Following the steps on the real screen is what makes the lesson stick.
                    </p>
                  </div>
                ) : null}

                {detail && detail.status === "PUBLISHED" ? (
                  <div className="card p-5">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7A5E33]">Your progress</p>
                    {session ? (
                      <form
                        action={toggleTutorialCompleteForm.bind(null, detail.id)}
                        className="mt-3 flex flex-col gap-3"
                      >
                        <p className="text-sm leading-relaxed text-muted">
                          {detail.completed
                            ? "Marked as completed. You can undo this any time."
                            : "Finished the steps? Mark the lesson complete to move your progress bar."}
                        </p>
                        <button
                          type="submit"
                          className={detail.completed ? "btn-outline btn-sm" : "btn-primary btn-sm"}
                        >
                          {detail.completed ? "Mark as not completed" : "Mark as completed"}
                        </button>
                      </form>
                    ) : (
                      <>
                        <p className="mt-1 text-sm leading-relaxed text-muted">
                          Sign in to mark this lesson complete and resume where you stopped.
                        </p>
                        <Link href="/login" className="btn-primary btn-sm mt-3">
                          Sign in
                        </Link>
                      </>
                    )}
                    <p className="mt-2 text-[11px] leading-relaxed text-muted">
                      Opening a lesson records the visit so you can resume later. Watch progress inside YouTube is not tracked.
                    </p>
                  </div>
                ) : null}
              </aside>
            </div>

            {/* Sequence navigation */}
            <nav className="mt-8 grid gap-3 sm:grid-cols-2" aria-label="Lesson sequence">
              {nav.previous ? (
                <Link
                  href={`/tutorials/${nav.previous.slug}`}
                  className="card flex flex-col gap-1 p-4 transition hover:border-gold/60 hover:shadow-lift"
                >
                  <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7A5E33]">← Previous lesson</span>
                  <span className="font-display text-[16px] leading-snug text-charcoal">{nav.previous.title}</span>
                  <span className="text-[11px] text-muted">
                    {tutorialCategoryLabel(nav.previous.category)} · {formatDuration(nav.previous.durationMinutes)}
                  </span>
                </Link>
              ) : (
                <Link href="/tutorials" className="card flex flex-col gap-1 p-4">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7A5E33]">Start of the track</span>
                  <span className="font-display text-[16px] leading-snug text-charcoal">Back to all lessons</span>
                </Link>
              )}
              {nav.next ? (
                <Link
                  href={`/tutorials/${nav.next.slug}`}
                  className="card flex flex-col gap-1 p-4 transition hover:border-gold/60 hover:shadow-lift sm:text-right"
                >
                  <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7A5E33]">Next lesson →</span>
                  <span className="font-display text-[16px] leading-snug text-charcoal">{nav.next.title}</span>
                  <span className="text-[11px] text-muted">
                    {tutorialCategoryLabel(nav.next.category)} · {formatDuration(nav.next.durationMinutes)}
                  </span>
                </Link>
              ) : (
                <Link href="/dashboard" className="card flex flex-col gap-1 p-4 sm:text-right">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7A5E33]">Last lesson</span>
                  <span className="font-display text-[16px] leading-snug text-charcoal">Back to Dashboard</span>
                </Link>
              )}
            </nav>

            {/* Related */}
            {related.length > 0 ? (
              <section className="mt-12" aria-labelledby="related-tutorials">
                <SectionHeading eyebrow="Keep learning" title="Related lessons" />
                <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3" id="related-tutorials">
                  {related.map((item) => {
                    const relatedAccess = evaluateTutorialAccess(
                      { status: item.status, access: item.access, planIds: item.planIds },
                      entitlement,
                      { publicFreeGuides: settings.publicFreeGuides, planNames },
                    );
                    return (
                      <TutorialCardItem
                        key={item.id}
                        tutorial={item}
                        access={relatedAccess}
                        pdfHref={relatedAccess.allowed ? tutorialPdfHref(item.slug, userId) : null}
                      />
                    );
                  })}
                </div>
              </section>
            ) : null}

            {/* Support */}
            <section className="card mt-10 flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-display text-lg text-charcoal">Still stuck?</p>
                {hasContact ? (
                  <ul className="mt-1.5 space-y-1.5 text-sm text-charcoal/80">
                    {contact.email ? (
                      <li className="flex items-center gap-2">
                        <MailIcon className="h-4 w-4 flex-none text-forest" />
                        <a href={`mailto:${contact.email}`} className="link-quiet">
                          {contact.email}
                        </a>
                      </li>
                    ) : null}
                    {contact.phone ? (
                      <li className="flex items-center gap-2">
                        <PhoneIcon className="h-4 w-4 flex-none text-forest" />
                        <a href={`tel:${contact.phone.replace(/\s+/g, "")}`} className="link-quiet">
                          {contact.phone}
                        </a>
                      </li>
                    ) : null}
                    {contact.hours ? <li className="text-muted">{contact.hours}</li> : null}
                  </ul>
                ) : (
                  <p className="mt-1 text-sm text-muted">Send our team a message and we will reply by email.</p>
                )}
                <p className="mt-2 flex items-start gap-2 text-[11px] leading-relaxed text-muted">
                  <FileIcon className="mt-0.5 h-3.5 w-3.5 flex-none text-forest" />
                  <span>
                    Download links expire after a short window; reopen this lesson for a fresh one. A PDF you already saved is an
                    ordinary file on your device and cannot be revoked remotely.
                  </span>
                </p>
              </div>
              <Link href="/contact" className="btn-outline btn-sm flex-none">
                Contact our team
              </Link>
            </section>
          </>
        )}

        <p className="mt-10 text-[11px] text-muted">
          Lesson {tutorialSlugLine(tutorial.slug)} · Last updated {formatDate(tutorial.updatedAt)}
          {tutorial.publishedAt ? ` · Published ${formatDate(tutorial.publishedAt)}` : ""} · Video hosted on YouTube
        </p>
      </div>
    </TutorialFrame>
  );
}

function tutorialSlugLine(slug: string): string {
  return `/tutorials/${slug}`;
}
