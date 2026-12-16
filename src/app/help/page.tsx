import type { Metadata } from "next";
import Link from "next/link";
import { getSession } from "@/lib/auth";
import { getPaymentMethods } from "@/lib/subscription/config";
import { getPlans } from "@/lib/subscription/plans";
import { pricingFaq } from "@/lib/subscription/content";
import { formatDate } from "@/lib/format";
import {
  HELP_CATEGORIES,
  helpCategoryLabel,
  isHelpCategory,
  type GuideAccessView,
} from "@/lib/help/catalog";
import { evaluateHelpAccess, getHelpEntitlement } from "@/lib/help/access";
import { getHelpCenterSettings, getHelpHomeData, type HelpGuideCard } from "@/lib/help/service";
import {
  ArrowRightIcon,
  CheckIcon,
  ChevronDownIcon,
  DownloadIcon,
  FileIcon,
  MailIcon,
  PhoneIcon,
} from "@/components/public/icons";
import { EmptyState } from "@/components/ui";
import { HelpFrame } from "./help-frame";
import { AccessBadge, GuideCard, SectionHeading, pdfHrefFor } from "./ui";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Help & Training Center · Things To Do and Safaris Marketplace",
  description:
    "Step-by-step guides, video tutorials and downloadable PDF manuals for tourism professionals using Things To Do and Safaris Marketplace.",
};

const PARTNER_RESOURCES = [
  {
    title: "Getting started",
    links: [
      { href: "/onboarding", label: "Start partner registration" },
      { href: "/pricing#how-it-works", label: "How it works — five steps" },
      { href: "/pricing#categories", label: "Plans by provider category" },
    ],
  },
  {
    title: "Plans & billing",
    links: [
      { href: "/pricing", label: "Plans & pricing" },
      { href: "/pricing#compare", label: "Compare plans in detail" },
      { href: "/policies/refund", label: "Refund policy" },
    ],
  },
  {
    title: "Verification & trust",
    links: [
      { href: "/policies/verification", label: "Verification policy" },
      { href: "/policies/terms", label: "Terms of service" },
      { href: "/policies/privacy", label: "Privacy policy" },
    ],
  },
];

function buildQuery(parts: { q?: string; category?: string }): string {
  const params = new URLSearchParams();
  if (parts.q) params.set("q", parts.q);
  if (parts.category) params.set("category", parts.category);
  const text = params.toString();
  return text ? `?${text}` : "";
}

export default async function HelpCenterPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string }>;
}) {
  const params = await searchParams;
  const q = (params.q ?? "").trim().slice(0, 100);
  const category = isHelpCategory(params.category) ? params.category : "";
  const filtered = Boolean(q || category);

  const session = await getSession();
  const userId = session?.id ?? null;
  const [home, entitlement, settings, plans] = await Promise.all([
    getHelpHomeData(userId, q),
    getHelpEntitlement(),
    getHelpCenterSettings(),
    getPlans(),
  ]);
  const planNames = Object.fromEntries(plans.map((plan) => [plan.id, plan.name]));
  const paymentMethods = getPaymentMethods();
  const faqs = pricingFaq({
    card: paymentMethods.some((method) => method.id === "stripe"),
    bank: paymentMethods.some((method) => method.id === "bank_transfer"),
    contactEmail: settings.contact.email,
  });

  const accessCache = new Map<string, GuideAccessView>();
  const accessFor = (guide: HelpGuideCard): GuideAccessView => {
    const cached = accessCache.get(guide.id);
    if (cached) return cached;
    const computed = evaluateHelpAccess(
      { status: guide.status, access: guide.access, planIds: guide.planIds },
      entitlement,
      { publicFreeGuides: settings.publicFreeGuides, planNames },
    );
    accessCache.set(guide.id, computed);
    return computed;
  };
  const renderCard = (guide: HelpGuideCard) => {
    const access = accessFor(guide);
    return (
      <GuideCard
        key={guide.id}
        guide={guide}
        access={access}
        pdfHref={pdfHrefFor(guide.slug, access, userId)}
      />
    );
  };

  const visibleGuides = category ? home.guides.filter((guide) => guide.category === category) : home.guides;
  const videoGuides = home.guides.filter((guide) => Boolean(guide.video));
  const progressPct = home.totalCount > 0 ? Math.round((home.completedCount / home.totalCount) * 100) : 0;

  const libraryHeading = q
    ? `Search results for “${q}”`
    : category
      ? helpCategoryLabel(category)
      : "Guide library";
  const libraryEyebrow = q ? "Search" : category ? "Category" : "Full library";
  const libraryHint = q
    ? `${visibleGuides.length} guide${visibleGuides.length === 1 ? "" : "s"} match your search${category ? ` in ${helpCategoryLabel(category)}` : ""}.`
    : category
      ? HELP_CATEGORIES.find((item) => item.id === category)?.description
      : "Every published guide, with its access status for your account.";

  return (
    <HelpFrame>
      <div>
        <div className="mb-8">
          <p className="eyebrow-ink">Help &amp; Training Center</p>
          <div className="mt-2 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="font-display text-3xl leading-tight text-charcoal md:text-4xl">
                Guides, manuals and training for your workspace
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
                Step-by-step guides for every part of the Safari Itinerary Builder, written against the screens you actually
                use. Each guide shows whether your plan includes it, tracks your progress and downloads as a branded PDF manual.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {session ? (
                <>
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
                  <Link href="/subscription" className="btn-outline btn-sm">
                    Manage subscription
                  </Link>
                </>
              ) : (
                <Link href="/login" className="btn-primary btn-sm">
                  Sign in
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Search */}
        <form method="get" action="/help" className="card mb-6 p-4 md:p-5" role="search">
          <label htmlFor="help-search" className="label">
            Search tutorials, features and FAQs
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id="help-search"
              className="input flex-1"
              name="q"
              type="search"
              defaultValue={q}
              placeholder="e.g. share link, markup, deposit, staff accounts"
              maxLength={100}
            />
            {category ? <input type="hidden" name="category" value={category} /> : null}
            <button type="submit" className="btn-primary flex-none">
              Search
            </button>
            {filtered ? (
              <Link href="/help" className="btn-ghost flex-none">
                Clear
              </Link>
            ) : null}
          </div>
        </form>

        {/* Account / progress strip */}
        {session ? (
          <div className="card mb-8 p-5">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="min-w-0">
                <p className="font-display text-lg text-charcoal">Your learning progress</p>
                <p className="mt-1 text-sm text-muted">
                  {home.completedCount} of {home.totalCount} guide{home.totalCount === 1 ? "" : "s"} marked as complete.
                  Open any guide and select “Mark as completed” to keep your place.
                </p>
                {entitlement.lapsed ? (
                  <p className="mt-2 text-xs leading-relaxed text-amber-900">
                    Your subscription is no longer active, so your workspace has {entitlement.planName ?? "Starter"} access.
                    Guides included in Starter and all free guides stay available.{" "}
                    <Link href="/subscription" className="font-medium underline underline-offset-2">
                      Renew under Subscription
                    </Link>
                    .
                  </p>
                ) : (
                  <p className="mt-2 text-xs leading-relaxed text-muted">
                    Plan guides unlock automatically from your active subscription — nothing needs to be entered here.
                  </p>
                )}
              </div>
              <div className="w-full flex-none md:w-64">
                <div className="flex items-center justify-between text-[11px] font-medium text-muted">
                  <span>Completed</span>
                  <span className="tabular">
                    {home.completedCount}/{home.totalCount} · {progressPct}%
                  </span>
                </div>
                <div className="usage-track mt-2">
                  <div
                    className="usage-fill"
                    style={{ width: `${Math.max(progressPct, home.completedCount > 0 ? 6 : 0)}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="card mb-8 flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-display text-lg text-charcoal">Sign in to unlock plan guides and track progress</p>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                {settings.publicFreeGuides
                  ? "Free guides can be opened and downloaded without an account. Sign in to see which guides your plan includes, track completed tutorials and download plan PDF manuals."
                  : "Guides are available to registered partners. Sign in to read free guides, see which guides your plan includes, download PDF manuals and track your progress."}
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
          </div>
        )}

        {/* Categories */}
        <section aria-labelledby="help-categories" className="mb-10">
          <SectionHeading
            eyebrow="Browse"
            title="Browse guides by category"
            hint="Seven categories that follow the workspace: planning, pricing, suppliers and reusable content, proposals, settings and bookings."
          />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" id="help-categories">
            {HELP_CATEGORIES.map((item) => {
              const count = home.categoryCounts[item.id] ?? 0;
              const active = category === item.id;
              return (
                <Link
                  key={item.id}
                  href={`/help${buildQuery({ q, category: active ? "" : item.id })}`}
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
                  <span className="mt-1.5 text-xs leading-relaxed text-muted">{item.description}</span>
                  <span className="mt-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7A5E33]">
                    {count} guide{count === 1 ? "" : "s"}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        {!filtered ? (
          <>
            {/* Featured */}
            {home.featured.length > 0 ? (
              <section aria-labelledby="help-featured" className="mb-10">
                <SectionHeading
                  eyebrow="Start here"
                  title="Featured tutorials"
                  hint="The guides our team points new and returning partners to first."
                />
                <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3" id="help-featured">
                  {home.featured.map(renderCard)}
                </div>
              </section>
            ) : null}

            {/* Recently updated */}
            {home.recent.length > 0 ? (
              <section aria-labelledby="help-recent" className="mb-10">
                <SectionHeading eyebrow="Fresh" title="Recently updated guides" />
                <div className="card divide-y divide-line/70" id="help-recent">
                  {home.recent.map((guide) => {
                    const access = accessFor(guide);
                    return (
                      <Link
                        key={guide.id}
                        href={`/help/${guide.slug}`}
                        className="flex flex-col gap-2 p-4 transition hover:bg-ivory/70 sm:flex-row sm:items-center sm:justify-between md:px-5"
                      >
                        <span className="min-w-0">
                          <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7A5E33]">
                            {helpCategoryLabel(guide.category)}
                          </span>
                          <span className="mt-0.5 block truncate font-display text-[16px] text-charcoal">{guide.title}</span>
                        </span>
                        <span className="flex flex-none flex-wrap items-center gap-2 text-[11px] text-muted">
                          <AccessBadge guide={guide} access={access} />
                          {guide.completed ? (
                            <span className="chip border-forest/20 bg-forest text-ivory">
                              <CheckIcon className="h-3 w-3" />
                              Completed
                            </span>
                          ) : null}
                          <span className="whitespace-nowrap">Updated {formatDate(guide.updatedAt)}</span>
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </section>
            ) : null}

            {/* Video tutorials (only when at least one guide carries an approved video embed) */}
            {videoGuides.length > 0 ? (
              <section aria-labelledby="help-videos" className="mb-10">
                <SectionHeading
                  eyebrow="Watch"
                  title="Video tutorials"
                  hint="Guides that include a short video walkthrough. Open the guide to play it online."
                />
                <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3" id="help-videos">
                  {videoGuides.map(renderCard)}
                </div>
              </section>
            ) : null}
          </>
        ) : null}

        {/* Library / results */}
        <section aria-labelledby="help-library" className="mb-10">
          <SectionHeading
            eyebrow={libraryEyebrow}
            title={libraryHeading}
            hint={libraryHint}
            action={
              filtered ? (
                <Link href="/help" className="btn-outline btn-sm">
                  All guides
                </Link>
              ) : null
            }
          />
          {visibleGuides.length === 0 ? (
            <EmptyState
              title={q ? "No guides match that search" : "No guides in this category yet"}
              description={
                q
                  ? "Try a different keyword — for example “proposal”, “deposit”, “template” or “library” — or clear the filters to see every guide."
                  : "New guides are added as features ship. Browse the other categories or search all guides."
              }
              action={
                <Link href="/help" className="btn-primary btn-sm">
                  Clear filters
                </Link>
              }
            />
          ) : (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3" id="help-library">
              {visibleGuides.map(renderCard)}
            </div>
          )}
        </section>

        {/* PDF manuals note */}
        <section className="card mb-10 flex flex-col gap-3 p-5 sm:flex-row sm:items-start md:p-6" id="pdf-manuals">
          <span className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-gold-pale text-[#7A5E33]">
            <FileIcon className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-xl text-charcoal">Downloadable PDF manuals</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">
              Every published guide has a <strong className="font-medium text-charcoal">Download PDF</strong> button on its
              page, and on its card when your plan includes it. PDFs carry the guide title and category, version and
              last-updated date, a table of contents for longer guides, step-by-step instructions, examples from the
              interface, troubleshooting, FAQs, related guides, our branding and page numbers. Some guides may instead offer
              an administrator-approved PDF manual.
            </p>
            <p className="mt-2 flex items-start gap-2 text-xs leading-relaxed text-muted">
              <DownloadIcon className="mt-0.5 h-3.5 w-3.5 flex-none text-forest" />
              <span>
                Downloaded copies are saved to your device as ordinary files and cannot be revoked remotely — they remain
                readable even if your subscription later changes. Download links themselves expire after a short window for
                security; reopen the guide for a fresh link.
              </span>
            </p>
          </div>
        </section>

        {/* Common questions + contact + resources */}
        <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr]">
          <div>
            <p className="eyebrow-ink">Common questions</p>
            <h2 className="mt-2 font-display text-3xl leading-tight text-charcoal">Answers before you ask.</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              The questions partners ask most about registration, plans and payments.
            </p>

            <div className="card mt-6 p-5">
              <p className="font-display text-lg text-charcoal">Talk to our team</p>
              <ul className="mt-3 space-y-2 text-sm text-charcoal/80">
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
                {!settings.contact.email && !settings.contact.phone ? (
                  <li className="text-muted">Send us a message and we will reply by email.</li>
                ) : null}
              </ul>
              <Link href="/contact" className="btn-primary mt-4 w-full">
                Contact our team
              </Link>
            </div>

            <div className="card mt-5 p-5">
              <p className="font-display text-lg text-charcoal">Partner resources</p>
              <div className="mt-3 space-y-4">
                {PARTNER_RESOURCES.map((group) => (
                  <div key={group.title}>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7A5E33]">{group.title}</p>
                    <ul className="mt-1.5 space-y-1.5 text-sm">
                      {group.links.map((link) => (
                        <li key={link.href}>
                          <Link
                            href={link.href}
                            className="inline-flex items-start gap-2 font-medium text-forest hover:underline underline-offset-4"
                          >
                            <ArrowRightIcon className="mt-0.5 h-3.5 w-3.5 flex-none" />
                            {link.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {faqs.map((item) => (
              <details key={item.id} className="faq-item card overflow-hidden">
                <summary className="flex cursor-pointer items-center justify-between gap-4 px-5 py-4">
                  <h3 className="font-display text-[17px] leading-snug text-charcoal">{item.question}</h3>
                  <ChevronDownIcon className="faq-chevron h-4 w-4 flex-none text-muted transition-transform" />
                </summary>
                <p className="border-t border-line/70 px-5 py-4 text-sm leading-relaxed text-charcoal/80">{item.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </HelpFrame>
  );
}
