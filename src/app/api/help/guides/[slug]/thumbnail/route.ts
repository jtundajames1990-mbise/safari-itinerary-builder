import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { isPlatformAdmin } from "@/lib/subscription/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Serves a guide's admin-uploaded thumbnail image. Published guide thumbnails are
 * public cover previews (never paid guide body content); unpublished guides are
 * visible only to signed-in platform admins.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug: rawSlug } = await params;
  const slug = rawSlug.trim().toLowerCase();
  if (!/^[a-z0-9-]{1,80}$/.test(slug)) return new Response("Not found", { status: 404 });

  const guide = await db.helpGuide.findUnique({
    where: { slug },
    select: {
      status: true,
      thumbnailAsset: { select: { mimeType: true, data: true } },
    },
  });
  if (!guide || !guide.thumbnailAsset) return new Response("Not found", { status: 404 });

  if (guide.status !== "PUBLISHED") {
    const session = await getSession();
    if (!session || !isPlatformAdmin(session)) return new Response("Not found", { status: 404 });
  }

  const body = new Uint8Array(guide.thumbnailAsset.data);
  return new Response(body, {
    status: 200,
    headers: {
      "content-type": guide.thumbnailAsset.mimeType,
      "content-length": String(body.byteLength),
      "content-disposition": "inline",
      "cache-control": guide.status === "PUBLISHED" ? "public, max-age=300" : "private, no-store",
      "x-content-type-options": "nosniff",
    },
  });
}
