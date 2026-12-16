"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { getHelpEntitlement, resolveGuideAccessFor } from "@/lib/help/access";
import { getHelpCenterSettings } from "@/lib/help/service";

export interface HelpProgressState {
  ok?: boolean;
  error?: string;
  message?: string;
  completed?: boolean;
}

/** Marks a published, accessible guide as completed (or clears the mark) for the signed-in user. */
export async function toggleGuideComplete(guideId: string): Promise<HelpProgressState> {
  const session = await getSession();
  if (!session) return { error: "Sign in to track your progress." };

  const guide = await db.helpGuide.findUnique({
    where: { id: guideId },
    include: { plans: { select: { planId: true } } },
  });
  if (!guide) return { error: "Guide not found." };
  if (guide.status !== "PUBLISHED") return { error: "This guide is not published yet." };

  const [entitlement, settings] = await Promise.all([getHelpEntitlement(), getHelpCenterSettings()]);
  const access = await resolveGuideAccessFor(
    { status: guide.status, access: guide.access, planIds: guide.plans.map((plan) => plan.planId) },
    entitlement,
    settings.publicFreeGuides,
  );
  if (!access.allowed) return { error: "This guide is not available to your account." };

  const key = { guideId_userId: { guideId: guide.id, userId: session.id } };
  const existing = await db.helpGuideProgress.findUnique({ where: key });
  if (existing) {
    await db.helpGuideProgress.delete({ where: { id: existing.id } });
  } else {
    await db.helpGuideProgress.create({ data: { guideId: guide.id, userId: session.id } });
  }
  revalidatePath("/help");
  revalidatePath(`/help/${guide.slug}`);
  return {
    ok: true,
    completed: !existing,
    message: existing ? "Marked as not completed." : "Marked as completed.",
  };
}

/** Form-action wrapper for the guide page progress toggle (progressive enhancement). */
export async function toggleGuideCompleteForm(guideId: string, _formData: FormData): Promise<void> {
  void _formData;
  await toggleGuideComplete(guideId);
}
