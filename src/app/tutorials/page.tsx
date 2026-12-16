import type { Metadata } from "next";
import Link from "next/link";
import { getSession } from "@/lib/auth";
import {
  TUTORIAL_CATEGORIES,
  isTutorialCategory,
  isTutorialLevel,
  tutorialCategoryLabel,
  tutorialLevelLabel,
} from "@/lib/tutorial/catalog";
import { evaluateTutorialAccess, getTutorialEntitlement } from "@/lib/tutorial/access";
import {
  buildLearningSummary,
  getTutorialProgressMap,
  listTutorialCards,
  type TutorialCard,
} from "@/lib/tutorial/service";
import { getHelpCenterSettings } from "@/lib/help/service";
import { loadPlanNames } from "@/lib/tutorial/access";
import { tutorialPdfHref } from "@/lib/tutorial/tokens";
import { EmptyState } from "@/components/ui";
import {
  ArrowRightIcon,
  CheckIcon,
  ClockIcon,
  DownloadIcon,
  FileIcon,
  MailIcon,
  PhoneIcon,
} from "@/components/public/icons";
import { TutorialFrame } from "./tutorial-frame";
import { SectionHeading, TutorialCardItem, TutorialRow } from "./ui";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tutorials & Learning Center · Things To Do and Safaris Marketplace",
  description:
    "Video tutorials and written guides for the Safari Itinerary Builder: build itineraries, price and quote, design proposals, manage clients and bookings.",
};

const MAX_FILTER_LENGTH = 80;

function query(parts: { q?: string; category?: string; level?: string; language?: string }): string {
  const params = new URLSearchParams();
  if (parts.q) params.set("q", parts.q);
  if (parts.category) params.set("category", parts.category);
  if (parts.level) params.set("level", parts.level);
  if (parts.language) params.set("language", parts.language);
  const text = params.toString();
  return text ? `?${text}` : "";
}

export default async function TutorialsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; level?: string; language?: string }>;
}) {
  const params = await searchParams;
  const q = (params.q ?? "").trim().slice(0, MAX_FILTER_LENGTH);
  const category = isTutorialCategory(params.category) ? params.category : "";
  const level = isTutorialLevel(params.level) ? params.level : "";
  const language = (params.language ?? "").trim().slice(0, 40);
  const filtered = Boolean(q || category || level || language);

  const session = await getSession();
  const userId = session?.id ?? null;
  const [cards, entitlement, settings, planNames] = await Promise.all([
    listTutorialCards({ userId }),
    getTutorialEntitlement(),
    getHelpCenterSettings(),
    loadPlanNames(),
  ]);
  const progress = userId ? await getTutorialProgressMap(userId) : new Map<string, { completed: boolean; lastViewedAt: number }>();
  const summary = buildLearningSummary(cards, progress);

  const accessCache = new Map<string, ReturnType<typeof evaluateTutorialAccess>>();
  const accessFor = (tutorial: TutorialCard) => {
    const cached = accessCache.get(tutorial.id);
    if (cached) return cached;
    const computed = evaluateTutorialAccess(
      { status: tutorial.status, access: tutorial.access, planIds: tutorial.planIds },
      entitlement,
      { publicFreeGuides: settings.publicFreeGuides, planNames },
    );
    accessCache.set(tutorial.id, computed);
    return computed;
  };
  const positions = new Map(
    [...cards]
      .sort((a, b) => a.sequence - b.sequence || a.title.localeCompare(b.title))
      .map((tutorial, index) => [tutorial.id, index + 1]),
  );
  const renderCard = (tutorial: TutorialCard) => {
    const access = accessFor(tutorial);
    return (
      <TutorialCardItem
        key={tutorial.id}
        tutorial={tutorial}
        access={access}
        pdfHref={access.allowed ? tutorialPdfHref(tutorial.slug, userId) : null}
        position={positions.get(tutorial.id) ?? null}
      />
    );
  };

  const needle = q.toLowerCase();
  const searched = needle
    ? cards.filter((tutorial) =>
        `${tutorial.title} ${tutorial.summary} ${tutorialCategoryLabel(tutorial.category)} ${tutorialLevelLabel(tutorial.level)}`
          .toLowerCase()
          .includes(needle),
      )
    : cards;
  const visible = searched.filter(
    (tutorial) =>
      (!category || tutorial.category === category) &&
      (!level || tutorial.level === level) &&
      (!language || tutorial.language === language),
  );
  const videoReady = cards.filter((tutorial) => Boolean(tutorial.youtubeId));
  const resumeAccess = summary.resume ? accessFor(summary.resume) : null;

  const libraryHeading = q
    ? `Results for “${q}”`
    : category
      ? tutorialCategoryLabel(category)
      : "All lessons in the recommended order";
  const libraryHint = q
    ? `${visible.length} lesson${visible.length === 1 ? "" : "s"} match your search.`
    : category
      ? TUTORIAL_CATEGORIES.find((item) => item.id === category)?.blurb
      : "Forty-five lessons across seven tracks, ordered from signing in to producing a client-ready proposal.";

  return (
    <TutorialFrame>
      <div>
        <div className="mb-8">
          <p className="eyebrow-ink">Tutorials &amp; Learning Center</p>
          <div className="mt-2 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="font-display text-3xl leading-tight text-charcoal md:text-4xl">
                Learn the Safari Itinerary Builder, lesson by lesson
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
                Short video tutorials with written steps, checklists and downloadable guides for every part of the workspace:
                creating itineraries, pricing, professional design, clients and bookings, subscriptions and troubleshooting.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link href="/dashboard" className="btn-outline btn-sm">
                ← Back to Dashboard
              </Link>
              {session ? (
                <span
                  className={
                    entitlement.lapsed
                      ? "chip border-amber-200 bg-amber-50 text-amber-900"
                      : "chip border-forest/20 bg-forest-mist text-forest"
                  }
                >
                  {entitlement.lapsed
                    ? `Subscription inactive · ${entitlement.planName ?? "Starter"} access`
                    : entitlement.planName
                      ? `Current plan: ${entitlement.planName}`
                      : "Signed in"}
                </span>
              ) : (
                <Link href="/login" className="btn-primary btn-sm">
                  Sign in
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Continue learning */}
        {session && summary.totalPublished > 0 ? (
          <section className="card mb-8 p-5 md:p-6" aria-labelledby="continue-learning">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0">
                <p className="eyebrow-ink">Continue learning</p>
                {summary.resume ? (
                  <>
                    <h2 id="continue-learning" className="mt-1.5 font-display text-xl text-charcoal">
                      Next up: {summary.resume.title}
                    </h2>
                    <p className="mt-1 text-sm leading-relaxed text-muted">{summary.resume.summary}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {resumeAccess?.allowed ? (
                        <Link href={`/tutorials/${summary.resume.slug}`} className="btn-primary btn-sm">
                          {summary.inProgressCount > 0 ? "Resume learning" : "Start this lesson"}
                        </Link>
                      ) : (
                        <Link href="/subscription" className="btn-primary btn-sm">
                          Unlock with your plan
                        </Link>
                      )}
                      <Link href="/help" className="btn-outline btn-sm">
                        Written manuals in the Help Center
                      </Link>
                    </div>
                  </>
                ) : (
                  <>
                    <h2 id="continue-learning" className="mt-1.5 font-display text-xl text-charcoal">
                      All {summary.totalPublished} lessons complete
                    </h2>
                    <p className="mt-1 text-sm leading-relaxed text-muted">
                      Revisit any lesson below, or browse the written manuals in the Help &amp; Training Center.
                    </p>
                    <div className="mt-3">
                      <Link href="/itineraries/new" className="btn-primary btn-sm">
                        Build a real itinerary
                      </Link>
                    </div>
                  </>
                )}
              </div>
              <div className="w-full flex-none lg:w-72">
                <div className="flex items-center justify-between text-[11px] font-medium text-muted">
                  <span>Your progress</span>
                  <span className="tabular">
                    {summary.completedCount}/{summary.totalPublished} · {summary.percentComplete}%
                  </span>
                </div>
                <div className="usage-track mt-2">
                  <div
                    className="usage-fill"
                    style={{ width: `${Math.max(summary.percentComplete, summary.completedCount > 0 ? 6 : 0)}%` }}
                  />
                </div>
                <ul className="mt-3 space-y-1 text-[11px] text-muted">
                  <li className="flex items-center gap-1.5">
                    <CheckIcon className="h-3 w-3 flex-none text-forest" />
                    {summary.completedCount} completed
                  </li>
                  {summary.inProgressCount > 0 ? (
                    <li className="flex items-center gap-1.5">
                      <ClockIcon className="h-3 w-3 flex-none text-gold" />
                      {summary.inProgressCount} opened but not finished
                    </li>
                  ) : null}
                </ul>
                <p className="mt-2 text-[11px] leading-relaxed text-muted">
                  Progress records which lessons you opened and which you marked complete — the platform does not track how far
                  you watched inside YouTube.
                </p>
              </div>
            </div>
          </section>
        ) : !session ? (
          <section className="card mb-8 flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-display text-lg text-charcoal">Sign in to watch tutorials and track progress</p>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                {settings.publicFreeGuides
                  ? "Free lessons can be opened without an account. Sign in to see the full library, resume where you stopped and download written guides."
                  : "Lessons are available to registered partners. Sign in to watch, track your progress and download written guides."}
              </p>
            </div>
            <div className="flex flex-none flex-wrap gap-2">
              <Link href="/login" className="btn-primary btn-sm">
                Sign in
              </Link>
              <Link href="/onboarding" className="btn-outline btn-sm">
                Become a Partner
              </Link>
            </div>
          </section>
        ) : null}

        {/* Search and filters */}
        <form method="get" action="/tutorials" className="card mb-6 p-4 md:p-5" role="search">
          <label htmlFor="tutorial-search" className="label">
            Search lessons by title or topic
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id="tutorial-search"
              className="input flex-1"
              name="q"
              type="search"
              defaultValue={q}
              placeholder="e.g. pricing, share link, PDF, templates"
              maxLength={MAX_FILTER_LENGTH}
            />
            <button type="submit" className="btn-primary flex-none">
              Search
            </button>
            {filtered ? (
              <Link href="/tutorials" className="btn-ghost flex-none">
                Clear
              </Link>
            ) : null}
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="tutorial-category" className="label">
                Category
              </label>
              <select id="tutorial-category" name="category" className="input" defaultValue={category}>
                <option value="">All categories</option>
                {TUTORIAL_CATEGORIES.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="tutorial-level" className="label">
                Skill level
              </label>
              <select id="tutorial-level" name="level" className="input" defaultValue={level}>
                <option value="">All levels</option>
                <option value="BEGINNER">Beginner</option>
                <option value="INTERMEDIATE">Intermediate</option>
                <option value="ADVANCED">Advanced</option>
              </select>
            </div>
            <div>
              <label htmlFor="tutorial-language" className="label">
                Language
              </label>
              <select id="tutorial-language" name="language" className="input" defaultValue={language}>
                <option value="">All languages</option>
                {summary.languages.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-muted">
            Search looks at lesson titles, summaries, categories and levels — written guide text is only loaded once a lesson is
            open.
          </p>
        </form>

        {/* Categories */}
        <section aria-labelledby="tutorial-categories" className="mb-10">
          <SectionHeading
            eyebrow="Browse"
            title="Seven learning tracks"
            hint="The tracks follow the real workflow, from signing in to sending a client-ready proposal."
          />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" id="tutorial-categories">
            {TUTORIAL_CATEGORIES.map((item) => {
              const count = summary.categoryCounts[item.id] ?? 0;
              const active = category === item.id;
              return (
                <Link
                  key={item.id}
                  href={`/tutorials${query({ q, category: active ? "" : item.id, level, language })}`}
                  aria-current={active ? "true" : undefined}
                  className={
                    active
                      ? "card flex flex-col border-forest/50 bg-forest-mist/60 p-4 transition hover:shadow-lift"
                      : "card flex flex-col p-4 transition hover:border-gold/60 hover:shadow-lift"
                  }
                >
                  <span className="flex items-start justify-between gap-2">
                    <span className="font-display text-[16px] leading-snug text-charcoal">{item.label}</span>
                    <ArrowRightIcon className="mt-1 h-3.5 w-3.5 flex-none text-gold" />
                  </span>
                  <span className="mt-1.5 text-xs leading-relaxed text-muted">{item.blurb}</span>
                  <span className="mt-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7A5E33]">
                    {count} lesson{count === 1 ? "" : "s"}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        {!filtered ? (
          <>
            {videoReady.length > 0 ? (
              <section aria-labelledby="tutorial-video-ready" className="mb-10">
                <SectionHeading
                  eyebrow="Watch"
                  title="Lessons with video"
                  hint="Filmed walkthroughs you can play here or open on YouTube."
                />
                <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3" id="tutorial-video-ready">
                  {videoReady.slice(0, 6).map(renderCard)}
                </div>
              </section>
            ) : null}

            {summary.beginnerCards.length > 0 ? (
              <section aria-labelledby="tutorial-beginner" className="mb-10">
                <SectionHeading
                  eyebrow="Start here"
                  title="Beginner path"
                  hint="Beginner lessons in the recommended order: log in, set up your company, then build and price your first trip."
                />
                <div className="card divide-y divide-line/70" id="tutorial-beginner">
                  {summary.beginnerCards.map((tutorial) => (
                    <TutorialRow key={tutorial.id} tutorial={tutorial} access={accessFor(tutorial)} />
                  ))}
                </div>
              </section>
            ) : null}

            {summary.featuredCards.length > 0 ? (
              <section aria-labelledby="tutorial-featured" className="mb-10">
                <SectionHeading
                  eyebrow="Most watched workflows"
                  title="Featured lessons"
                  hint="The lessons our team points new operators to first."
                />
                <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3" id="tutorial-featured">
                  {summary.featuredCards.map(renderCard)}
                </div>
              </section>
            ) : null}
          </>
        ) : null}

        {/* Library */}
        <section aria-labelledby="tutorial-library" className="mb-10">
          <SectionHeading
            eyebrow={filtered ? "Results" : "Full library"}
            title={libraryHeading}
            hint={libraryHint}
            action={
              filtered ? (
                <Link href="/tutorials" className="btn-outline btn-sm">
                  All lessons
                </Link>
              ) : null
            }
          />
          {visible.length === 0 ? (
            <EmptyState
              title={q ? "No lessons match that search" : "No lessons in this selection"}
              description={
                q
                  ? "Try a different word — for example “quotation”, “deposit”, “template” or “share link” — or clear the filters to see all 45 lessons."
                  : "Another category, level or language may have what you need. Clear the filters to see the whole library."
              }
              action={
                <Link href="/tutorials" className="btn-primary btn-sm">
                  Clear filters
                </Link>
              }
            />
          ) : (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3" id="tutorial-library">
              {visible.map(renderCard)}
            </div>
          )}
        </section>

        {/* How the center works */}
        <section className="card mb-10 flex flex-col gap-3 p-5 sm:flex-row sm:items-start md:p-6" id="how-it-works">
          <span className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-gold-pale text-[#7A5E33]">
            <FileIcon className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-xl text-charcoal">Videos on YouTube, written guides here</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">
              Every lesson plays from YouTube in privacy-enhanced mode, and every lesson carries a written guide you can read
              without the video: what you will be able to do, the steps with the exact button names, a checklist, operator tips
              and the mistakes that cost money. Lessons still being filmed are labelled <strong>video coming soon</strong> rather
              than shown with a placeholder.
            </p>
            <p className="mt-2 flex items-start gap-2 text-xs leading-relaxed text-muted">
              <DownloadIcon className="mt-0.5 h-3.5 w-3.5 flex-none text-forest" />
              <span>
                Written guides download as branded PDFs. Download links are short-lived and tied to your account, but a copy you
                have already saved is an ordinary file on your device and cannot be revoked remotely.
              </span>
            </p>
          </div>
        </section>

        {/* Support */}
        <section className="card flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-display text-lg text-charcoal">Something not working as the lesson describes?</p>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">
              Tell us the lesson name and what you saw. Feature requests and gaps are logged against your workspace so the
              library keeps matching the real product.
            </p>
            <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-charcoal/80">
              {settings.contact.email ? (
                <li className="flex items-center gap-2">
                  <MailIcon className="h-4 w-4 flex-none text-forest" />
                  <a href={`mailto:${settings.contact.email}`} className="link-quiet">
                    {settings.contact.email}
                  </a>
                </li>
              ) : null}
              {settings.contact.phone ? (
                <li className="flex items-center gap-2">
                  <PhoneIcon className="h-4 w-4 flex-none text-forest" />
                  <a href={`tel:${settings.contact.phone.replace(/\s+/g, "")}`} className="link-quiet">
                    {settings.contact.phone}
                  </a>
                </li>
              ) : null}
              {settings.contact.hours ? <li className="text-muted">{settings.contact.hours}</li> : null}
            </ul>
          </div>
          <div className="flex flex-none flex-wrap gap-2">
            <Link href="/contact" className="btn-primary btn-sm">
              Contact our team
            </Link>
            <Link href="/help" className="btn-outline btn-sm">
              Help &amp; Training Center
            </Link>
          </div>
        </section>
      </div>
    </TutorialFrame>
  );
}
