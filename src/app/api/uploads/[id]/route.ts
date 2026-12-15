import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { isPlatformAdmin } from "@/lib/subscription/config";

export const runtime = "nodejs";

/** Private file serving: only the owning workspace or a platform admin may read an upload. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) {
    return new Response("Unauthorized", { status: 401 });
  }
  const { id } = await params;

  const upload = await db.upload.findUnique({
    where: { id },
    select: { operatorId: true, fileName: true, mimeType: true, data: true },
  });
  if (!upload) {
    return new Response("Not found", { status: 404 });
  }
  if (upload.operatorId !== session.operatorId && !isPlatformAdmin(session)) {
    // 404 (not 403) so upload IDs from other workspaces are not disclosed.
    return new Response("Not found", { status: 404 });
  }

  const safeName = upload.fileName.replace(/["\\\r\n]/g, "_");
  const body = new Uint8Array(upload.data);
  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": upload.mimeType,
      "Content-Length": String(body.byteLength),
      "Content-Disposition": `inline; filename="${safeName}"`,
      "Cache-Control": "private, max-age=300",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
