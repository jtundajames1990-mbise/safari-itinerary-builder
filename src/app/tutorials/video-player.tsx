"use client";

/**
 * Click-to-play YouTube player. Nothing is requested from YouTube until the
 * learner presses play, so the lesson page stays fast and sets no YouTube cookie
 * beforehand. The embed host is always youtube-nocookie.com and the id is
 * validated server-side before this component is rendered.
 */
import { useState } from "react";
import { youTubeEmbedUrl, youTubeThumbnailUrl, youTubeWatchUrl } from "@/lib/tutorial/catalog";
import { AlertIcon, ClockIcon } from "@/components/public/icons";

export function TutorialPlayer({
  videoId,
  title,
  durationMinutes,
}: {
  videoId: string;
  title: string;
  durationMinutes: number;
}) {
  const [playing, setPlaying] = useState(false);
  const [posterFailed, setPosterFailed] = useState(false);

  if (playing) {
    return (
      <div className="aspect-video w-full overflow-hidden rounded-2xl bg-charcoal">
        <iframe
          src={`${youTubeEmbedUrl(videoId)}&autoplay=1`}
          title={title}
          className="h-full w-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-charcoal">
      <button
        type="button"
        onClick={() => setPlaying(true)}
        className="group relative block aspect-video w-full"
        aria-label={`Play video: ${title}`}
      >
        {!posterFailed ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={youTubeThumbnailUrl(videoId)}
            alt=""
            className="h-full w-full object-cover opacity-90 transition group-hover:opacity-100"
            loading="lazy"
            onError={() => setPosterFailed(true)}
          />
        ) : (
          <span className="flex h-full w-full items-center justify-center px-6 text-center text-sm text-ivory/80">
            The thumbnail could not be loaded from YouTube. Press play to try the video.
          </span>
        )}
        <span className="absolute inset-0 flex items-center justify-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-ivory/95 shadow-lift transition group-hover:scale-105">
            <svg viewBox="0 0 24 24" className="ml-1 h-7 w-7 text-forest" fill="currentColor" aria-hidden="true">
              <path d="M8 5.5v13l11-6.5-11-6.5z" />
            </svg>
          </span>
        </span>
        <span className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded-full bg-charcoal/80 px-2.5 py-1 text-[11px] font-medium text-ivory">
          <ClockIcon className="h-3 w-3" />
          ~{durationMinutes} min
        </span>
      </button>
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white px-4 py-3">
        <p className="text-xs leading-relaxed text-muted">
          Loads from YouTube in privacy-enhanced mode when you press play. Nothing is downloaded to this site.
        </p>
        <a
          href={youTubeWatchUrl(videoId)}
          target="_blank"
          rel="noopener noreferrer"
          className="link-quiet flex items-center gap-1.5 text-xs font-medium"
        >
          <AlertIcon className="h-3.5 w-3.5" />
          Open on YouTube
        </a>
      </div>
    </div>
  );
}
