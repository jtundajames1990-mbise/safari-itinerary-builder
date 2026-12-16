/**
 * Pure validation for the Tutorial Management form. Kept free of database and
 * request imports so the rules that stop a lesson being published with a fake,
 * non-YouTube or missing video can be tested directly.
 */
import {
  TUTORIAL_MAX_STEPS,
  TUTORIAL_SLUG_PATTERN,
  guideHasContent,
  isTutorialAccessMode,
  isTutorialCategory,
  isTutorialLevel,
  normalizeAppPath,
  parseYouTubeId,
  serializeTutorialGuide,
  tutorialSlugify,
  youTubeWatchUrl,
} from "./catalog";

export interface TutorialAdminInput {
  title: string;
  slug: string;
  category: string;
  level: string;
  summary: string;
  language: string;
  durationMinutes: string | number;
  youtubeUrl: string;
  comingSoon: boolean;
  access: string;
  planIds: string[];
  featured: boolean;
  sequence: string | number;
  objectivesText: string;
  stepsText: string;
  checklistText: string;
  tipsText: string;
  mistakesText: string;
  appPath: string;
  appLabel: string;
  relatedSlugsText: string;
}

export interface TutorialNormalizedData {
  title: string;
  slug: string;
  category: string;
  level: string;
  summary: string;
  language: string;
  durationMinutes: number;
  youtubeUrl: string | null;
  youtubeId: string | null;
  comingSoon: boolean;
  access: "FREE" | "PLANS";
  planIds: string[];
  featured: boolean;
  sequence: number;
  guideJson: string;
  stepCount: number;
  hasGuide: boolean;
}

export type TutorialNormalization = { ok: true; data: TutorialNormalizedData } | { ok: false; error: string };

const NON_YOUTUBE_ERROR =
  "That is not a YouTube video link. Paste a watch link (youtube.com/watch?v=…), a short link (youtu.be/…) or an embed link (youtube.com/embed/…). Only YouTube videos are embedded.";

/** `knownPlanIds` comes from the plan table so a stale form cannot grant a phantom plan. */
export function normalizeTutorialInput(input: TutorialAdminInput, knownPlanIds: string[]): TutorialNormalization {
  const title = (input.title ?? "").trim();
  if (title.length < 3) return { ok: false, error: "Give the lesson a title of at least 3 characters." };
  if (title.length > 140) return { ok: false, error: "Keep the title under 140 characters." };

  const slug = tutorialSlugify(input.slug || title);
  if (!TUTORIAL_SLUG_PATTERN.test(slug)) {
    return { ok: false, error: "The slug can only contain lowercase letters, numbers and hyphens (2–80 characters)." };
  }
  if (!isTutorialCategory(input.category)) return { ok: false, error: "Choose a category for the lesson." };
  if (!isTutorialLevel(input.level)) return { ok: false, error: "Choose a skill level (Beginner, Intermediate or Advanced)." };

  const summary = (input.summary ?? "").trim();
  if (summary.length < 10) return { ok: false, error: "Write a short summary (at least 10 characters) shown on cards and search results." };
  if (summary.length > 400) return { ok: false, error: "Keep the summary under 400 characters." };

  const language = (input.language ?? "").trim().slice(0, 40) || "English";

  const rawDuration = Number(input.durationMinutes);
  const durationMinutes = Number.isFinite(rawDuration) && rawDuration > 0 ? Math.min(600, Math.max(1, Math.round(rawDuration))) : 0;
  if (!durationMinutes) return { ok: false, error: "Enter an estimated duration in minutes (1–600)." };

  const rawUrl = (input.youtubeUrl ?? "").trim();
  if (rawUrl.length > 300) return { ok: false, error: "Keep the YouTube URL under 300 characters." };
  const youtubeId = rawUrl ? parseYouTubeId(rawUrl) : null;
  if (rawUrl && !youtubeId) return { ok: false, error: NON_YOUTUBE_ERROR };
  const youtubeUrl = youtubeId ? youTubeWatchUrl(youtubeId) : null;

  if (!isTutorialAccessMode(input.access)) return { ok: false, error: "Choose whether the lesson is free or included in selected plans." };
  const access = input.access;
  const valid = new Set(knownPlanIds);
  const requested = Array.isArray(input.planIds) ? input.planIds : [];
  const planIds = Array.from(new Set(requested.filter((id) => typeof id === "string" && valid.has(id)))).sort();
  if (access === "PLANS" && planIds.length === 0) {
    return { ok: false, error: "Select at least one plan that includes this lesson, or change access to Free tutorial." };
  }

  const rawSequence = Number(input.sequence);
  const sequence = Number.isFinite(rawSequence) ? Math.min(99999, Math.max(0, Math.trunc(rawSequence))) : 0;

  const { guide, json: guideJson } = serializeTutorialGuide({
    objectivesText: input.objectivesText ?? "",
    stepsText: input.stepsText ?? "",
    checklistText: input.checklistText ?? "",
    tipsText: input.tipsText ?? "",
    mistakesText: input.mistakesText ?? "",
    appPath: input.appPath ?? "",
    appLabel: input.appLabel ?? "",
    relatedSlugsText: input.relatedSlugsText ?? "",
  });
  const stepLines = (input.stepsText ?? "").split(/\r?\n/).filter((line) => line.trim()).length;
  if (stepLines > TUTORIAL_MAX_STEPS) {
    return { ok: false, error: `A lesson guide is limited to ${TUTORIAL_MAX_STEPS} steps. Shorten the steps field.` };
  }
  if ((input.appPath ?? "").trim() && !normalizeAppPath(input.appPath)) {
    return {
      ok: false,
      error:
        "The in-app link must be one of the known pages (for example /itineraries/new or /subscription). Off-site links are not allowed from a lesson page.",
    };
  }

  return {
    ok: true,
    data: {
      title,
      slug,
      category: input.category,
      level: input.level,
      summary,
      language,
      durationMinutes,
      youtubeUrl,
      youtubeId,
      // A lesson without a video is always labelled Coming Soon, so no page can
      // present a missing recording as if it were live.
      comingSoon: input.comingSoon || !youtubeId,
      access,
      planIds,
      featured: Boolean(input.featured),
      sequence,
      guideJson,
      stepCount: guide.steps.length,
      hasGuide: guideHasContent(guide),
    },
  };
}

/** Publish gate: a lesson must offer a video or a real written guide, never both empty. */
export function tutorialPublishBlocker(lesson: {
  summary: string;
  access: string;
  planIds: string[];
  youtubeUrl: string | null;
  youtubeId: string | null;
  hasGuide: boolean;
}): string | null {
  if ((lesson.summary ?? "").trim().length < 10) {
    return "Add a summary before publishing — partners see it on every lesson card.";
  }
  if (!lesson.hasGuide && !lesson.youtubeId) {
    return "Publishing needs a written guide or a linked YouTube video. Add the steps, or link the recording.";
  }
  if (lesson.access === "PLANS" && lesson.planIds.length === 0) {
    return "Assign at least one plan to a paid lesson before publishing.";
  }
  if (lesson.youtubeUrl && !lesson.youtubeId) {
    return "The stored video link is no longer a valid YouTube address. Re-paste it before publishing.";
  }
  return null;
}
