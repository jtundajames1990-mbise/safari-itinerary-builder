/**
 * Server-side data access for the Tutorials & Learning Center.
 *
 * Written-guide bodies are only ever loaded for viewers whose access has already
 * been granted, so locked lesson pages never carry lesson content in the payload.
 */
import { db } from "@/lib/db";
import { parseTutorialGuide, youTubeThumbnailUrl, type TutorialGuide } from "./catalog";

export interface TutorialCard {
  id: string;
  slug: string;
  title: string;
  summary: string;
  category: string;
  level: string;
  language: string;
  durationMinutes: number;
  youtubeId: string | null;
  thumbnailUrl: string | null;
  watchUrl: string | null;
  comingSoon: boolean;
  status: string;
  access: string;
  featured: boolean;
  sequence: number;
  views: number;
  updatedAt: string;
  publishedAt: string | null;
  planIds: string[];
  completed: boolean;
  hasWrittenGuide: boolean;
}

export interface TutorialDetail extends TutorialCard {
  youtubeUrl: string | null;
  guide: TutorialGuide;
  guideInvalid: boolean;
}

interface TutorialRow {
  id: string;
  slug: string;
  title: string;
  summary: string;
  category: string;
  level: string;
  language: string;
  durationMinutes: number;
  youtubeUrl: string | null;
  youtubeId: string | null;
  guideJson: string;
  status: string;
  comingSoon: boolean;
  access: string;
  featured: boolean;
  sequence: number;
  views: number;
  publishedAt: Date | null;
  updatedAt: Date;
  plans: { planId: string }[];
  progress?: { id: string; completed: boolean; lastViewedAt: Date }[];
}

const META_FIELDS = [
  "id",
  "slug",
  "title",
  "summary",
  "category",
  "level",
  "language",
  "durationMinutes",
  "youtubeId",
  "status",
  "comingSoon",
  "access",
  "featured",
  "sequence",
  "views",
  "publishedAt",
  "updatedAt",
] as const;

function hasGuideBody(raw: string | null | undefined): boolean {
  if (!raw) return false;
  const value = raw.trim();
  return Boolean(value) && value !== "{}" && value !== "null";
}

function cardFromRow(row: TutorialRow): TutorialCard {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    category: row.category,
    level: row.level,
    language: row.language,
    durationMinutes: row.durationMinutes,
    youtubeId: row.youtubeId,
    thumbnailUrl: row.youtubeId ? youTubeThumbnailUrl(row.youtubeId) : null,
    watchUrl: row.youtubeId ? `https://www.youtube.com/watch?v=${encodeURIComponent(row.youtubeId)}` : null,
    comingSoon: row.comingSoon,
    status: row.status,
    access: row.access,
    featured: row.featured,
    sequence: row.sequence,
    views: row.views,
    updatedAt: row.updatedAt.toISOString(),
    publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
    planIds: row.plans.map((plan) => plan.planId),
    completed: Boolean(row.progress && row.progress.some((entry) => entry.completed)),
    hasWrittenGuide: hasGuideBody(row.guideJson),
  };
}

const PROGRESS_INCLUDE = (userId: string | null) =>
  userId ? { progress: { where: { userId }, select: { id: true, completed: true, lastViewedAt: true } } } : {};

const PLAN_INCLUDE = { plans: { select: { planId: true } } };

/** Published lessons for the learning center, ordered by the recommended sequence. */
export async function listTutorialCards(options: {
  userId?: string | null;
  status?: "PUBLISHED" | "ALL";
} = {}): Promise<TutorialCard[]> {
  const userId = options.userId ?? null;
  const rows = await db.tutorial.findMany({
    where: options.status === "ALL" ? undefined : { status: "PUBLISHED" },
    orderBy: [{ sequence: "asc" }, { title: "asc" }],
    select: {
      ...Object.fromEntries(META_FIELDS.map((field) => [field, true])),
      guideJson: true,
      ...PLAN_INCLUDE,
      ...PROGRESS_INCLUDE(userId),
    },
  });
  return (rows as unknown as TutorialRow[]).map(cardFromRow);
}

/**
 * Metadata-only lookup used before access is decided. Never selects `guideJson`,
 * so a locked lesson body cannot reach the rendered payload.
 */
export async function getTutorialMeta(slug: string, userId: string | null = null): Promise<TutorialCard | null> {
  const row = await db.tutorial.findUnique({
    where: { slug },
    select: {
      ...Object.fromEntries(META_FIELDS.map((field) => [field, true])),
      ...PLAN_INCLUDE,
      ...PROGRESS_INCLUDE(userId),
    },
  });
  if (!row) return null;
  return cardFromRow({ ...(row as unknown as TutorialRow), guideJson: "" });
}

/** Full lesson record including the written guide. Call only once access is granted. */
export async function getTutorialDetail(slug: string, userId: string | null = null): Promise<TutorialDetail | null> {
  const row = await db.tutorial.findUnique({
    where: { slug },
    select: {
      ...Object.fromEntries(META_FIELDS.map((field) => [field, true])),
      youtubeUrl: true,
      guideJson: true,
      ...PLAN_INCLUDE,
      ...PROGRESS_INCLUDE(userId),
    },
  });
  if (!row) return null;
  const full = row as unknown as TutorialRow;
  const card = cardFromRow(full);
  const raw = full.guideJson ?? "";
  let guideInvalid = false;
  if (raw.trim() && raw.trim() !== "{}") {
    try {
      JSON.parse(raw);
    } catch {
      guideInvalid = true;
    }
  }
  return { ...card, youtubeUrl: full.youtubeUrl, guide: parseTutorialGuide(raw), guideInvalid };
}

/** Related lessons: same category first, then the rest of the sequence. */
export async function getRelatedTutorialCards(
  options: { category: string; excludeId: string; userId?: string | null; limit?: number },
): Promise<TutorialCard[]> {
  const limit = Math.min(Math.max(options.limit ?? 3, 1), 8);
  const userId = options.userId ?? null;
  const rows = await db.tutorial.findMany({
    where: { status: "PUBLISHED", id: { not: options.excludeId } },
    orderBy: [{ sequence: "asc" }, { title: "asc" }],
    take: 40,
    select: {
      ...Object.fromEntries(META_FIELDS.map((field) => [field, true])),
      ...PLAN_INCLUDE,
      ...PROGRESS_INCLUDE(userId),
    },
  });
  const cards = (rows as unknown as TutorialRow[]).map(cardFromRow);
  const sameCategory = cards.filter((card) => card.category === options.category);
  const rest = cards.filter((card) => card.category !== options.category && card.featured);
  const picked: TutorialCard[] = [];
  for (const card of [...sameCategory, ...rest]) {
    if (picked.length >= limit) break;
    if (!picked.some((entry) => entry.id === card.id)) picked.push(card);
  }
  return picked;
}

export interface TutorialSequenceNav {
  previous: TutorialCard | null;
  next: TutorialCard | null;
  /** 1-based position inside the published sequence. */
  position: number;
  total: number;
}

export function sequenceNeighbors(cards: TutorialCard[], currentId: string): TutorialSequenceNav {
  const sorted = [...cards].sort((a, b) => a.sequence - b.sequence || a.title.localeCompare(b.title));
  const index = sorted.findIndex((card) => card.id === currentId);
  if (index === -1) {
    return { previous: null, next: null, position: 0, total: sorted.length };
  }
  return {
    previous: index > 0 ? sorted[index - 1] : null,
    next: index < sorted.length - 1 ? sorted[index + 1] : null,
    position: index + 1,
    total: sorted.length,
  };
}

export async function incrementTutorialViews(id: string): Promise<void> {
  await db.tutorial.update({ where: { id }, data: { views: { increment: 1 } } });
}

export interface LearningSummary {
  totalPublished: number;
  completedCount: number;
  inProgressCount: number;
  percentComplete: number;
  /** The lesson to resume: last opened but incomplete, else the next incomplete one. */
  resume: TutorialCard | null;
  beginnerCards: TutorialCard[];
  featuredCards: TutorialCard[];
  languages: string[];
  categoryCounts: Record<string, number>;
}

export function buildLearningSummary(cards: TutorialCard[], progressByTutorial: Map<string, { completed: boolean; lastViewedAt: number }>): LearningSummary {
  const published = cards.filter((card) => card.status === "PUBLISHED");
  const withProgress = published.map((card) => ({ card, progress: progressByTutorial.get(card.id) }));
  const completedCount = withProgress.filter((entry) => entry.progress?.completed).length;
  const inProgressCount = withProgress.filter((entry) => entry.progress && !entry.progress.completed).length;
  const openButUnfinished = withProgress
    .filter((entry) => entry.progress && !entry.progress.completed)
    .sort((a, b) => (b.progress?.lastViewedAt ?? 0) - (a.progress?.lastViewedAt ?? 0))[0];
  const nextUnfinished = [...withProgress]
    .filter((entry) => !entry.progress?.completed)
    .sort((a, b) => a.card.sequence - b.card.sequence)[0];
  const categoryCounts: Record<string, number> = {};
  for (const card of published) categoryCounts[card.category] = (categoryCounts[card.category] ?? 0) + 1;
  return {
    totalPublished: published.length,
    completedCount,
    inProgressCount,
    percentComplete: published.length ? Math.round((completedCount / published.length) * 100) : 0,
    resume: (openButUnfinished ?? nextUnfinished)?.card ?? null,
    beginnerCards: published.filter((card) => card.level === "BEGINNER").slice(0, 6),
    featuredCards: published.filter((card) => card.featured).slice(0, 6),
    languages: [...new Set(published.map((card) => card.language))].sort((a, b) => a.localeCompare(b)),
    categoryCounts,
  };
}

/** Progress rows for one learner, keyed by tutorial id. */
export async function getTutorialProgressMap(userId: string): Promise<Map<string, { completed: boolean; lastViewedAt: number }>> {
  const rows = await db.tutorialProgress.findMany({
    where: { userId },
    select: { tutorialId: true, completed: true, lastViewedAt: true },
  });
  return new Map(rows.map((row) => [row.tutorialId, { completed: row.completed, lastViewedAt: row.lastViewedAt.getTime() }]));
}

/** Records that a learner opened a lesson, without ever marking it complete. */
export async function touchTutorialProgress(tutorialId: string, userId: string): Promise<void> {
  await db.tutorialProgress.upsert({
    where: { tutorialId_userId: { tutorialId, userId } },
    create: { tutorialId, userId, completed: false },
    update: { lastViewedAt: new Date() },
  });
}

export async function setTutorialComplete(
  tutorialId: string,
  userId: string,
  completed: boolean,
): Promise<void> {
  await db.tutorialProgress.upsert({
    where: { tutorialId_userId: { tutorialId, userId } },
    create: { tutorialId, userId, completed, completedAt: completed ? new Date() : null },
    update: { completed, completedAt: completed ? new Date() : null, lastViewedAt: new Date() },
  });
}

/* ───────────────────────────── Admin views ───────────────────────────── */

export interface AdminTutorialRow extends TutorialCard {
  youtubeUrl: string | null;
  objectiveCount: number;
  stepCount: number;
  guideCharacters: number;
}

export async function listAdminTutorials(): Promise<AdminTutorialRow[]> {
  const rows = await db.tutorial.findMany({
    orderBy: [{ sequence: "asc" }, { title: "asc" }],
    include: { plans: { select: { planId: true } } },
  });
  return (rows as unknown as TutorialRow[]).map((row) => {
    const guide = parseTutorialGuide(row.guideJson);
    return {
      ...cardFromRow(row),
      youtubeUrl: row.youtubeUrl,
      objectiveCount: guide.objectives.length,
      stepCount: guide.steps.length,
      guideCharacters: (row.guideJson ?? "").trim().length,
    };
  });
}

export async function getAdminTutorial(id: string): Promise<TutorialDetail | null> {
  const row = await db.tutorial.findUnique({
    where: { id },
    include: { plans: { select: { planId: true } } },
  });
  if (!row) return null;
  const full = row as unknown as TutorialRow;
  const card = cardFromRow(full);
  return {
    ...card,
    youtubeUrl: full.youtubeUrl,
    guide: parseTutorialGuide(full.guideJson),
    guideInvalid: false,
  };
}

/** Highest sequence value so "add to end" produces a sensible next position. */
export async function maxTutorialSequence(): Promise<number> {
  const top = await db.tutorial.findFirst({ orderBy: { sequence: "desc" }, select: { sequence: true } });
  return top?.sequence ?? 0;
}
