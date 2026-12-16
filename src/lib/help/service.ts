/**
 * Server-side data access for the Help & Training Center.
 */
import { cache } from "react";
import { db } from "@/lib/db";
import { getContactConfig } from "@/lib/subscription/config";
import {
  HELP_SETTING_KEYS,
  estimateReadingMinutes,
  parseHelpBody,
  parseVideoEmbed,
  type HelpGuideBody,
} from "./catalog";

/* ───────────────────────────── Settings ───────────────────────────── */

export interface HelpContactInfo {
  email: string | null;
  phone: string | null;
  hours: string | null;
}

export interface HelpCenterSettings {
  contact: HelpContactInfo;
  publicFreeGuides: boolean;
  /** Values explicitly saved by an admin (null = falls back to env / default). */
  stored: {
    contactEmail: string | null;
    contactPhone: string | null;
    contactHours: string | null;
    publicFreeGuides: string | null;
  };
  envContact: HelpContactInfo;
}

export const getHelpCenterSettings = cache(async (): Promise<HelpCenterSettings> => {
  const envContact = getContactConfig();
  let stored = new Map<string, string>();
  try {
    const rows = await db.helpSetting.findMany();
    stored = new Map(rows.map((row) => [row.key, row.value]));
  } catch (error) {
    console.error("[help:settings] falling back to environment contact info", error);
  }
  const pick = (key: string): string | null => {
    const value = stored.get(key)?.trim();
    return value ? value : null;
  };
  const contactEmail = pick(HELP_SETTING_KEYS.contactEmail);
  const contactPhone = pick(HELP_SETTING_KEYS.contactPhone);
  const contactHours = pick(HELP_SETTING_KEYS.contactHours);
  const publicFlag = pick(HELP_SETTING_KEYS.publicFreeGuides);
  return {
    contact: {
      email: contactEmail ?? envContact.email,
      phone: contactPhone ?? envContact.phone,
      hours: contactHours ?? envContact.hours,
    },
    publicFreeGuides: publicFlag === "true",
    stored: {
      contactEmail,
      contactPhone,
      contactHours,
      publicFreeGuides: publicFlag,
    },
    envContact,
  };
});

/* ───────────────────────────── Guide cards ───────────────────────────── */

export interface HelpGuideCard {
  id: string;
  slug: string;
  title: string;
  category: string;
  summary: string;
  language: string;
  readingMinutes: number;
  access: string;
  status: string;
  featured: boolean;
  version: number;
  sortOrder: number;
  video: { embedUrl: string; provider: string; title: string } | null;
  videoUrl: string | null;
  pdfMode: string;
  hasUploadedPdf: boolean;
  thumbnailUrl: string | null;
  updatedAt: string;
  publishedAt: string | null;
  views: number;
  downloads: number;
  planIds: string[];
  completed: boolean;
  sectionCount: number;
  wordCount: number;
}

export interface HelpGuideDetail extends HelpGuideCard {
  body: HelpGuideBody;
  bodyJson: string;
  bodyInvalid: boolean;
  relatedSlugs: string[];
  pdfAsset: { id: string; fileName: string; sizeBytes: number; mimeType: string } | null;
  thumbnailAsset: { id: string; fileName: string; sizeBytes: number; mimeType: string } | null;
}

interface GuideRow {
  id: string;
  slug: string;
  title: string;
  category: string;
  summary: string;
  language: string;
  readingMinutes: number;
  bodyJson: string;
  status: string;
  access: string;
  featured: boolean;
  version: number;
  sortOrder: number;
  videoUrl: string | null;
  videoTitle: string | null;
  pdfMode: string;
  pdfAssetId: string | null;
  thumbnailAssetId: string | null;
  views: number;
  downloads: number;
  publishedAt: Date | null;
  updatedAt: Date;
  plans: { planId: string }[];
  progress?: { id: string }[];
}

function cardFromRow(row: GuideRow): { card: HelpGuideCard; body: HelpGuideBody; bodyInvalid: boolean } {
  const parsed = parseHelpBody(row.bodyJson);
  let bodyInvalid = false;
  if (row.bodyJson && row.bodyJson.trim() !== "{}") {
    try {
      const raw = JSON.parse(row.bodyJson);
      if (!raw || typeof raw !== "object" || !Array.isArray((raw as { sections?: unknown }).sections)) {
        bodyInvalid = true;
      }
    } catch {
      bodyInvalid = true;
    }
  }
  const video = parseVideoEmbed(row.videoUrl);
  let wordCount = 0;
  for (const section of parsed.sections) {
    const texts = [
      section.heading,
      ...section.paragraphs,
      ...section.steps.flatMap((step) => [step.title, step.detail]),
      ...section.checklist,
      ...(section.example?.lines ?? []),
      ...section.troubleshooting.flatMap((entry) => [entry.problem, entry.fix]),
      section.note ?? "",
    ];
    for (const text of texts) wordCount += text.trim() ? text.trim().split(/\s+/).length : 0;
  }
  for (const faq of parsed.faqs) {
    wordCount += faq.question.trim().split(/\s+/).length + faq.answer.trim().split(/\s+/).length;
  }
  const card: HelpGuideCard = {
    id: row.id,
    slug: row.slug,
    title: row.title,
    category: row.category,
    summary: row.summary,
    language: row.language,
    readingMinutes: row.readingMinutes,
    access: row.access,
    status: row.status,
    featured: row.featured,
    version: row.version,
    sortOrder: row.sortOrder,
    video: video ? { embedUrl: video.embedUrl, provider: video.provider, title: row.videoTitle?.trim() || "Video tutorial" } : null,
    videoUrl: row.videoUrl,
    pdfMode: row.pdfMode,
    hasUploadedPdf: row.pdfMode === "UPLOADED" && Boolean(row.pdfAssetId),
    thumbnailUrl: row.thumbnailAssetId
      ? `/api/help/guides/${encodeURIComponent(row.slug)}/thumbnail?v=${row.version}-${row.updatedAt.getTime()}`
      : null,
    updatedAt: row.updatedAt.toISOString(),
    publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
    views: row.views,
    downloads: row.downloads,
    planIds: row.plans.map((plan) => plan.planId),
    completed: Boolean(row.progress && row.progress.length > 0),
    sectionCount: parsed.sections.length,
    wordCount,
  };
  return { card, body: parsed, bodyInvalid };
}

const CARD_INCLUDE = (userId: string | null) => ({
  plans: { select: { planId: true } },
  ...(userId ? { progress: { where: { userId }, select: { id: true } } } : {}),
});

/** Published guides (or every guide when `status` is "ALL") for viewers. */
export async function listGuideCards(options: {
  status?: "PUBLISHED" | "ALL";
  userId?: string | null;
  q?: string;
} = {}): Promise<HelpGuideCard[]> {
  const userId = options.userId ?? null;
  const rows = await db.helpGuide.findMany({
    where: options.status === "ALL" ? undefined : { status: "PUBLISHED" },
    orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
    include: CARD_INCLUDE(userId),
  });
  const mapped = rows.map((row) => cardFromRow(row as GuideRow));
  const query = (options.q ?? "").trim().toLowerCase();
  if (!query) return mapped.map((entry) => entry.card);
  const terms = query.split(/\s+/).filter(Boolean).slice(0, 8);
  return mapped
    .filter(({ card, body }) => {
      const haystack = [
        card.title,
        card.summary,
        card.category.replace(/-/g, " "),
        ...body.sections.flatMap((section) => [
          section.heading,
          ...section.paragraphs,
          ...section.steps.flatMap((step) => [step.title, step.detail]),
          ...section.checklist,
          ...(section.example?.lines ?? []),
          ...section.troubleshooting.flatMap((entry) => [entry.problem, entry.fix]),
          section.note ?? "",
        ]),
        ...body.faqs.flatMap((faq) => [faq.question, faq.answer]),
      ]
        .join(" ")
        .toLowerCase();
      return terms.every((term) => haystack.includes(term));
    })
    .map((entry) => entry.card);
}

/**
 * Metadata-only lookup — selects no bodyJson and exposes no video URL, so it is
 * safe to resolve before access is known. Bodies are loaded only after access is granted.
 */
export async function getGuideMeta(
  slug: string,
  userId: string | null = null,
): Promise<HelpGuideCard | null> {
  const row = await db.helpGuide.findUnique({
    where: { slug },
    select: {
      id: true,
      slug: true,
      title: true,
      category: true,
      summary: true,
      language: true,
      readingMinutes: true,
      access: true,
      status: true,
      featured: true,
      version: true,
      sortOrder: true,
      pdfMode: true,
      pdfAssetId: true,
      thumbnailAssetId: true,
      views: true,
      downloads: true,
      publishedAt: true,
      updatedAt: true,
      plans: { select: { planId: true } },
      ...(userId ? { progress: { where: { userId }, select: { id: true } } } : {}),
    },
  });
  if (!row) return null;
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    category: row.category,
    summary: row.summary,
    language: row.language,
    readingMinutes: row.readingMinutes,
    access: row.access,
    status: row.status,
    featured: row.featured,
    version: row.version,
    sortOrder: row.sortOrder,
    video: null,
    videoUrl: null,
    pdfMode: row.pdfMode,
    hasUploadedPdf: row.pdfMode === "UPLOADED" && Boolean(row.pdfAssetId),
    thumbnailUrl: row.thumbnailAssetId
      ? `/api/help/guides/${encodeURIComponent(row.slug)}/thumbnail?v=${row.version}-${row.updatedAt.getTime()}`
      : null,
    updatedAt: row.updatedAt.toISOString(),
    publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
    views: row.views,
    downloads: row.downloads,
    planIds: row.plans.map((plan) => plan.planId),
    completed: Boolean(row.progress && row.progress.length > 0),
    sectionCount: 0,
    wordCount: 0,
  };
}

export async function getGuideDetail(
  slug: string,
  userId: string | null = null,
): Promise<HelpGuideDetail | null> {
  const row = await db.helpGuide.findUnique({
    where: { slug },
    include: {
      ...CARD_INCLUDE(userId),
      pdfAsset: { select: { id: true, fileName: true, sizeBytes: true, mimeType: true } },
      thumbnailAsset: { select: { id: true, fileName: true, sizeBytes: true, mimeType: true } },
    },
  });
  if (!row) return null;
  const { card, body, bodyInvalid } = cardFromRow(row as unknown as GuideRow);
  return {
    ...card,
    body,
    bodyJson: row.bodyJson,
    bodyInvalid,
    relatedSlugs: body.relatedSlugs,
    pdfAsset: row.pdfAsset ?? null,
    thumbnailAsset: row.thumbnailAsset ?? null,
  };
}

/** Published guides named in `slugs`, in the order given. */
export async function getRelatedGuideCards(slugs: string[], userId: string | null = null): Promise<HelpGuideCard[]> {
  if (slugs.length === 0) return [];
  const rows = await db.helpGuide.findMany({
    where: { slug: { in: slugs }, status: "PUBLISHED" },
    include: CARD_INCLUDE(userId),
  });
  const cards = rows.map((row) => cardFromRow(row as GuideRow).card);
  const bySlug = new Map(cards.map((card) => [card.slug, card]));
  return slugs.map((slug) => bySlug.get(slug)).filter((card): card is HelpGuideCard => Boolean(card));
}

export interface HelpHomeData {
  guides: HelpGuideCard[];
  featured: HelpGuideCard[];
  recent: HelpGuideCard[];
  completedCount: number;
  totalCount: number;
  categoryCounts: Record<string, number>;
}

export async function getHelpHomeData(
  userId: string | null = null,
  query = "",
): Promise<HelpHomeData> {
  const trimmed = query.trim();
  const guides = await listGuideCards({ userId, q: trimmed || undefined });
  // Featured and recently-updated collections are chosen from the full catalogue, not the search slice.
  const catalogue = trimmed ? await listGuideCards({ userId }) : guides;
  const featured = catalogue.filter((guide) => guide.featured).slice(0, 6);
  const recent = [...catalogue]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 6);
  const categoryCounts: Record<string, number> = {};
  for (const guide of catalogue) {
    categoryCounts[guide.category] = (categoryCounts[guide.category] ?? 0) + 1;
  }
  return {
    guides,
    featured: featured.length > 0 ? featured : catalogue.slice(0, 4),
    recent,
    completedCount: catalogue.filter((guide) => guide.completed).length,
    totalCount: catalogue.length,
    categoryCounts,
  };
}

/** Preview of an unpublished or published guide for the admin editor. */
export async function getAdminGuide(id: string) {
  const row = await db.helpGuide.findUnique({
    where: { id },
    include: {
      plans: { select: { planId: true } },
      pdfAsset: { select: { id: true, fileName: true, sizeBytes: true, mimeType: true } },
      thumbnailAsset: { select: { id: true, fileName: true, sizeBytes: true, mimeType: true } },
    },
  });
  if (!row) return null;
  const parsed = parseHelpBody(row.bodyJson);
  return {
    ...row,
    planIds: row.plans.map((plan) => plan.planId),
    body: parsed,
    readingMinutesEstimate: estimateReadingMinutes(parsed),
    bodyInvalid: (() => {
      if (!row.bodyJson || row.bodyJson.trim() === "{}") return false;
      try {
        const raw = JSON.parse(row.bodyJson);
        return !raw || typeof raw !== "object" || !Array.isArray((raw as { sections?: unknown }).sections);
      } catch {
        return true;
      }
    })(),
  };
}

export async function incrementGuideViews(id: string): Promise<void> {
  try {
    await db.helpGuide.update({ where: { id }, data: { views: { increment: 1 } } });
  } catch {
    // View counting must never block rendering.
  }
}

export async function incrementGuideDownloads(id: string): Promise<void> {
  try {
    await db.helpGuide.update({ where: { id }, data: { downloads: { increment: 1 } } });
  } catch {
    // Download counting must never block the download itself.
  }
}
