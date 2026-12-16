/**
 * Tutorials & Learning Center catalog, YouTube link handling and written-guide
 * parsing. Client-safe: no server or database imports.
 */
import { slugify } from "@/lib/help/catalog";

export const TUTORIAL_CATEGORIES = [
  {
    id: "getting-started",
    label: "Getting started",
    blurb: "Sign in, find your way around the dashboard and set up your company profile.",
  },
  {
    id: "creating-itineraries",
    label: "Creating safari itineraries",
    blurb: "Build a real trip day by day: clients, destinations, activities, stays, transport and notes.",
  },
  {
    id: "pricing-quotations",
    label: "Pricing & quotations",
    blurb: "Cost every service, price per person or per group and issue a quotation you can stand behind.",
  },
  {
    id: "itinerary-design",
    label: "Professional itinerary design",
    blurb: "Brand, photograph, preview, export to PDF and share the finished itinerary with your client.",
  },
  {
    id: "clients-bookings",
    label: "Client & booking management",
    blurb: "Keep client records, revise approved trips, track bookings and protect confidential pricing.",
  },
  {
    id: "subscription-account",
    label: "Subscription & account",
    blurb: "Understand your plan, check its status, use what is included and reach our support team.",
  },
  {
    id: "troubleshooting-tips",
    label: "Troubleshooting & advanced tips",
    blurb: "Fix the common mistakes, recover from save or PDF problems and work faster with templates.",
  },
] as const;

export type TutorialCategoryId = (typeof TUTORIAL_CATEGORIES)[number]["id"];
export const TUTORIAL_CATEGORY_IDS = TUTORIAL_CATEGORIES.map((category) => category.id) as TutorialCategoryId[];

export function isTutorialCategory(value: unknown): value is TutorialCategoryId {
  return typeof value === "string" && (TUTORIAL_CATEGORY_IDS as string[]).includes(value);
}

export function tutorialCategoryLabel(id: string | null | undefined): string {
  return TUTORIAL_CATEGORIES.find((category) => category.id === id)?.label ?? "Tutorial";
}

export const TUTORIAL_LEVELS = [
  { id: "BEGINNER", label: "Beginner", hint: "New to the platform or this is your first trip." },
  { id: "INTERMEDIATE", label: "Intermediate", hint: "You already build itineraries and want to work faster." },
  { id: "ADVANCED", label: "Advanced", hint: "Pricing detail, sharing controls and team workflows." },
] as const;

export type TutorialLevelId = (typeof TUTORIAL_LEVELS)[number]["id"];
export const TUTORIAL_LEVEL_IDS = TUTORIAL_LEVELS.map((level) => level.id) as TutorialLevelId[];

export function isTutorialLevel(value: unknown): value is TutorialLevelId {
  return typeof value === "string" && (TUTORIAL_LEVEL_IDS as string[]).includes(value);
}

export function tutorialLevelLabel(id: string | null | undefined): string {
  return TUTORIAL_LEVELS.find((level) => level.id === id)?.label ?? "Beginner";
}

export const TUTORIAL_STATUSES = ["DRAFT", "PUBLISHED", "ARCHIVED"] as const;
export type TutorialStatus = (typeof TUTORIAL_STATUSES)[number];

export function isTutorialStatus(value: unknown): value is TutorialStatus {
  return typeof value === "string" && (TUTORIAL_STATUSES as readonly string[]).includes(value);
}

export const TUTORIAL_STATUS_LABELS: Record<string, string> = {
  DRAFT: "Draft",
  PUBLISHED: "Published",
  ARCHIVED: "Archived",
};

export const TUTORIAL_ACCESS_MODES = ["FREE", "PLANS"] as const;
export type TutorialAccessMode = (typeof TUTORIAL_ACCESS_MODES)[number];

export function isTutorialAccessMode(value: unknown): value is TutorialAccessMode {
  return value === "FREE" || value === "PLANS";
}

export const TUTORIAL_ACCESS_LABELS: Record<TutorialAccessMode, string> = {
  FREE: "Free tutorial",
  PLANS: "Included in selected plans",
};

export const TUTORIAL_DEFAULT_LANGUAGE = "English";
export const TUTORIAL_DOWNLOAD_TTL_SECONDS = 600;
export const TUTORIAL_MAX_STEPS = 25;
export const TUTORIAL_MAX_CHECKLIST = 25;
export const TUTORIAL_MAX_TIPS = 15;
export const TUTORIAL_MAX_MISTAKES = 12;
export const TUTORIAL_MAX_RELATED = 6;
export const TUTORIAL_SLUG_PATTERN = /^[a-z0-9-]{2,80}$/;

export function tutorialSlugify(value: string): string {
  return slugify(value, "tutorial");
}

export function formatDuration(minutes: number): string {
  const total = Math.max(1, Math.round(minutes || 0));
  if (total < 60) return `${total} min`;
  const hours = Math.floor(total / 60);
  const rest = total % 60;
  return rest ? `${hours}h ${rest}min` : `${hours}h`;
}

/* ───────────────────────────── YouTube links ───────────────────────────── */

const YOUTUBE_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;
const YOUTUBE_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "youtube-nocookie.com",
  "www.youtube-nocookie.com",
]);
const YOUTUBE_SHORT_HOSTS = new Set(["youtu.be", "www.youtu.be"]);

/**
 * Extracts an 11-character video id from watch, youtu.be, embed, shorts and
 * live URLs. Returns null for anything that is not a YouTube video link, so no
 * foreign player can be rendered from administrator input.
 */
export function parseYouTubeId(raw: string | null | undefined): string | null {
  const value = raw?.trim();
  if (!value) return null;
  const candidate = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  let url: URL;
  try {
    url = new URL(candidate);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const host = url.hostname.toLowerCase();
  let id = "";

  if (YOUTUBE_SHORT_HOSTS.has(host)) {
    id = url.pathname.split("/").filter(Boolean)[0] ?? "";
  } else if (YOUTUBE_HOSTS.has(host)) {
    const queryId = url.searchParams.get("v") ?? "";
    if (queryId) {
      id = queryId;
    } else {
      const parts = url.pathname.split("/").filter(Boolean);
      if (parts[0] === "embed" || parts[0] === "shorts" || parts[0] === "live" || parts[0] === "v") {
        id = parts[1] ?? "";
      }
    }
  }

  id = id.split("?")[0].split("&")[0];
  return YOUTUBE_ID_PATTERN.test(id) ? id : null;
}

/** Privacy-enhanced player host — no YouTube cookie is set until the learner plays the video. */
export function youTubeEmbedUrl(videoId: string): string {
  return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?rel=0`;
}

export function youTubeWatchUrl(videoId: string): string {
  return `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`;
}

export function youTubeThumbnailUrl(videoId: string): string {
  return `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/hqdefault.jpg`;
}

/** Normalised URL stored for an admin, so later edits show what they pasted. */
export function normalizeYouTubeUrl(raw: string, videoId: string): string {
  return youTubeWatchUrl(videoId);
}

/* ───────────────────────────── Written guide body ───────────────────────────── */

export interface TutorialStep {
  title: string;
  detail: string;
}

export interface TutorialMistake {
  problem: string;
  fix: string;
}

export interface TutorialGuide {
  objectives: string[];
  steps: TutorialStep[];
  checklist: string[];
  tips: string[];
  mistakes: TutorialMistake[];
  /** In-app page the lesson takes the learner to, e.g. "/itineraries/new". */
  appPath: string | null;
  appLabel: string | null;
  relatedSlugs: string[];
}

export interface GuideDraft {
  objectivesText: string;
  stepsText: string;
  checklistText: string;
  tipsText: string;
  mistakesText: string;
  appPath: string;
  appLabel: string;
  relatedSlugsText: string;
}

export function emptyGuide(): TutorialGuide {
  return { objectives: [], steps: [], checklist: [], tips: [], mistakes: [], appPath: null, appLabel: null, relatedSlugs: [] };
}

export function emptyGuideDraft(): GuideDraft {
  return { objectivesText: "", stepsText: "", checklistText: "", tipsText: "", mistakesText: "", appPath: "", appLabel: "", relatedSlugsText: "" };
}

/**
 * Internal destinations a lesson can link to. Keeping this as an allow-list
 * means a tutorial record can never point a learner at an off-site page.
 */
export const TUTORIAL_APP_PATHS = [
  "/dashboard",
  "/login",
  "/register",
  "/onboarding",
  "/itineraries",
  "/itineraries/new",
  "/clients",
  "/library",
  "/templates",
  "/bookings",
  "/pricing",
  "/subscription",
  "/subscription/plans",
  "/subscription/verification",
  "/team",
  "/settings",
  "/contact",
  "/help",
  "/tutorials",
] as const;

export function normalizeAppPath(raw: string | null | undefined): string | null {
  const value = raw?.trim();
  if (!value) return null;
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return null;
  if (!/^[A-Za-z0-9\-_/?=&.#%]{1,120}$/.test(value)) return null;
  const path = value.split("?")[0].replace(/\/+$/, "") || "/";
  return (TUTORIAL_APP_PATHS as readonly string[]).includes(path) ? path : null;
}

function lines(value: string, maxItems: number, maxLen = 400): string[] {
  return (value ?? "")
    .split(/\r?\n/)
    .map((line) => line.trim().slice(0, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

/** Admin editor text ("Title | detail" per line) to structured rows. */
export function parsePairedLines(value: string, maxItems: number): { left: string; right: string }[] {
  return lines(value, maxItems, 600)
    .map((line) => {
      const index = line.indexOf("|");
      if (index === -1) return { left: line.trim(), right: "" };
      return { left: line.slice(0, index).trim(), right: line.slice(index + 1).trim() };
    })
    .filter((entry) => entry.left);
}

export function pairedLinesText(items: { title?: string; problem?: string; detail?: string; fix?: string }[]): string {
  return (items ?? [])
    .map((item) => [item.title ?? item.problem ?? "", item.detail ?? item.fix ?? ""].filter(Boolean).join(" | "))
    .filter(Boolean)
    .join("\n");
}

function asString(value: unknown, max = 600): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function asStringList(value: unknown, maxItems: number, maxLen = 600): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => asString(item, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

function asSteps(value: unknown): TutorialStep[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      if (typeof item === "string") return { title: asString(item, 300), detail: "" };
      if (!item || typeof item !== "object") return null;
      const record = item as Record<string, unknown>;
      const title = asString(record.title, 300);
      if (!title) return null;
      return { title, detail: asString(record.detail, 1200) };
    })
    .filter((step): step is TutorialStep => Boolean(step))
    .slice(0, TUTORIAL_MAX_STEPS);
}

function asMistakes(value: unknown): TutorialMistake[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const record = item as Record<string, unknown>;
      const problem = asString(record.problem, 300);
      const fix = asString(record.fix, 1200);
      if (!problem || !fix) return null;
      return { problem, fix };
    })
    .filter((entry): entry is TutorialMistake => Boolean(entry))
    .slice(0, TUTORIAL_MAX_MISTAKES);
}

/** Tolerant parser for `Tutorial.guideJson`. */
export function parseTutorialGuide(raw: string | null | undefined): TutorialGuide {
  if (!raw) return emptyGuide();
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return emptyGuide();
  }
  if (!parsed || typeof parsed !== "object") return emptyGuide();
  const record = parsed as Record<string, unknown>;
  return {
    objectives: asStringList(record.objectives, TUTORIAL_MAX_CHECKLIST),
    steps: asSteps(record.steps),
    checklist: asStringList(record.checklist, TUTORIAL_MAX_CHECKLIST),
    tips: asStringList(record.tips, TUTORIAL_MAX_TIPS),
    mistakes: asMistakes(record.mistakes),
    appPath: normalizeAppPath(asString(record.appPath, 120)),
    appLabel: asString(record.appLabel, 120) || null,
    relatedSlugs: asStringList(record.relatedSlugs, TUTORIAL_MAX_RELATED, 80).map((value) => tutorialSlugify(value)),
  };
}

export function serializeTutorialGuide(input: {
  objectivesText: string;
  stepsText: string;
  checklistText: string;
  tipsText: string;
  mistakesText: string;
  appPath: string;
  appLabel: string;
  relatedSlugsText: string;
}): { guide: TutorialGuide; json: string } {
  const guide: TutorialGuide = {
    objectives: lines(input.objectivesText, TUTORIAL_MAX_CHECKLIST),
    steps: parsePairedLines(input.stepsText, TUTORIAL_MAX_STEPS).map((entry) => ({
      title: entry.left.slice(0, 300),
      detail: entry.right.slice(0, 1200),
    })),
    checklist: lines(input.checklistText, TUTORIAL_MAX_CHECKLIST),
    tips: lines(input.tipsText, TUTORIAL_MAX_TIPS),
    mistakes: parsePairedLines(input.mistakesText, TUTORIAL_MAX_MISTAKES).map((entry) => ({
      problem: entry.left.slice(0, 300),
      fix: entry.right.slice(0, 1200),
    })),
    appPath: normalizeAppPath(input.appPath),
    appLabel: asString(input.appLabel, 120) || null,
    relatedSlugs: (input.relatedSlugsText ?? "")
      .split(/[,\s]+/)
      .map((value) => value.trim())
      .filter(Boolean)
      .slice(0, TUTORIAL_MAX_RELATED)
      .map((value) => tutorialSlugify(value)),
  };
  return { guide, json: JSON.stringify(guide) };
}

export function guideWordCount(guide: TutorialGuide): number {
  const texts = [
    ...guide.objectives,
    ...guide.steps.flatMap((step) => [step.title, step.detail]),
    ...guide.checklist,
    ...guide.tips,
    ...guide.mistakes.flatMap((entry) => [entry.problem, entry.fix]),
  ];
  return texts.reduce((count, text) => count + (text.trim() ? text.trim().split(/\s+/).length : 0), 0);
}

/** True when a lesson has enough written material to stand on its own without a video. */
export function guideHasContent(guide: TutorialGuide): boolean {
  return (
    guide.objectives.length > 0 || guide.steps.length > 0 || guide.checklist.length > 0 || guide.tips.length > 0 || guide.mistakes.length > 0
  );
}
