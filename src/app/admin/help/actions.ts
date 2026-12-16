"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import { isPlatformAdmin } from "@/lib/subscription/config";
import {
  HELP_MAX_FAQS,
  HELP_MAX_SECTIONS,
  HELP_PDF_MODES,
  HELP_SETTING_KEYS,
  estimateReadingMinutes,
  guideSlugify,
  isHelpAccessMode,
  isHelpCategory,
  isHelpStatus,
  parseHelpBody,
  parseVideoEmbed,
} from "@/lib/help/catalog";

export interface HelpAdminResult {
  ok: boolean;
  error?: string;
  message?: string;
  id?: string;
  slug?: string;
  version?: number;
}

export interface HelpGuideInput {
  title: string;
  slug: string;
  category: string;
  summary: string;
  language: string;
  access: string;
  planIds: string[];
  featured: boolean;
  sortOrder: number;
  videoUrl: string;
  videoTitle: string;
  pdfMode: string;
  bodyJson: string;
}

async function requireAdmin() {
  const user = await requireUser();
  if (!isPlatformAdmin(user)) return null;
  return user;
}

function revalidateHelp(slug?: string) {
  revalidatePath("/help");
  revalidatePath("/admin/help");
  if (slug) revalidatePath(`/help/${slug}`);
}

async function cleanupAsset(assetId: string | null | undefined): Promise<void> {
  if (!assetId) return;
  try {
    const stillUsed = await db.helpAsset.findFirst({
      where: {
        id: assetId,
        OR: [{ pdfGuides: { some: {} } }, { thumbnailGuides: { some: {} } }],
      },
      select: { id: true },
    });
    if (!stillUsed) await db.helpAsset.delete({ where: { id: assetId } });
  } catch {
    // Orphaned assets are harmless; keep the guide save successful.
  }
}

type NormalizedGuide =
  | {
      ok: true;
      data: {
        title: string;
        slug: string;
        category: string;
        summary: string;
        language: string;
        access: "FREE" | "PLANS";
        planIds: string[];
        featured: boolean;
        sortOrder: number;
        videoUrl: string | null;
        videoTitle: string | null;
        pdfMode: "GENERATED" | "UPLOADED";
        bodyJson: string;
        readingMinutes: number;
        sectionCount: number;
      };
    }
  | { ok: false; error: string };

async function normalizeGuideInput(input: HelpGuideInput): Promise<NormalizedGuide> {
  const title = (input.title ?? "").trim();
  if (title.length < 3) return { ok: false, error: "Give the guide a title of at least 3 characters." };
  if (title.length > 140) return { ok: false, error: "Keep the title under 140 characters." };

  const slug = guideSlugify(input.slug || title);
  if (!/^[a-z0-9-]{2,80}$/.test(slug)) {
    return { ok: false, error: "The slug can only contain lowercase letters, numbers and hyphens (2–80 characters)." };
  }

  if (!isHelpCategory(input.category)) return { ok: false, error: "Choose a category for the guide." };

  const summary = (input.summary ?? "").trim();
  if (summary.length < 10) return { ok: false, error: "Write a short summary (at least 10 characters) shown on cards and search results." };
  if (summary.length > 400) return { ok: false, error: "Keep the summary under 400 characters." };

  const language = (input.language ?? "").trim().slice(0, 40) || "English";

  if (!isHelpAccessMode(input.access)) return { ok: false, error: "Choose whether the guide is free or included in selected plans." };
  const access = input.access;

  const validPlans = await db.plan.findMany({ select: { id: true } });
  const validPlanIds = new Set(validPlans.map((plan) => plan.id));
  const requestedPlans = Array.isArray(input.planIds) ? input.planIds : [];
  const planIds = Array.from(new Set(requestedPlans.filter((id) => typeof id === "string" && validPlanIds.has(id)))).sort();
  if (access === "PLANS" && planIds.length === 0) {
    return { ok: false, error: "Select at least one plan that includes this guide, or change access to Free guide." };
  }

  const rawSort = Number(input.sortOrder);
  const sortOrder = Number.isFinite(rawSort) ? Math.max(-9999, Math.min(9999, Math.trunc(rawSort))) : 0;

  const videoUrlRaw = (input.videoUrl ?? "").trim();
  if (videoUrlRaw.length > 300) return { ok: false, error: "Keep the video URL under 300 characters." };
  if (videoUrlRaw && !parseVideoEmbed(videoUrlRaw)) {
    return {
      ok: false,
      error: "Video URL must be a YouTube or Vimeo link (for example https://youtu.be/… or https://vimeo.com/…). Other links are not embedded.",
    };
  }
  const videoUrl = videoUrlRaw || null;
  const videoTitle = videoUrl ? (input.videoTitle ?? "").trim().slice(0, 140) || "Video tutorial" : null;

  const pdfMode = (HELP_PDF_MODES as readonly string[]).includes(input.pdfMode) ? (input.pdfMode as "GENERATED" | "UPLOADED") : "GENERATED";

  let rawBody: unknown;
  try {
    rawBody = JSON.parse(input.bodyJson || "{}");
  } catch {
    return { ok: false, error: "The structured content could not be read. Reload the editor and try again." };
  }
  if (!rawBody || typeof rawBody !== "object" || Array.isArray(rawBody)) {
    return { ok: false, error: "The structured content could not be read. Reload the editor and try again." };
  }
  const record = rawBody as Record<string, unknown>;
  if (record.sections !== undefined && !Array.isArray(record.sections)) {
    return { ok: false, error: "The structured content is malformed (sections)." };
  }
  if (Array.isArray(record.sections) && record.sections.length > HELP_MAX_SECTIONS) {
    return { ok: false, error: `A guide can have at most ${HELP_MAX_SECTIONS} sections.` };
  }
  if (record.faqs !== undefined && !Array.isArray(record.faqs)) {
    return { ok: false, error: "The structured content is malformed (FAQs)." };
  }
  if (Array.isArray(record.faqs) && record.faqs.length > HELP_MAX_FAQS) {
    return { ok: false, error: `A guide can have at most ${HELP_MAX_FAQS} FAQs.` };
  }
  const body = parseHelpBody(JSON.stringify(rawBody));
  const bodyJson = JSON.stringify(body);

  return {
    ok: true,
    data: {
      title,
      slug,
      category: input.category,
      summary,
      language,
      access,
      planIds,
      featured: Boolean(input.featured),
      sortOrder,
      videoUrl,
      videoTitle,
      pdfMode,
      bodyJson,
      readingMinutes: estimateReadingMinutes(body),
      sectionCount: body.sections.length,
    },
  };
}

export async function createGuideAction(input: HelpGuideInput): Promise<HelpAdminResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "You don’t have permission to manage help guides." };

  const normalized = await normalizeGuideInput(input);
  if (!normalized.ok) return { ok: false, error: normalized.error };
  const data = normalized.data;

  const clash = await db.helpGuide.findUnique({ where: { slug: data.slug }, select: { id: true } });
  if (clash) {
    return { ok: false, error: `The slug “${data.slug}” is already used by another guide. Choose a different slug.` };
  }

  const created = await db.helpGuide.create({
    data: {
      slug: data.slug,
      title: data.title,
      category: data.category,
      summary: data.summary,
      language: data.language,
      readingMinutes: data.readingMinutes,
      bodyJson: data.bodyJson,
      status: "DRAFT",
      access: data.access,
      featured: data.featured,
      version: 1,
      sortOrder: data.sortOrder,
      videoUrl: data.videoUrl,
      videoTitle: data.videoTitle,
      pdfMode: "GENERATED",
      createdBy: admin.id,
      plans: data.planIds.length ? { create: data.planIds.map((planId) => ({ planId })) } : undefined,
    },
    select: { id: true, slug: true },
  });

  await logAudit({
    operatorId: admin.operatorId,
    userId: admin.id,
    action: "help.guide.created",
    entity: "HelpGuide",
    entityId: created.id,
    detail: { slug: created.slug, title: data.title, actor: admin.email },
  });
  revalidateHelp(created.slug);
  return {
    ok: true,
    id: created.id,
    slug: created.slug,
    version: 1,
    message: "Draft saved. Preview it, upload a PDF or thumbnail if needed, then publish when ready.",
  };
}

export async function updateGuideAction(id: string, input: HelpGuideInput): Promise<HelpAdminResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "You don’t have permission to manage help guides." };

  const existing = await db.helpGuide.findUnique({
    where: { id },
    include: { plans: { select: { planId: true } } },
  });
  if (!existing) return { ok: false, error: "That guide could not be found." };

  const normalized = await normalizeGuideInput(input);
  if (!normalized.ok) return { ok: false, error: normalized.error };
  const data = normalized.data;

  if (data.pdfMode === "UPLOADED" && !existing.pdfAssetId) {
    return { ok: false, error: "Upload an approved PDF in the PDF manual panel before choosing “Uploaded PDF”." };
  }

  const clash = await db.helpGuide.findFirst({
    where: { slug: data.slug, id: { not: id } },
    select: { id: true },
  });
  if (clash) {
    return { ok: false, error: `The slug “${data.slug}” is already used by another guide. Choose a different slug.` };
  }

  const prevPlans = existing.plans.map((plan) => plan.planId).sort().join(",");
  const nextPlans = data.planIds.join(",");
  const contentChanged =
    existing.title !== data.title ||
    existing.category !== data.category ||
    existing.summary !== data.summary ||
    existing.language !== data.language ||
    existing.access !== data.access ||
    existing.bodyJson !== data.bodyJson ||
    existing.videoUrl !== (data.videoUrl ?? null) ||
    existing.videoTitle !== (data.videoTitle ?? null) ||
    existing.pdfMode !== data.pdfMode ||
    prevPlans !== nextPlans;
  const bump = existing.status === "PUBLISHED" && contentChanged;
  const nextVersion = bump ? existing.version + 1 : existing.version;

  await db.helpGuide.update({
    where: { id },
    data: {
      slug: data.slug,
      title: data.title,
      category: data.category,
      summary: data.summary,
      language: data.language,
      readingMinutes: data.readingMinutes,
      bodyJson: data.bodyJson,
      access: data.access,
      featured: data.featured,
      sortOrder: data.sortOrder,
      videoUrl: data.videoUrl,
      videoTitle: data.videoTitle,
      pdfMode: data.pdfMode,
      version: nextVersion,
      plans: { deleteMany: {}, create: data.planIds.map((planId) => ({ planId })) },
    },
  });

  await logAudit({
    operatorId: admin.operatorId,
    userId: admin.id,
    action: "help.guide.updated",
    entity: "HelpGuide",
    entityId: id,
    detail: { slug: data.slug, version: nextVersion, versionBumped: bump, actor: admin.email },
  });
  revalidateHelp(data.slug);
  if (existing.slug !== data.slug) revalidateHelp(existing.slug);
  return {
    ok: true,
    id,
    slug: data.slug,
    version: nextVersion,
    message: bump
      ? `Saved. Because this guide is published, its version is now v${nextVersion} and the next PDF download reflects the update.`
      : "Saved.",
  };
}

export async function setGuideStatusAction(id: string, status: string): Promise<HelpAdminResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "You don’t have permission to manage help guides." };
  if (!isHelpStatus(status)) return { ok: false, error: "Unknown status." };

  const existing = await db.helpGuide.findUnique({
    where: { id },
    include: { plans: { select: { planId: true } } },
  });
  if (!existing) return { ok: false, error: "That guide could not be found." };

  const update: { status: string; publishedAt?: Date; pdfMode?: string } = { status };
  if (status === "PUBLISHED") {
    if (existing.summary.trim().length < 10) {
      return { ok: false, error: "Add a short summary before publishing." };
    }
    const body = parseHelpBody(existing.bodyJson);
    if (body.sections.length === 0 && !existing.pdfAssetId) {
      return { ok: false, error: "Add at least one written section or upload an approved PDF before publishing." };
    }
    if (existing.access === "PLANS" && existing.plans.length === 0) {
      return { ok: false, error: "Assign at least one plan before publishing a plan-restricted guide." };
    }
    if (existing.videoUrl && !parseVideoEmbed(existing.videoUrl)) {
      return { ok: false, error: "The video URL is not a supported YouTube or Vimeo link. Fix it before publishing." };
    }
    if (!existing.publishedAt) update.publishedAt = new Date();
    if (body.sections.length === 0 && existing.pdfAssetId) update.pdfMode = "UPLOADED";
  }

  await db.helpGuide.update({ where: { id }, data: update });
  await logAudit({
    operatorId: admin.operatorId,
    userId: admin.id,
    action: `help.guide.${status.toLowerCase()}`,
    entity: "HelpGuide",
    entityId: id,
    detail: { slug: existing.slug, from: existing.status, to: status, actor: admin.email },
  });
  revalidateHelp(existing.slug);
  const message =
    status === "PUBLISHED"
      ? `“${existing.title}” is now published and visible to eligible partners.`
      : status === "ARCHIVED"
        ? `“${existing.title}” was archived. Partners can no longer open it; past PDF downloads on their devices remain readable.`
        : `“${existing.title}” was moved back to draft and is hidden from partners.`;
  return { ok: true, id, slug: existing.slug, message };
}

export async function setGuideAssetAction(
  guideId: string,
  kind: "pdf" | "thumbnail",
  assetId: string | null,
): Promise<HelpAdminResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "You don’t have permission to manage help guides." };
  if (kind !== "pdf" && kind !== "thumbnail") return { ok: false, error: "Unknown asset type." };

  const existing = await db.helpGuide.findUnique({
    where: { id: guideId },
    select: { id: true, slug: true, status: true, version: true, pdfMode: true, pdfAssetId: true, thumbnailAssetId: true },
  });
  if (!existing) return { ok: false, error: "That guide could not be found." };

  const oldAssetId = kind === "pdf" ? existing.pdfAssetId : existing.thumbnailAssetId;
  let update: { pdfAssetId?: string | null; pdfMode?: string; thumbnailAssetId?: string | null; version?: number };
  let message: string;

  if (assetId) {
    const asset = await db.helpAsset.findUnique({ where: { id: assetId }, select: { id: true, kind: true, fileName: true } });
    if (!asset || asset.kind !== kind) {
      return { ok: false, error: "That uploaded file is no longer available. Upload it again." };
    }
    if (kind === "pdf") {
      const bump = existing.pdfAssetId !== asset.id && existing.status === "PUBLISHED";
      update = { pdfAssetId: asset.id, pdfMode: "UPLOADED", ...(bump ? { version: existing.version + 1 } : {}) };
      message = bump
        ? `Uploaded PDF attached as v${existing.version + 1}. Partners will download this approved PDF.`
        : "Uploaded PDF attached. The guide now serves this approved PDF.";
    } else {
      update = { thumbnailAssetId: asset.id };
      message = "Thumbnail updated.";
    }
  } else {
    if (kind === "pdf") {
      const bump = Boolean(existing.pdfAssetId) && existing.status === "PUBLISHED";
      update = { pdfAssetId: null, pdfMode: "GENERATED", ...(bump ? { version: existing.version + 1 } : {}) };
      message = "Uploaded PDF removed. The guide will generate its PDF from the written content.";
    } else {
      update = { thumbnailAssetId: null };
      message = "Thumbnail removed.";
    }
  }

  await db.helpGuide.update({ where: { id: guideId }, data: update });
  if (oldAssetId && oldAssetId !== assetId) await cleanupAsset(oldAssetId);

  await logAudit({
    operatorId: admin.operatorId,
    userId: admin.id,
    action: "help.guide.asset",
    entity: "HelpGuide",
    entityId: guideId,
    detail: { slug: existing.slug, kind, assetId: assetId ?? null, actor: admin.email },
  });
  revalidateHelp(existing.slug);
  return { ok: true, id: guideId, slug: existing.slug, message };
}

export async function deleteGuideAction(id: string): Promise<HelpAdminResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "You don’t have permission to manage help guides." };

  const existing = await db.helpGuide.findUnique({
    where: { id },
    select: { id: true, slug: true, title: true, pdfAssetId: true, thumbnailAssetId: true },
  });
  if (!existing) return { ok: false, error: "That guide could not be found." };

  await db.helpGuide.delete({ where: { id } });
  await Promise.all([cleanupAsset(existing.pdfAssetId), cleanupAsset(existing.thumbnailAssetId)]);

  await logAudit({
    operatorId: admin.operatorId,
    userId: admin.id,
    action: "help.guide.deleted",
    entity: "HelpGuide",
    entityId: id,
    detail: { slug: existing.slug, title: existing.title, actor: admin.email },
  });
  revalidateHelp(existing.slug);
  return { ok: true, message: `“${existing.title}” was deleted.` };
}

export interface HelpSettingsInput {
  contactEmail: string;
  contactPhone: string;
  contactHours: string;
  publicFreeGuides: boolean;
}

export async function saveHelpSettingsAction(input: HelpSettingsInput): Promise<HelpAdminResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "You don’t have permission to change help center settings." };

  const contactEmail = (input.contactEmail ?? "").trim().slice(0, 160);
  const contactPhone = (input.contactPhone ?? "").trim().slice(0, 60);
  const contactHours = (input.contactHours ?? "").trim().slice(0, 160);
  if (contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) {
    return { ok: false, error: "Enter a valid support email address, or leave it empty to use the platform default." };
  }

  const entries: Array<[string, string]> = [
    [HELP_SETTING_KEYS.contactEmail, contactEmail],
    [HELP_SETTING_KEYS.contactPhone, contactPhone],
    [HELP_SETTING_KEYS.contactHours, contactHours],
    [HELP_SETTING_KEYS.publicFreeGuides, input.publicFreeGuides ? "true" : "false"],
  ];
  await db.$transaction(
    entries.map(([key, value]) =>
      db.helpSetting.upsert({ where: { key }, update: { value }, create: { key, value } }),
    ),
  );

  await logAudit({
    operatorId: admin.operatorId,
    userId: admin.id,
    action: "help.settings.updated",
    entity: "HelpSetting",
    entityId: "help-center",
    detail: { publicFreeGuides: Boolean(input.publicFreeGuides), contactEmail: contactEmail || null, actor: admin.email },
  });
  revalidateHelp();
  return { ok: true, message: "Help center settings saved." };
}
