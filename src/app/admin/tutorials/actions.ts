"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import { isPlatformAdmin } from "@/lib/subscription/config";
import type { TutorialStatus } from "@/lib/tutorial/catalog";
import { guideHasContent, isTutorialStatus, parseTutorialGuide } from "@/lib/tutorial/catalog";

export interface TutorialAdminResult {
  ok: boolean;
  error?: string;
  message?: string;
  id?: string;
  slug?: string;
}

export type { TutorialAdminInput } from "@/lib/tutorial/admin";
import { normalizeTutorialInput, tutorialPublishBlocker, type TutorialAdminInput, type TutorialNormalization } from "@/lib/tutorial/admin";

async function requireAdmin() {
  const user = await requireUser();
  if (!isPlatformAdmin(user)) return null;
  return user;
}

async function normalize(input: TutorialAdminInput): Promise<TutorialNormalization> {
  const plans = await db.plan.findMany({ select: { id: true } });
  return normalizeTutorialInput(input, plans.map((plan) => plan.id));
}

function revalidateTutorials(slug?: string) {
  revalidatePath("/tutorials");
  revalidatePath("/admin/tutorials");
  revalidatePath("/dashboard");
  if (slug) revalidatePath(`/tutorials/${slug}`);
}

export async function createTutorialAction(input: TutorialAdminInput): Promise<TutorialAdminResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "You don’t have permission to manage tutorials." };

  const normalized = await normalize(input);
  if (!normalized.ok) return { ok: false, error: normalized.error };
  const data = normalized.data;

  const clash = await db.tutorial.findUnique({ where: { slug: data.slug }, select: { id: true } });
  if (clash) return { ok: false, error: `The slug “${data.slug}” is already used by another lesson. Choose a different slug.` };

  const created = await db.tutorial.create({
    data: {
      slug: data.slug,
      title: data.title,
      summary: data.summary,
      category: data.category,
      level: data.level,
      language: data.language,
      durationMinutes: data.durationMinutes,
      youtubeUrl: data.youtubeUrl,
      youtubeId: data.youtubeId,
      guideJson: data.guideJson,
      status: "DRAFT",
      comingSoon: data.comingSoon,
      access: data.access,
      featured: data.featured,
      sequence: data.sequence,
      createdBy: admin.id,
      plans: data.planIds.length ? { create: data.planIds.map((planId) => ({ planId })) } : undefined,
    },
    select: { id: true, slug: true },
  });

  await logAudit({
    operatorId: admin.operatorId,
    userId: admin.id,
    action: "tutorial.created",
    entity: "Tutorial",
    entityId: created.id,
    detail: { slug: created.slug, title: data.title, actor: admin.email },
  });
  revalidateTutorials(created.slug);
  return {
    ok: true,
    id: created.id,
    slug: created.slug,
    message: "Draft lesson created. Paste the YouTube URL when the recording exists, then publish.",
  };
}

export async function updateTutorialAction(id: string, input: TutorialAdminInput): Promise<TutorialAdminResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "You don’t have permission to manage tutorials." };

  const existing = await db.tutorial.findUnique({
    where: { id },
    include: { plans: { select: { planId: true } } },
  });
  if (!existing) return { ok: false, error: "That lesson could not be found." };

  const normalized = await normalize(input);
  if (!normalized.ok) return { ok: false, error: normalized.error };
  const data = normalized.data;

  const clash = await db.tutorial.findFirst({ where: { slug: data.slug, id: { not: id } }, select: { id: true } });
  if (clash) return { ok: false, error: `The slug “${data.slug}” is already used by another lesson. Choose a different slug.` };

  const becameLive = !existing.youtubeId && Boolean(data.youtubeId);
  await db.tutorial.update({
    where: { id },
    data: {
      slug: data.slug,
      title: data.title,
      summary: data.summary,
      category: data.category,
      level: data.level,
      language: data.language,
      durationMinutes: data.durationMinutes,
      youtubeUrl: data.youtubeUrl,
      youtubeId: data.youtubeId,
      guideJson: data.guideJson,
      comingSoon: data.comingSoon,
      access: data.access,
      featured: data.featured,
      sequence: data.sequence,
      plans: { deleteMany: {}, create: data.planIds.map((planId) => ({ planId })) },
    },
  });

  await logAudit({
    operatorId: admin.operatorId,
    userId: admin.id,
    action: becameLive ? "tutorial.video.published" : "tutorial.updated",
    entity: "Tutorial",
    entityId: id,
    detail: { slug: data.slug, youtubeId: data.youtubeId, comingSoon: data.comingSoon, actor: admin.email },
  });
  revalidateTutorials(data.slug);
  if (existing.slug !== data.slug) revalidateTutorials(existing.slug);
  return {
    ok: true,
    id,
    slug: data.slug,
    message: becameLive
      ? "Saved. The YouTube video is now linked to this lesson and the thumbnail is generated from the video id."
      : "Saved.",
  };
}

export async function setTutorialStatusAction(id: string, status: string): Promise<TutorialAdminResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "You don’t have permission to manage tutorials." };
  if (!isTutorialStatus(status)) return { ok: false, error: "Unknown status." };
  const next: TutorialStatus = status;

  const existing = await db.tutorial.findUnique({
    where: { id },
    include: { plans: { select: { planId: true } } },
  });
  if (!existing) return { ok: false, error: "That lesson could not be found." };

  const update: { status: string; publishedAt?: Date; comingSoon?: boolean } = { status };
  if (next === "PUBLISHED") {
    const blocker = tutorialPublishBlocker({
      summary: existing.summary,
      access: existing.access,
      planIds: existing.plans.map((plan) => plan.planId),
      youtubeUrl: existing.youtubeUrl,
      youtubeId: existing.youtubeId,
      hasGuide: guideHasContent(parseTutorialGuide(existing.guideJson)),
    });
    if (blocker) return { ok: false, error: blocker };
    if (!existing.publishedAt) update.publishedAt = new Date();
    update.comingSoon = !existing.youtubeId;
  }

  await db.tutorial.update({ where: { id }, data: update });
  await logAudit({
    operatorId: admin.operatorId,
    userId: admin.id,
    action: `tutorial.${next.toLowerCase()}`,
    entity: "Tutorial",
    entityId: id,
    detail: { slug: existing.slug, from: existing.status, to: next, actor: admin.email },
  });
  revalidateTutorials(existing.slug);
  const message =
    next === "PUBLISHED"
      ? existing.youtubeId
        ? `“${existing.title}” is published with its video and visible to eligible partners.`
        : `“${existing.title}” is published as a written lesson and clearly marked “video coming soon”.`
      : next === "ARCHIVED"
        ? `“${existing.title}” was archived. Partners can no longer open it; PDFs already downloaded remain readable on their devices.`
        : `“${existing.title}” was moved back to draft and is hidden from partners.`;
  return { ok: true, id, slug: existing.slug, message };
}

/** Swaps a lesson's sequence with its neighbour in the recommended learning order. */
export async function moveTutorialAction(id: string, direction: "up" | "down"): Promise<TutorialAdminResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "You don’t have permission to manage tutorials." };
  if (direction !== "up" && direction !== "down") return { ok: false, error: "Unknown direction." };

  const current = await db.tutorial.findUnique({ where: { id }, select: { id: true, slug: true, sequence: true } });
  if (!current) return { ok: false, error: "That lesson could not be found." };

  const neighbour = await db.tutorial.findFirst({
    where:
      direction === "up"
        ? { sequence: { lt: current.sequence } }
        : { sequence: { gt: current.sequence } },
    orderBy: direction === "up" ? { sequence: "desc" } : { sequence: "asc" },
    select: { id: true, sequence: true },
  });
  if (!neighbour) return { ok: false, error: direction === "up" ? "This is already the first lesson." : "This is already the last lesson." };

  await db.$transaction([
    db.tutorial.update({ where: { id: current.id }, data: { sequence: neighbour.sequence } }),
    db.tutorial.update({ where: { id: neighbour.id }, data: { sequence: current.sequence } }),
  ]);

  await logAudit({
    operatorId: admin.operatorId,
    userId: admin.id,
    action: "tutorial.reordered",
    entity: "Tutorial",
    entityId: id,
    detail: { slug: current.slug, direction, swappedWith: neighbour.id, actor: admin.email },
  });
  revalidateTutorials(current.slug);
  return { ok: true, id, message: direction === "up" ? "Moved one place earlier in the sequence." : "Moved one place later in the sequence." };
}

export async function toggleTutorialFlagAction(id: string, flag: "featured" | "comingSoon"): Promise<TutorialAdminResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "You don’t have permission to manage tutorials." };
  if (flag !== "featured" && flag !== "comingSoon") return { ok: false, error: "Unknown flag." };

  const existing = await db.tutorial.findUnique({ where: { id }, select: { id: true, slug: true, featured: true, comingSoon: true, youtubeId: true } });
  if (!existing) return { ok: false, error: "That lesson could not be found." };

  if (flag === "comingSoon" && existing.youtubeId) {
    return { ok: false, error: "This lesson already has a linked video. Remove the YouTube URL first if the video was withdrawn." };
  }
  const value = flag === "featured" ? !existing.featured : !existing.comingSoon;
  await db.tutorial.update({ where: { id }, data: { [flag]: value } });
  await logAudit({
    operatorId: admin.operatorId,
    userId: admin.id,
    action: `tutorial.${flag}`,
    entity: "Tutorial",
    entityId: id,
    detail: { slug: existing.slug, value, actor: admin.email },
  });
  revalidateTutorials(existing.slug);
  return {
    ok: true,
    id,
    message: flag === "featured"
      ? value
        ? "Marked as a featured lesson on the learning center home page."
        : "Removed from featured lessons."
      : value
        ? "Marked as video coming soon."
        : "Unmarked coming soon.",
  };
}

export async function deleteTutorialAction(id: string): Promise<TutorialAdminResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "You don’t have permission to manage tutorials." };

  const existing = await db.tutorial.findUnique({
    where: { id },
    select: { id: true, slug: true, title: true },
  });
  if (!existing) return { ok: false, error: "That lesson could not be found." };

  // Progress rows belong to the lesson record; Prisma's relation has no cascade on
  // SQLite mirrors, so clear them explicitly before deleting the lesson.
  await db.tutorialProgress.deleteMany({ where: { tutorialId: id } });
  await db.tutorialPlan.deleteMany({ where: { tutorialId: id } });
  await db.tutorial.delete({ where: { id } });

  await logAudit({
    operatorId: admin.operatorId,
    userId: admin.id,
    action: "tutorial.deleted",
    entity: "Tutorial",
    entityId: id,
    detail: { slug: existing.slug, title: existing.title, actor: admin.email },
  });
  revalidateTutorials(existing.slug);
  return { ok: true, message: `“${existing.title}” was deleted.` };
}

export interface TutorialFormState {
  ok?: boolean;
  error?: string;
  message?: string;
  id?: string;
  slug?: string;
  created?: boolean;
}

function inputFromForm(formData: FormData): TutorialAdminInput {
  const read = (key: string) => String(formData.get(key) ?? "");
  return {
    title: read("title"),
    slug: read("slug"),
    category: read("category"),
    level: read("level"),
    summary: read("summary"),
    language: read("language"),
    durationMinutes: read("durationMinutes"),
    youtubeUrl: read("youtubeUrl"),
    comingSoon: formData.get("comingSoon") === "on",
    access: read("access"),
    planIds: formData.getAll("planIds").map(String),
    featured: formData.get("featured") === "on",
    sequence: read("sequence"),
    objectivesText: read("objectivesText"),
    stepsText: read("stepsText"),
    checklistText: read("checklistText"),
    tipsText: read("tipsText"),
    mistakesText: read("mistakesText"),
    appPath: read("appPath"),
    appLabel: read("appLabel"),
    relatedSlugsText: read("relatedSlugsText"),
  };
}

/**
 * Single POST handler for the lesson editor so the form also works without client
 * JavaScript. Returns field-level feedback instead of navigating away, so a rejected
 * save never discards what the admin typed.
 */
export async function saveTutorialFormAction(
  _prev: TutorialFormState,
  formData: FormData,
): Promise<TutorialFormState> {
  const id = String(formData.get("id") ?? "").trim();
  const input = inputFromForm(formData);
  if (id) {
    const result = await updateTutorialAction(id, input);
    return result.ok
      ? { ok: true, id, slug: result.slug, message: result.message ?? "Saved." }
      : { error: result.error ?? "The lesson could not be saved." };
  }
  const result = await createTutorialAction(input);
  return result.ok
    ? { ok: true, id: result.id, slug: result.slug, created: true, message: result.message ?? "Draft lesson created." }
    : { error: result.error ?? "The lesson could not be created." };
}

/** List and editor quick actions, driven by plain forms so they work without JS. */
export async function quickTutorialAction(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "").trim();
  const op = String(formData.get("op") ?? "").trim();
  if (!id) return;
  let result: TutorialAdminResult;
  switch (op) {
    case "publish":
      result = await setTutorialStatusAction(id, "PUBLISHED");
      break;
    case "draft":
      result = await setTutorialStatusAction(id, "DRAFT");
      break;
    case "archive":
      result = await setTutorialStatusAction(id, "ARCHIVED");
      break;
    case "featured":
      result = await toggleTutorialFlagAction(id, "featured");
      break;
    case "coming-soon":
      result = await toggleTutorialFlagAction(id, "comingSoon");
      break;
    case "up":
      result = await moveTutorialAction(id, "up");
      break;
    case "down":
      result = await moveTutorialAction(id, "down");
      break;
    case "delete":
      result = await deleteTutorialAction(id);
      break;
    default:
      result = { ok: false, error: "Unknown action." };
  }
  const notice = result.ok ? result.message ?? "Done." : result.error ?? "That action could not be completed.";
  const params = new URLSearchParams({ notice: notice.slice(0, 300) });
  if (!result.ok) params.set("level", "error");
  redirect(`/admin/tutorials?${params.toString()}`);
}
