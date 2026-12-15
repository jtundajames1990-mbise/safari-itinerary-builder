import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import {
  isUploadKind,
  sanitizeFileName,
  UPLOAD_LIMITS,
  validateUpload,
} from "@/lib/subscription/uploads";

export const runtime = "nodejs";

/** Accepts a single multipart `file` + `kind` (logo | cover | document). */
export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Please sign in to upload files." }, { status: 401 });
  }

  const limit = rateLimit(`upload:${session.operatorId}`, 30, 10 * 60_000);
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
  if (!isUploadKind(kindRaw)) {
    return NextResponse.json({ ok: false, error: "Unknown upload type." }, { status: 400 });
  }
  const kind = kindRaw;
  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ ok: false, error: "Choose a file to upload." }, { status: 400 });
  }

  // Hard ceiling before buffering the body into memory.
  if (file.size > UPLOAD_LIMITS[kind].maxBytes + 1024) {
    const mb = Math.round(UPLOAD_LIMITS[kind].maxBytes / (1024 * 1024));
    return NextResponse.json(
      { ok: false, error: `${UPLOAD_LIMITS[kind].label} files must be ${mb} MB or smaller.` },
      { status: 413 },
    );
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const originalName = sanitizeFileName(file.name || "file");
  const check = validateUpload(kind, bytes, originalName);
  if (!check.ok || !check.mime) {
    return NextResponse.json({ ok: false, error: check.error ?? "Unsupported file." }, { status: 415 });
  }

  try {
    const upload = await db.upload.create({
      data: {
        operatorId: session.operatorId,
        kind,
        fileName: originalName,
        mimeType: check.mime,
        sizeBytes: bytes.length,
        data: Buffer.from(bytes),
      },
      select: { id: true, kind: true, fileName: true, mimeType: true, sizeBytes: true },
    });
    return NextResponse.json({ ok: true, upload }, { status: 201 });
  } catch (error) {
    console.error("[uploads] failed to store", error);
    return NextResponse.json({ ok: false, error: "The file could not be saved. Please try again." }, { status: 500 });
  }
}
