import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { isPlatformAdmin } from "@/lib/subscription/config";
import { detectMime, sanitizeFileName } from "@/lib/subscription/uploads";
import { HELP_LIMITS } from "@/lib/help/catalog";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type AdminAssetKind = "pdf" | "thumbnail";

const ASSET_RULES: Record<AdminAssetKind, { maxBytes: number; mimes: string[]; label: string; error: string }> = {
  pdf: {
    maxBytes: HELP_LIMITS.pdfMaxBytes,
    mimes: ["application/pdf"],
    label: "PDF manual",
    error: "Unsupported file type. Upload a PDF file for a guide manual.",
  },
  thumbnail: {
    maxBytes: HELP_LIMITS.thumbnailMaxBytes,
    mimes: ["image/jpeg", "image/png", "image/webp"],
    label: "Thumbnail image",
    error: "Unsupported file type. Upload a JPG, PNG or WebP image for a thumbnail.",
  },
};

function isAssetKind(value: unknown): value is AdminAssetKind {
  return value === "pdf" || value === "thumbnail";
}

/** Admin-only upload for Help & Training Center assets (PDF manuals and thumbnails). */
export async function POST(request: Request) {
  const session = await getSession();
  if (!session || !isPlatformAdmin(session)) {
    return NextResponse.json({ ok: false, error: "Not found." }, { status: 404 });
  }

  const limit = rateLimit(`help-asset:${session.id}`, 40, 10 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many uploads in a short time. Please wait a few minutes and try again." },
      { status: 429 },
    );
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ ok: false, error: "The upload could not be read. Please try again." }, { status: 400 });
  }

  const kindRaw = form.get("kind");
  if (!isAssetKind(kindRaw)) {
    return NextResponse.json({ ok: false, error: "Unknown upload type." }, { status: 400 });
  }
  const rule = ASSET_RULES[kindRaw];
  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ ok: false, error: "Choose a file to upload." }, { status: 400 });
  }
  if (file.size > rule.maxBytes + 1024) {
    const mb = Math.round(rule.maxBytes / (1024 * 1024));
    return NextResponse.json({ ok: false, error: `${rule.label} files must be ${mb} MB or smaller.` }, { status: 413 });
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes.length === 0) {
    return NextResponse.json({ ok: false, error: "The selected file is empty." }, { status: 400 });
  }
  if (bytes.length > rule.maxBytes) {
    const mb = Math.round(rule.maxBytes / (1024 * 1024));
    return NextResponse.json({ ok: false, error: `${rule.label} files must be ${mb} MB or smaller.` }, { status: 413 });
  }
  const mime = detectMime(bytes);
  if (!mime || !rule.mimes.includes(mime)) {
    return NextResponse.json({ ok: false, error: rule.error }, { status: 415 });
  }

  try {
    const asset = await db.helpAsset.create({
      data: {
        kind: kindRaw,
        fileName: sanitizeFileName(file.name || (kindRaw === "pdf" ? "guide.pdf" : "thumbnail.png")),
        mimeType: mime,
        sizeBytes: bytes.length,
        data: Buffer.from(bytes),
        uploadedBy: session.id,
      },
      select: { id: true, kind: true, fileName: true, mimeType: true, sizeBytes: true },
    });
    return NextResponse.json({ ok: true, asset }, { status: 201 });
  } catch (error) {
    console.error("[help:assets] failed to store asset", error);
    return NextResponse.json({ ok: false, error: "The file could not be saved. Please try again." }, { status: 500 });
  }
}
