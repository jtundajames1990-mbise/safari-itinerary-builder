import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";

export const runtime = "nodejs";

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Please sign in to manage uploads." }, { status: 401 });
  }
  const { id } = await params;

  try {
    const upload = await db.upload.findUnique({ where: { id }, select: { id: true, operatorId: true } });
    if (!upload || upload.operatorId !== session.operatorId) {
      return NextResponse.json({ ok: false, error: "Upload not found." }, { status: 404 });
    }

    const profile = await db.partnerProfile.findUnique({ where: { operatorId: session.operatorId } });
    if (profile) {
      if (profile.logoUploadId === id) {
        await db.partnerProfile.update({ where: { id: profile.id }, data: { logoUploadId: null } });
      }
      if (profile.coverUploadId === id) {
        await db.partnerProfile.update({ where: { id: profile.id }, data: { coverUploadId: null } });
      }
    }

    await db.upload.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[uploads] failed to delete", error);
    return NextResponse.json({ ok: false, error: "The file could not be removed. Please try again." }, { status: 500 });
  }
}
