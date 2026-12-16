import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { getContactConfig } from "@/lib/subscription/config";
import {
  accessBadgeLabel,
  helpCategoryLabel,
  parseHelpBody,
} from "@/lib/help/catalog";
import { getHelpEntitlement, resolveGuideAccessFor } from "@/lib/help/access";
import { getHelpCenterSettings, incrementGuideDownloads } from "@/lib/help/service";
import { verifyHelpDownloadClaims } from "@/lib/help/tokens";
import { pdfSafe, renderHelpPdf, type HelpPdfRelated } from "@/lib/help/pdf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function text(message: string, status: number) {
  return new NextResponse(message, {
    status,
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
  });
}

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const ip = clientIp(request.headers);
  const ipLimit = rateLimit(`help-pdf:ip:${ip}`, 60, 10 * 60_000);
  if (!ipLimit.allowed) {
    return text("Too many downloads in a short time. Please wait a few minutes and try again.", 429);
  }

  const { slug: rawSlug } = await params;
  const slug = rawSlug.trim().toLowerCase();
  if (!/^[a-z0-9-]{1,80}$/.test(slug)) return text("Guide not found.", 404);

  const guide = await db.helpGuide.findUnique({
    where: { slug },
    include: {
      plans: { select: { planId: true } },
      pdfAsset: { select: { id: true, fileName: true, mimeType: true, data: true } },
    },
  });
  if (!guide) return text("Guide not found.", 404);

  const session = await getSession();
  const [entitlement, settings] = await Promise.all([getHelpEntitlement(), getHelpCenterSettings()]);
  const access = await resolveGuideAccessFor(
    { status: guide.status, access: guide.access, planIds: guide.plans.map((plan) => plan.planId) },
    entitlement,
    settings.publicFreeGuides,
  );
  if (!access.allowed) {
    return text(access.message, 403);
  }

  // Signed links are bound to the guide, the session user (or "anon" for public free guides) and a short expiry.
  const url = new URL(request.url);
  const uidParam = url.searchParams.get("uid") ?? "";
  const expParam = url.searchParams.get("exp") ?? "";
  const sigParam = url.searchParams.get("sig") ?? "";
  const expectedUid = session?.id ?? "anon";
  if (!uidParam || !expParam || !sigParam) {
    return text("This download link is missing its signature. Open the guide in the Help & Training Center and select Download PDF.", 403);
  }
  if (uidParam !== expectedUid) {
    return text("This download link was issued for a different session. Open the guide and select Download PDF again.", 403);
  }
  const verdict = verifyHelpDownloadClaims({ slug, uid: expectedUid, exp: expParam, sig: sigParam });
  if (!verdict.ok) {
    return text(
      verdict.reason === "expired"
        ? "This download link has expired. Return to the guide and select Download PDF to get a fresh link."
        : "This download link is invalid. Return to the guide and select Download PDF to get a fresh link.",
      403,
    );
  }

  const userLimit = rateLimit(`help-pdf:user:${expectedUid}`, 30, 10 * 60_000);
  if (!userLimit.allowed) {
    return text("Too many downloads in a short time. Please wait a few minutes and try again.", 429);
  }

  const baseHeaders = {
    "content-type": "application/pdf",
    "content-disposition": `inline; filename="${slug}-v${guide.version}.pdf"`,
    "cache-control": "private, no-store",
    "x-content-type-options": "nosniff",
  };

  try {
    let bytes: Uint8Array;
    if (guide.pdfMode === "UPLOADED" && guide.pdfAsset?.data) {
      bytes = new Uint8Array(guide.pdfAsset.data);
    } else {
      const body = parseHelpBody(guide.bodyJson);
      if (body.sections.length === 0) {
        return text("This guide does not have a PDF yet. An administrator needs to add content or upload a PDF.", 409);
      }
      const relatedRows = body.relatedSlugs.length
        ? await db.helpGuide.findMany({
            where: { slug: { in: body.relatedSlugs }, status: "PUBLISHED" },
            select: { slug: true, title: true, readingMinutes: true },
          })
        : [];
      const relatedBySlug = new Map(relatedRows.map((row) => [row.slug, row]));
      const related: HelpPdfRelated[] = body.relatedSlugs
        .map((relatedSlug) => relatedBySlug.get(relatedSlug))
        .filter((row): row is { slug: string; title: string; readingMinutes: number } => Boolean(row));
      const contact = settings.contact;
      const fallbackContact = getContactConfig();
      const buffer = await renderHelpPdf({
        guide: {
          slug: guide.slug,
          title: guide.title,
          categoryLabel: helpCategoryLabel(guide.category),
          summary: guide.summary,
          language: guide.language,
          readingMinutes: guide.readingMinutes,
          accessLabel: pdfSafe(accessBadgeLabel(guide, access)),
          version: guide.version,
          updatedAt: guide.updatedAt,
          publishedAt: guide.publishedAt,
          body,
          videoUrl: guide.videoUrl,
          videoTitle: guide.videoTitle,
          uploadedFileName: null,
        },
        related,
        support: {
          email: contact.email ?? fallbackContact.email,
          phone: contact.phone ?? fallbackContact.phone,
          hours: contact.hours ?? fallbackContact.hours,
        },
      });
      bytes = new Uint8Array(buffer);
    }

    await incrementGuideDownloads(guide.id);
    return new NextResponse(new Uint8Array(bytes), {
      status: 200,
      headers: { ...baseHeaders, "content-length": String(bytes.byteLength) },
    });
  } catch (error) {
    console.error("[help:pdf] failed to produce guide PDF", slug, error);
    return text("The guide PDF could not be generated. Please try again in a moment.", 500);
  }
}
