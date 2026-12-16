"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { getHelpCenterSettings } from "@/lib/help/service";
import { getTutorialEntitlement, resolveTutorialAccessFor } from "@/lib/tutorial/access";
import { setTutorialComplete } from "@/lib/tutorial/service";

export interface TutorialProgressState {
  ok?: boolean;
  error?: string;
  message?: string;
  completed?: boolean;
}

/**
 * Marks a published, accessible lesson complete for the signed-in user. Completion
 * is always a deliberate press: watching or opening a lesson never marks it done.
 */
export async function toggleTutorialComplete(tutorialId: string): Promise<TutorialProgressState> {
  const session = await getSession();
  if (!session) return { error: "Sign in to track your progress." };

  const tutorial = await db.tutorial.findUnique({
    where: { id: tutorialId },
    include: {
      plans: { select: { planId: true } },
      progress: { where: { userId: session.id }, select: { completed: true } },
    },
  });
  if (!tutorial) return { error: "Lesson not found." };
  if (tutorial.status !== "PUBLISHED") return { error: "This lesson is not published yet." };

  const [entitlement, settings] = await Promise.all([getTutorialEntitlement(), getHelpCenterSettings()]);
  const access = await resolveTutorialAccessFor(
    { status: tutorial.status, access: tutorial.access, planIds: tutorial.plans.map((plan) => plan.planId) },
    entitlement,
    settings.publicFreeGuides,
  );
  if (!access.allowed) return { error: "This lesson is not available to your account." };

  const completed = !tutorial.progress?.some((entry) => entry.completed);
  await setTutorialComplete(tutorial.id, session.id, completed);
  revalidatePath("/tutorials");
  revalidatePath(`/tutorials/${tutorial.slug}`);
  return {
    ok: true,
    completed,
    message: completed ? "Marked as completed." : "Marked as not completed.",
  };
}

/** Form-action wrapper so the progress toggle works without client JavaScript. */
export async function toggleTutorialCompleteForm(tutorialId: string, _formData: FormData): Promise<void> {
  void _formData;
  await toggleTutorialComplete(tutorialId);
}
