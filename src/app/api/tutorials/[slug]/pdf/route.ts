import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { getContactConfig } from "@/lib/subscription/config";
import { parseTutorialGuide, tutorialCategoryLabel, tutorialLevelLabel } from "@/lib/tutorial/catalog";
import { getTutorialEntitlement, resolveTutorialAccessFor, tutorialBadgeLabel } from "@/lib/tutorial/access";
import { getHelpCenterSettings } from "@/lib/help/service";
import { isTutorialSlug, verifyTutorialDownload } from "@/lib/tutorial/tokens";
import { renderTutorialPdf } from "@/lib/tutorial/pdf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function text(message: string, status: number) {
  return new NextResponse(message, {
    status,
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
  });
}

/**
 * Generates the written guide for one lesson. The access rules are re-evaluated on
 * every request, and the signed link must match the caller's own session, so a
 * shared or stale URL cannot unlock a lesson.
 */
export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const ip = clientIp(request.headers);
  if (!rateLimit(`tutorial-pdf:ip:${ip}`, 60, 10 * 60_000).allowed) {
    return text("Too many downloads in a short time. Please wait a few minutes and try again.", 429);
  }

  const { slug: rawSlug } = await params;
  const slug = rawSlug.trim().toLowerCase();
  if (!isTutorialSlug(slug)) return text("Lesson not found.", 404);

  const tutorial = await db.tutorial.findUnique({
    where: { slug },
    include: { plans: { select: { planId: true } } },
  });
  if (!tutorial) return text("Lesson not found.", 404);

  const session = await getSession();
  const [entitlement, settings] = await Promise.all([getTutorialEntitlement(), getHelpCenterSettings()]);
  const access = await resolveTutorialAccessFor(
    { status: tutorial.status, access: tutorial.access, planIds: tutorial.plans.map((plan) => plan.planId) },
    entitlement,
    settings.publicFreeGuides,
  );
  if (!access.allowed) return text(access.message, 403);

  const url = new URL(request.url);
  const uidParam = url.searchParams.get("uid") ?? "";
  const expectedUid = session?.id ?? "anon";
  if (!uidParam || uidParam !== expectedUid) {
    return text(
      "This download link was issued for a different session. Open the lesson and select Download written guide again.",
      403,
    );
  }
  const verdict = verifyTutorialDownload({
    slug,
    uid: expectedUid,
    exp: url.searchParams.get("exp"),
    sig: url.searchParams.get("sig"),
  });
  if (!verdict.ok) {
    return text(
      verdict.reason === "expired"
        ? "This download link has expired. Return to the lesson and select Download written guide to get a fresh link."
        : "This download link is invalid. Return to the lesson and select Download written guide to get a fresh link.",
      403,
    );
  }
  if (!rateLimit(`tutorial-pdf:user:${expectedUid}`, 30, 10 * 60_000).allowed) {
    return text("Too many downloads in a short time. Please wait a few minutes and try again.", 429);
  }

  try {
    const guide = parseTutorialGuide(tutorial.guideJson);
    const hasBody =
      guide.objectives.length > 0 ||
      guide.steps.length > 0 ||
      guide.checklist.length > 0 ||
      guide.tips.length > 0 ||
      guide.mistakes.length > 0;
    if (!hasBody) {
      return text("This lesson does not have a written guide yet. An administrator needs to draft it in the tutorial editor.", 409);
    }

    const relatedSlugs = guide.relatedSlugs.slice(0, 6);
    const relatedRows = relatedSlugs.length
      ? await db.tutorial.findMany({
          where: { slug: { in: relatedSlugs }, status: "PUBLISHED" },
          select: { slug: true, title: true, durationMinutes: true },
        })
      : [];
    const relatedBySlug = new Map(relatedRows.map((row) => [row.slug, row]));
    const related = relatedSlugs
      .map((relatedSlug) => relatedBySlug.get(relatedSlug))
      .filter((row): row is { slug: string; title: string; durationMinutes: number } => Boolean(row));

    const contact = settings.contact;
    const fallback = getContactConfig();
    const buffer = await renderTutorialPdf({
      tutorial: {
        slug: tutorial.slug,
        title: tutorial.title,
        categoryLabel: tutorialCategoryLabel(tutorial.category),
        summary: tutorial.summary,
        language: tutorial.language,
        levelLabel: tutorialLevelLabel(tutorial.level),
        durationMinutes: tutorial.durationMinutes,
        accessLabel: tutorialBadgeLabel(tutorial, access),
        updatedAt: tutorial.updatedAt,
        youtubeUrl: tutorial.youtubeUrl,
        comingSoon: tutorial.comingSoon,
        guide,
      },
      related,
      support: {
        email: contact.email ?? fallback.email,
        phone: contact.phone ?? fallback.phone,
        hours: contact.hours ?? fallback.hours,
      },
    });
    const bytes = new Uint8Array(buffer);
    return new NextResponse(bytes, {
      status: 200,
      headers: {
        "content-type": "application/pdf",
        "content-disposition": `attachment; filename="${slug}-written-guide.pdf"`,
        "cache-control": "private, no-store",
        "x-content-type-options": "nosniff",
        "content-length": String(bytes.byteLength),
      },
    });
  } catch (error) {
    console.error("[tutorial:pdf] failed to produce lesson PDF", slug, error);
    return text("The written guide could not be generated. Please try again in a moment.", 500);
  }
}
