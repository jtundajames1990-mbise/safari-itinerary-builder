/**
 * Idempotent seeding of the written guides for the Tutorials & Learning Center.
 *
 * Every lesson is created without a YouTube id and marked `comingSoon`, because no
 * real recording exists yet: the published page shows the written guide and an
 * honest "video coming soon" state instead of a placeholder player. Existing
 * records are never overwritten, so administrator edits survive later runs.
 */
import { db } from "../db";
import { normalizeAppPath, type TutorialGuide } from "./catalog";
import { LESSON_SEQUENCE_STEP, TUTORIAL_LESSONS, type LessonSeed } from "./lessons";

export function guideFromSeed(seed: LessonSeed): TutorialGuide {
  return {
    objectives: seed.objectives,
    steps: seed.steps.map(([title, detail]) => ({ title, detail })),
    checklist: seed.checklist,
    tips: seed.tips ?? [],
    mistakes: seed.mistakes?.map(([problem, fix]) => ({ problem, fix })) ?? [],
    appPath: seed.app ? normalizeAppPath(seed.app[0]) : null,
    appLabel: seed.app?.[1] ?? null,
    relatedSlugs: seed.related ?? [],
  };
}

export async function ensureTutorialsSeeded(): Promise<number> {
  const existing = await db.tutorial.findMany({ select: { slug: true } });
  const known = new Set(existing.map((row) => row.slug));
  const missing = TUTORIAL_LESSONS.filter((lesson) => !known.has(lesson.slug));
  if (missing.length === 0) return 0;

  const now = new Date();
  let created = 0;
  for (const lesson of missing) {
    const index = TUTORIAL_LESSONS.findIndex((entry) => entry.slug === lesson.slug);
    try {
      await db.tutorial.create({
        data: {
          slug: lesson.slug,
          title: lesson.title,
          summary: lesson.summary,
          category: lesson.category,
          level: lesson.level,
          language: "English",
          durationMinutes: lesson.minutes,
          youtubeUrl: null,
          youtubeId: null,
          guideJson: JSON.stringify(guideFromSeed(lesson)),
          status: "PUBLISHED",
          comingSoon: true,
          access: "FREE",
          featured: Boolean(lesson.featured),
          sequence: (index + 1) * LESSON_SEQUENCE_STEP,
          publishedAt: now,
        },
      });
      created += 1;
    } catch (error) {
      // A concurrent seeder may have created the same slug first.
      console.error(`[tutorial:seed] skipped ${lesson.slug}`, error);
    }
  }
  return created;
}
