import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import {
  accessBadgeLabel,
  helpCategoryLabel,
} from "@/lib/help/catalog";
import { evaluateHelpAccess, getHelpEntitlement } from "@/lib/help/access";
import {
  getGuideDetail,
  getGuideMeta,
  getHelpCenterSettings,
  getRelatedGuideCards,
  incrementGuideViews,
} from "@/lib/help/service";
import { getPlans } from "@/lib/subscription/plans";
import { CheckIcon, ChevronDownIcon, DownloadIcon, FileIcon, MailIcon, PhoneIcon } from "@/components/public/icons";
import { toggleGuideCompleteForm } from "../actions";
import { HelpFrame } from "../help-frame";
import { AccessBadge, GuideCard, SectionHeading, pdfHrefFor } from "../ui";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const detail = await getGuideMeta(slug).catch(() => null);
  if (!detail || detail.status !== "PUBLISHED") {
    return { title: "Help guide · Things To Do and Safaris Marketplace" };
  }
  return {
    title: `${detail.title} · Help & Training Center`,
    description: detail.summary,
  };
}

function anchorId(index: number): string {
  return `guide-section-${index + 1}`;
}

export default async function HelpGuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const session = await getSession();
  const userId = session?.id ?? null;

  const [meta, entitlement, settings, plans] = await Promise.all([
    getGuideMeta(slug, userId),
    getHelpEntitlement(),
    getHelpCenterSettings(),
    getPlans(),
  ]);
  if (!meta) notFound();

  const planNames = Object.fromEntries(plans.map((plan) => [plan.id, plan.name]));
  const access = evaluateHelpAccess(
    { status: meta.status, access: meta.access, planIds: meta.planIds },
    entitlement,
    { publicFreeGuides: settings.publicFreeGuides, planNames },
  );
  // The guide body, video URL and related slugs are only ever read for viewers
  // whose access was granted — locked pages never hold or serialize that content.
  const detail = access.allowed ? await getGuideDetail(slug, userId) : null;
  const guide = detail ?? meta;
  const allowed = Boolean(detail);
  const categoryLabel = helpCategoryLabel(guide.category);
  const latestUpdate = guide.updatedAt;

  if (detail && detail.status === "PUBLISHED") {
    await incrementGuideViews(detail.id);
  }

  const pdfHref = pdfHrefFor(guide.slug, access, userId);
  const pdfAvailable = Boolean(pdfHref) && detail !== null && (detail.hasUploadedPdf || detail.sectionCount > 0);
  const relatedGuides = detail ? await getRelatedGuideCards(detail.relatedSlugs, userId) : [];
  const body = detail?.body ?? null;
  const hasVideo = Boolean(detail?.video);
  const contact = settings.contact;
  const hasContact = Boolean(contact.email || contact.phone || contact.hours);

  return (
    <HelpFrame>
      <div>
        <Link href="/help" className="text-xs font-medium text-muted transition-colors hover:text-forest">
          ← Help &amp; Training Center
        </Link>

        {access.reason === "PREVIEW" ? (
          <div className="mt-4 rounded-xl border border-gold/40 bg-gold-pale/60 px-4 py-3 text-xs text-[#5C4522]">
            <p className="font-semibold uppercase tracking-wider">Admin preview</p>
            <p className="mt-1 leading-relaxed">
              {guide.status === "PUBLISHED" ? (
                <>
                  This guide is live. Your platform admin account can preview every guide even when your own workspace plan
                  does not include it — partners still see the normal access rules and download their own signed copy.{" "}
                </>
              ) : (
                <>
                  This guide is <strong>{guide.status.toLowerCase()}</strong> and is only visible to platform admins.
                  Partners cannot see or download it until it is published.{" "}
                </>
              )}
              <Link href={`/admin/help/${guide.id}`} className="font-medium underline underline-offset-2">
                Open in admin
              </Link>
              .
            </p>
          </div>
        ) : null}

        {allowed && guide.status === "PUBLISHED" && guide.access === "FREE" && access.reason === "PUBLIC_FREE" ? (
          <div className="mt-4 rounded-xl border border-line bg-ivory px-4 py-3 text-xs leading-relaxed text-muted">
            This free guide is open to everyone on this site.{" "}
            <Link href="/login" className="font-medium text-forest underline underline-offset-2">
              Sign in
            </Link>{" "}
            to track your progress and see guides included in your plan.
          </div>
        ) : null}

        {/* Guide header */}
        <header className="mt-4 border-b border-line pb-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="eyebrow-ink">{categoryLabel}</span>
            <AccessBadge guide={guide} access={access} />
            {guide.completed ? (
              <span className="chip border-forest/20 bg-forest text-ivory">
                <CheckIcon className="h-3 w-3" />
                Completed
              </span>
            ) : null}
            {hasVideo ? <span className="chip border-gold/30 bg-gold-pale/60 text-[#7A5E33]">Video tutorial</span> : null}
            {guide.hasUploadedPdf ? (
              <span className="chip border-line bg-white text-muted">Approved PDF manual</span>
            ) : null}
          </div>
          <h1 className="mt-3 max-w-3xl font-display text-3xl leading-tight text-charcoal md:text-4xl">{guide.title}</h1>
          <p className="mt-3 max-w-3xl text-[15px] leading-relaxed text-muted">{guide.summary}</p>

          <dl className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted">
            <div className="flex items-center gap-1.5">
              <dt className="font-semibold uppercase tracking-wider text-[#7A5E33]">Updated</dt>
              <dd>{formatDate(latestUpdate)}</dd>
            </div>
            <div className="flex items-center gap-1.5">
              <dt className="font-semibold uppercase tracking-wider text-[#7A5E33]">Reading time</dt>
              <dd>{guide.readingMinutes} min</dd>
            </div>
            <div className="flex items-center gap-1.5">
              <dt className="font-semibold uppercase tracking-wider text-[#7A5E33]">Language</dt>
              <dd>{guide.language}</dd>
            </div>
            <div className="flex items-center gap-1.5">
              <dt className="font-semibold uppercase tracking-wider text-[#7A5E33]">Version</dt>
              <dd>v{guide.version}</dd>
            </div>
          </dl>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            {allowed ? (
              pdfAvailable && pdfHref ? (
                <a href={pdfHref} className="btn-primary btn-sm">
                  <DownloadIcon className="h-3.5 w-3.5" />
                  Download PDF
                </a>
              ) : (
                <span className="chip border-line bg-white text-muted">PDF manual coming soon</span>
              )
            ) : null}
            {allowed && hasVideo ? (
              <a href="#video-tutorial" className="btn-outline btn-sm">
                Watch video tutorial
              </a>
            ) : null}
            {allowed && guide.status === "PUBLISHED" ? (
              <span className="text-xs text-muted">You are reading the online guide — always the latest version.</span>
            ) : null}
          </div>
        </header>

        {guide.thumbnailUrl ? (
          <div className="mt-6 overflow-hidden rounded-2xl border border-line bg-ivory">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={guide.thumbnailUrl} alt="" className="max-h-[320px] w-full object-cover" />
          </div>
        ) : null}

        {!detail || !allowed || !body ? (
          <section className="card mt-6 p-6 md:p-8" aria-labelledby="guide-access-heading">
            <p className="eyebrow-ink">Access status</p>
            <h2 id="guide-access-heading" className="mt-2 font-display text-2xl text-charcoal">
              {accessBadgeLabel(guide, access)}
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
                  <Link href="/help" className="btn-outline btn-sm">
                    Browse available guides
                  </Link>
                </>
              )}
            </div>
            {access.reason === "PLAN_NOT_INCLUDED" || access.reason === "SUBSCRIPTION_INACTIVE" ? (
              <p className="mt-4 text-xs leading-relaxed text-muted">
                Free guides and guides included in your current plan stay available in the{" "}
                <Link href="/help" className="font-medium text-forest underline underline-offset-2">
                  Help &amp; Training Center
                </Link>
                . If you already downloaded this guide&apos;s PDF earlier, that copy is saved on your device and cannot be
                revoked remotely.
              </p>
            ) : null}
          </section>
        ) : (
          <div className="mt-8 grid gap-8 lg:grid-cols-[230px_minmax(0,1fr)]">
            {/* Table of contents */}
            <aside className="lg:sticky lg:top-6 lg:self-start">
              <details className="card p-4 lg:hidden" open>
                <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold text-charcoal">
                  On this page
                  <ChevronDownIcon className="h-4 w-4 text-muted" />
                </summary>
                <TocList sections={body.sections} faqCount={body.faqs.length} hasVideo={hasVideo} />
              </details>
              <nav className="card hidden p-4 lg:block" aria-label="On this page">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7A5E33]">On this page</p>
                <TocList sections={body.sections} faqCount={body.faqs.length} hasVideo={hasVideo} />
              </nav>
            </aside>

            <article className="min-w-0 space-y-6" id="guide-content">
              {detail.bodyInvalid ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-900">
                  This guide&apos;s structured content could not be read, so the sections below may be incomplete. An
                  administrator can fix it in the admin editor.
                </div>
              ) : null}

              {body.sections.length === 0 ? (
                <div className="card p-6 text-sm text-muted">
                  This guide does not have written sections yet.{" "}
                  {detail.hasUploadedPdf ? "Use Download PDF above for the approved PDF manual." : "Check back soon."}
                </div>
              ) : null}

              {body.sections.map((section, index) => (
                <section
                  key={section.id}
                  id={anchorId(index)}
                  className="card scroll-mt-6 p-5 md:p-6"
                  aria-labelledby={`${anchorId(index)}-heading`}
                >
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-7 w-7 flex-none items-center justify-center rounded-full bg-forest font-display text-sm text-ivory">
                      {index + 1}
                    </span>
                    <h2
                      id={`${anchorId(index)}-heading`}
                      className="font-display text-2xl leading-snug text-charcoal"
                    >
                      {section.heading}
                    </h2>
                  </div>

                  <div className="mt-4 space-y-3 pl-0 md:pl-10">
                    {section.paragraphs.map((paragraph, pIndex) => (
                      <p key={pIndex} className="text-[15px] leading-relaxed text-charcoal/85">
                        {paragraph}
                      </p>
                    ))}

                    {section.steps.length > 0 ? (
                      <div>
                        <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7A5E33]">
                          Step by step
                        </p>
                        <ol className="mt-3 space-y-3">
                          {section.steps.map((step, sIndex) => (
                            <li key={sIndex} className="flex gap-3">
                              <span className="mt-0.5 flex h-6 w-6 flex-none items-center justify-center rounded-full border border-gold/40 bg-gold-pale/60 text-xs font-semibold text-[#7A5E33]">
                                {sIndex + 1}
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
                      </div>
                    ) : null}

                    {section.checklist.length > 0 ? (
                      <div>
                        <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7A5E33]">
                          Checklist
                        </p>
                        <ul className="mt-2.5 space-y-2">
                          {section.checklist.map((item, cIndex) => (
                            <li key={cIndex} className="flex items-start gap-2.5 text-sm leading-relaxed text-charcoal/85">
                              <CheckIcon className="mt-0.5 h-4 w-4 flex-none text-forest" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null}

                    {section.example ? (
                      <div className="rounded-xl border border-line bg-ivory/80 p-4">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7A5E33]">
                          {section.example.title}
                        </p>
                        <div className="mt-2.5 space-y-1.5 overflow-x-auto">
                          {section.example.lines.map((line, lIndex) => (
                            <p key={lIndex} className="whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-charcoal/85">
                              {line}
                            </p>
                          ))}
                        </div>
                      </div>
                    ) : null}

                    {section.troubleshooting.length > 0 ? (
                      <div className="rounded-xl border border-line bg-white">
                        <p className="border-b border-line px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7A5E33]">
                          Troubleshooting
                        </p>
                        <ul className="divide-y divide-line/70">
                          {section.troubleshooting.map((entry, tIndex) => (
                            <li key={tIndex} className="px-4 py-3">
                              <p className="text-sm font-semibold leading-snug text-charcoal">{entry.problem}</p>
                              <p className="mt-1 text-sm leading-relaxed text-muted">{entry.fix}</p>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null}

                    {section.note ? (
                      <div className="rounded-r-xl border-l-2 border-gold bg-ivory/70 py-3 pl-4 pr-4">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-forest">Good to know</p>
                        <p className="mt-1 text-sm leading-relaxed text-forest">{section.note}</p>
                      </div>
                    ) : null}
                  </div>
                </section>
              ))}

              {hasVideo && detail.video ? (
                <section id="video-tutorial" className="card scroll-mt-6 overflow-hidden" aria-labelledby="video-heading">
                  <div className="border-b border-line px-5 py-4">
                    <p className="eyebrow-ink">Video tutorial</p>
                    <h2 id="video-heading" className="mt-1 font-display text-xl text-charcoal">
                      {detail.video.title}
                    </h2>
                  </div>
                  <div className="aspect-video w-full bg-charcoal">
                    <iframe
                      src={detail.video.embedUrl}
                      title={detail.video.title}
                      className="h-full w-full"
                      loading="lazy"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      referrerPolicy="strict-origin-when-cross-origin"
                    />
                  </div>
                  <p className="px-5 py-3 text-xs leading-relaxed text-muted">
                    The video loads from {detail.video.provider === "youtube" ? "YouTube (privacy-enhanced, no-cookie mode)" : "Vimeo"} only
                    when you open this guide. Prefer reading? Every step is written out above and in the PDF manual.
                  </p>
                </section>
              ) : null}

              {body.faqs.length > 0 ? (
                <section className="card scroll-mt-6 p-5 md:p-6" aria-labelledby="guide-faq-heading">
                  <p className="eyebrow-ink">FAQ</p>
                  <h2 id="guide-faq-heading" className="mt-1 font-display text-2xl text-charcoal">
                    Frequently asked questions
                  </h2>
                  <div className="mt-4 space-y-2">
                    {body.faqs.map((item, fIndex) => (
                      <details key={fIndex} className="faq-item overflow-hidden rounded-xl border border-line bg-white">
                        <summary className="flex cursor-pointer items-center justify-between gap-4 px-4 py-3">
                          <h3 className="font-display text-[16px] leading-snug text-charcoal">{item.question}</h3>
                          <ChevronDownIcon className="faq-chevron h-4 w-4 flex-none text-muted transition-transform" />
                        </summary>
                        <p className="border-t border-line/70 px-4 py-3 text-sm leading-relaxed text-charcoal/80">
                          {item.answer}
                        </p>
                      </details>
                    ))}
                  </div>
                </section>
              ) : null}

              {body.supportNote ? (
                <div className="rounded-r-xl border-l-2 border-gold bg-ivory/70 py-3 pl-4 pr-4">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-forest">Support note</p>
                  <p className="mt-1 text-sm leading-relaxed text-forest">{body.supportNote}</p>
                </div>
              ) : null}

              {/* Progress */}
              {detail.status === "PUBLISHED" ? (
                session ? (
                  <form
                    action={toggleGuideCompleteForm.bind(null, detail.id)}
                    className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="font-display text-lg text-charcoal">
                        {detail.completed ? "Completed — well done" : "Finished this guide?"}
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-muted">
                        {detail.completed
                          ? "This guide is marked as completed in your progress. You can undo this at any time."
                          : "Mark it as completed to track your progress in the Help & Training Center."}
                      </p>
                    </div>
                    <button type="submit" className={detail.completed ? "btn-outline btn-sm flex-none" : "btn-primary btn-sm flex-none"}>
                      {detail.completed ? "Mark as not completed" : "Mark as completed"}
                    </button>
                  </form>
                ) : (
                  <div className="card flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm text-muted">
                      Sign in to mark this guide as completed and track your learning progress.
                    </p>
                    <Link href="/login" className="btn-primary btn-sm flex-none">
                      Sign in
                    </Link>
                  </div>
                )
              ) : null}

              {/* Download note + contact */}
              <div className="card flex flex-col gap-3 p-5 sm:flex-row sm:items-start">
                <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-gold-pale text-[#7A5E33]">
                  <FileIcon className="h-4 w-4" />
                </span>
                <div className="text-xs leading-relaxed text-muted">
                  <p className="font-medium text-charcoal">About the PDF manual</p>
                  <p className="mt-1">
                    {detail.hasUploadedPdf
                      ? "This guide's manual is an approved PDF uploaded by our team. "
                      : "The PDF is generated from this page's content, branded for Things To Do and Safaris, and shows the version and last-updated date. "}
                    Download links expire after a short window for security — reopen this page for a fresh link. Downloaded
                    copies are saved to your device as ordinary files and cannot be revoked remotely; they stay readable even
                    if your subscription later changes.
                  </p>
                </div>
              </div>

              {hasContact ? (
                <div className="card flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-display text-lg text-charcoal">Still stuck?</p>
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
                  </div>
                  <Link href="/contact" className="btn-outline btn-sm flex-none">
                    Contact our team
                  </Link>
                </div>
              ) : (
                <div className="card flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-muted">Need help with something in this guide? Send our team a message.</p>
                  <Link href="/contact" className="btn-outline btn-sm flex-none">
                    Contact our team
                  </Link>
                </div>
              )}
            </article>
          </div>
        )}

        {allowed && relatedGuides.length > 0 ? (
          <section className="mt-12" aria-labelledby="related-guides">
            <SectionHeading eyebrow="Keep learning" title="Related guides" />
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3" id="related-guides">
              {relatedGuides.map((related) => {
                const relatedAccess = evaluateHelpAccess(
                  { status: related.status, access: related.access, planIds: related.planIds },
                  entitlement,
                  { publicFreeGuides: settings.publicFreeGuides, planNames },
                );
                return (
                  <GuideCard
                    key={related.id}
                    guide={related}
                    access={relatedAccess}
                    pdfHref={pdfHrefFor(related.slug, relatedAccess, userId)}
                  />
                );
              })}
            </div>
          </section>
        ) : null}

        <p className="mt-10 text-[11px] text-muted">
          Guide v{guide.version} · Last updated {formatDate(latestUpdate)}
          {guide.publishedAt ? ` · Published ${formatDate(guide.publishedAt)}` : ""}
        </p>
      </div>
    </HelpFrame>
  );
}

function TocList({
  sections,
  faqCount,
  hasVideo,
}: {
  sections: { id: string; heading: string }[];
  faqCount: number;
  hasVideo: boolean;
}) {
  return (
    <ol className="mt-3 space-y-1.5 text-sm">
      {sections.map((section, index) => (
        <li key={section.id}>
          <a href={`#${anchorId(index)}`} className="flex gap-2 rounded-md px-1.5 py-1 text-charcoal/80 transition-colors hover:bg-forest-mist hover:text-forest">
            <span className="w-4 flex-none text-[11px] font-semibold text-[#7A5E33]">{index + 1}</span>
            <span className="leading-snug">{section.heading}</span>
          </a>
        </li>
      ))}
      {faqCount > 0 ? (
        <li>
          <a href="#guide-content" className="flex gap-2 rounded-md px-1.5 py-1 text-charcoal/80 transition-colors hover:bg-forest-mist hover:text-forest">
            <span className="w-4 flex-none text-[11px] font-semibold text-[#7A5E33]">•</span>
            <span className="leading-snug">Frequently asked questions</span>
          </a>
        </li>
      ) : null}
      {hasVideo ? (
        <li>
          <a href="#video-tutorial" className="flex gap-2 rounded-md px-1.5 py-1 text-charcoal/80 transition-colors hover:bg-forest-mist hover:text-forest">
            <span className="w-4 flex-none text-[11px] font-semibold text-[#7A5E33]">•</span>
            <span className="leading-snug">Video tutorial</span>
          </a>
        </li>
      ) : null}
    </ol>
  );
}
