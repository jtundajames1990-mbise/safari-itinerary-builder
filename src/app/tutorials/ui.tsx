/**
 * Server-rendered presentation pieces for the Tutorials & Learning Center.
 * Cards never render a player: the YouTube iframe only exists on a lesson page
 * after the learner presses play (see video-player.tsx).
 */
import Link from "next/link";
import clsx from "clsx";
import type { ReactNode } from "react";
import { formatDate } from "@/lib/format";
import {
  formatDuration,
  tutorialCategoryLabel,
  tutorialLevelLabel,
} from "@/lib/tutorial/catalog";
import type { GuideAccessView } from "@/lib/help/catalog";
import { tutorialBadgeLabel } from "@/lib/tutorial/access";
import type { TutorialCard } from "@/lib/tutorial/service";
import { CheckIcon, ClockIcon, DownloadIcon, FileIcon } from "@/components/public/icons";

export function badgeTone(access: GuideAccessView): string {
  if (access.allowed) {
    if (access.reason === "PREVIEW") return "border-gold/40 bg-gold-pale text-[#7A5E33]";
    return "border-forest/20 bg-forest-mist text-forest";
  }
  if (access.reason === "SUBSCRIPTION_INACTIVE" || access.reason === "PLAN_NOT_INCLUDED") {
    return "border-amber-200 bg-amber-50 text-amber-900";
  }
  return "border-line bg-white text-muted";
}

export function AccessBadge({ tutorial, access }: { tutorial: TutorialCard; access: GuideAccessView }) {
  return <span className={clsx("chip", badgeTone(access))}>{tutorialBadgeLabel(tutorial, access)}</span>;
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

/** 16:9 poster: the real YouTube thumbnail when configured, otherwise a branded panel. */
function Thumbnail({ tutorial }: { tutorial: TutorialCard }) {
  const href = `/tutorials/${tutorial.slug}`;
  if (tutorial.thumbnailUrl) {
    return (
      <Link href={href} className="relative block aspect-video overflow-hidden bg-ivory" aria-hidden="true" tabIndex={-1}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={tutorial.thumbnailUrl}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover transition duration-200 hover:scale-[1.02]"
        />
        <span className="absolute inset-0 flex items-center justify-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-ivory/90 shadow-lift">
            <svg viewBox="0 0 24 24" className="ml-0.5 h-5 w-5 text-forest" fill="currentColor" aria-hidden="true">
              <path d="M8 5.5v13l11-6.5-11-6.5z" />
            </svg>
          </span>
        </span>
        <span className="absolute bottom-2 right-2 rounded-full bg-charcoal/80 px-2 py-0.5 text-[10px] font-medium tabular text-ivory">
          {formatDuration(tutorial.durationMinutes)}
        </span>
      </Link>
    );
  }
  return (
    <Link
      href={href}
      aria-hidden="true"
      tabIndex={-1}
      className="relative flex aspect-video items-end overflow-hidden bg-forest px-4 pb-4"
    >
      <span className="absolute inset-0 opacity-[0.14]" aria-hidden="true">
        <svg viewBox="0 0 240 135" className="h-full w-full" fill="none" stroke="#F8F4EB" strokeWidth="1.2">
          <path d="M0 96c34-8 52-30 78-30s40 18 66 18 50-14 96-26" />
          <circle cx="182" cy="34" r="15" />
          <path d="M0 118h240" />
        </svg>
      </span>
      <span className="relative flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-gold-soft">
        <ClockIcon className="h-3.5 w-3.5" />
        Video coming soon
      </span>
    </Link>
  );
}

export function TutorialCardItem({
  tutorial,
  access,
  pdfHref,
  position,
}: {
  tutorial: TutorialCard;
  access: GuideAccessView;
  pdfHref: string | null;
  position?: number | null;
}) {
  const href = `/tutorials/${tutorial.slug}`;
  const locked = !access.allowed;
  const needsSignIn = access.reason === "LOGIN_REQUIRED";
  return (
    <article className="card flex h-full flex-col overflow-hidden transition hover:border-gold/60 hover:shadow-lift">
      <Thumbnail tutorial={tutorial} />
      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7A5E33]">
            {tutorialCategoryLabel(tutorial.category)}
          </span>
          <span className="chip border-line bg-white text-muted">{tutorialLevelLabel(tutorial.level)}</span>
          {typeof position === "number" && position > 0 ? (
            <span className="chip border-gold/30 bg-gold-pale/60 text-[#7A5E33]">Lesson {position}</span>
          ) : null}
          {tutorial.completed ? (
            <span className="chip border-forest/20 bg-forest text-ivory">
              <CheckIcon className="h-3 w-3" />
              Completed
            </span>
          ) : null}
          <AccessBadge tutorial={tutorial} access={access} />
        </div>
        <h3 className="mt-2 font-display text-lg leading-snug text-charcoal">
          <Link href={href} className="transition-colors hover:text-forest">
            {tutorial.title}
          </Link>
        </h3>
        <p className="mt-1.5 text-sm leading-relaxed text-muted">{tutorial.summary}</p>
        <p className="mt-3 flex flex-wrap gap-x-2.5 gap-y-1 text-[11px] text-muted">
          <span>{formatDuration(tutorial.durationMinutes)}</span>
          <span aria-hidden="true">·</span>
          <span>{tutorial.language}</span>
          {tutorial.hasWrittenGuide ? (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <FileIcon className="h-3 w-3" />
                Written guide
              </span>
            </>
          ) : null}
          <span aria-hidden="true">·</span>
          <span>Updated {formatDate(tutorial.updatedAt)}</span>
        </p>
        <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
          {needsSignIn ? (
            <Link href="/login" className="btn-primary btn-sm">
              Sign in to learn
            </Link>
          ) : (
            <Link href={href} className={clsx("btn-sm", locked ? "btn-outline" : "btn-primary")}>
              {locked ? "View access details" : tutorial.thumbnailUrl ? "Watch lesson" : "Open lesson"}
            </Link>
          )}
          {!locked && pdfHref ? (
            <a href={pdfHref} className="btn-outline btn-sm">
              <DownloadIcon className="h-3.5 w-3.5" />
              Written guide
            </a>
          ) : null}
        </div>
      </div>
    </article>
  );
}

/** Compact row used in "Continue Learning" and sequence lists. */
export function TutorialRow({ tutorial, access }: { tutorial: TutorialCard; access: GuideAccessView }) {
  return (
    <Link
      href={`/tutorials/${tutorial.slug}`}
      className="flex flex-col gap-2 p-4 transition hover:bg-ivory/70 sm:flex-row sm:items-center sm:justify-between md:px-5"
    >
      <span className="min-w-0">
        <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7A5E33]">
          {tutorialCategoryLabel(tutorial.category)} · {tutorialLevelLabel(tutorial.level)}
        </span>
        <span className="mt-0.5 block truncate font-display text-[16px] text-charcoal">{tutorial.title}</span>
      </span>
      <span className="flex flex-none flex-wrap items-center gap-2 text-[11px] text-muted">
        <AccessBadge tutorial={tutorial} access={access} />
        {tutorial.completed ? (
          <span className="chip border-forest/20 bg-forest text-ivory">
            <CheckIcon className="h-3 w-3" />
            Completed
          </span>
        ) : null}
        <span className="whitespace-nowrap">{formatDuration(tutorial.durationMinutes)}</span>
      </span>
    </Link>
  );
}
