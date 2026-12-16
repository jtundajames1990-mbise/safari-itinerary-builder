/**
 * Server-rendered presentation pieces shared by the Help & Training Center pages.
 */
import Link from "next/link";
import clsx from "clsx";
import type { ReactNode } from "react";
import { formatDate } from "@/lib/format";
import {
  HELP_DOWNLOAD_TTL_SECONDS,
  accessBadgeLabel,
  helpCategoryLabel,
  type GuideAccessView,
} from "@/lib/help/catalog";
import { createHelpDownloadToken, helpDownloadUrl } from "@/lib/help/tokens";
import type { HelpGuideCard } from "@/lib/help/service";
import { CheckIcon, DownloadIcon } from "@/components/public/icons";

export function badgeTone(guide: { access: string }, access: GuideAccessView): string {
  if (access.allowed) {
    if (access.reason === "PREVIEW") return "border-gold/40 bg-gold-pale text-[#7A5E33]";
    return "border-forest/20 bg-forest-mist text-forest";
  }
  if (access.reason === "SUBSCRIPTION_INACTIVE" || access.reason === "PLAN_NOT_INCLUDED") {
    return "border-amber-200 bg-amber-50 text-amber-900";
  }
  return "border-line bg-white text-muted";
}

export function AccessBadge({
  guide,
  access,
  className,
}: {
  guide: { access: string; status?: string };
  access: GuideAccessView;
  className?: string;
}) {
  return (
    <span className={clsx("chip", badgeTone(guide, access), className)}>{accessBadgeLabel(guide, access)}</span>
  );
}

/** Builds a short-lived signed download URL for an allowed viewer, or null when locked. */
export function pdfHrefFor(slug: string, access: GuideAccessView, userId: string | null): string | null {
  if (!access.allowed) return null;
  const uid = userId ?? "anon";
  const claims = createHelpDownloadToken({ slug, uid, ttlSeconds: HELP_DOWNLOAD_TTL_SECONDS });
  return helpDownloadUrl(slug, claims, uid);
}

export function GuideCard({
  guide,
  access,
  pdfHref,
}: {
  guide: HelpGuideCard;
  access: GuideAccessView;
  pdfHref: string | null;
}) {
  const href = `/help/${guide.slug}`;
  const locked = !access.allowed;
  const needsSignIn = access.reason === "LOGIN_REQUIRED";
  return (
    <article className="card flex h-full flex-col overflow-hidden transition hover:border-gold/60 hover:shadow-lift">
      {guide.thumbnailUrl ? (
        <Link href={href} className="block aspect-[16/9] overflow-hidden bg-ivory" aria-hidden="true" tabIndex={-1}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={guide.thumbnailUrl} alt="" className="h-full w-full object-cover" loading="lazy" />
        </Link>
      ) : null}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7A5E33]">
            {helpCategoryLabel(guide.category)}
          </span>
          <AccessBadge guide={guide} access={access} />
          {guide.completed ? (
            <span className="chip border-forest/20 bg-forest text-ivory">
              <CheckIcon className="h-3 w-3" />
              Completed
            </span>
          ) : null}
          {guide.video ? <span className="chip border-gold/30 bg-gold-pale/60 text-[#7A5E33]">Video</span> : null}
        </div>
        <h3 className="mt-2 font-display text-lg leading-snug text-charcoal">
          <Link href={href} className="transition-colors hover:text-forest">
            {guide.title}
          </Link>
        </h3>
        <p className="mt-1.5 text-sm leading-relaxed text-muted">{guide.summary}</p>
        <p className="mt-3 flex flex-wrap gap-x-2.5 gap-y-1 text-[11px] text-muted">
          <span>{guide.readingMinutes} min read</span>
          <span aria-hidden="true">·</span>
          <span>{guide.language}</span>
          <span aria-hidden="true">·</span>
          <span>Updated {formatDate(guide.updatedAt)}</span>
          <span aria-hidden="true">·</span>
          <span>v{guide.version}</span>
        </p>
        <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
          {needsSignIn ? (
            <Link href="/login" className="btn-primary btn-sm">
              Sign in to access
            </Link>
          ) : (
            <Link href={href} className={clsx("btn-sm", locked ? "btn-outline" : "btn-primary")}>
              {locked ? "View access details" : "Open guide"}
            </Link>
          )}
          {!locked && pdfHref ? (
            <a href={pdfHref} className="btn-outline btn-sm">
              <DownloadIcon className="h-3.5 w-3.5" />
              Download PDF
            </a>
          ) : null}
          {locked ? (
            <span className="text-[11px] text-muted">{access.reason === "NOT_PUBLISHED" ? "Not published" : "Included with selected plans"}</span>
          ) : null}
        </div>
      </div>
    </article>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  hint,
  action,
}: {
  eyebrow?: string;
  title: string;
  hint?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow ? <p className="eyebrow-ink mb-1">{eyebrow}</p> : null}
        <h2 className="font-display text-2xl leading-tight text-charcoal">{title}</h2>
        {hint ? <p className="mt-1 max-w-2xl text-sm text-muted">{hint}</p> : null}
      </div>
      {action ? <div className="flex flex-none items-center gap-2">{action}</div> : null}
    </div>
  );
}
