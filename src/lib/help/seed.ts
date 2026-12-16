/**
 * Idempotent seeding of the default Help & Training Center guides.
 * Runs once when the HelpGuide table is empty; existing guides are never overwritten.
 */
import { db } from "../db";
import { estimateReadingMinutes } from "./catalog";
import { DEFAULT_HELP_GUIDES } from "./content";

export async function ensureHelpSeeded(): Promise<number> {
  const existing = await db.helpGuide.count();
  if (existing > 0) return 0;

  let knownPlanIds = new Set<string>();
  try {
    const plans = await db.plan.findMany({ select: { id: true } });
    knownPlanIds = new Set(plans.map((plan) => plan.id));
  } catch (error) {
    console.error("[help:seed] could not load plans; guides will be created without plan links", error);
  }

  const now = new Date();
  let created = 0;
  for (const seed of DEFAULT_HELP_GUIDES) {
    const linkedPlans = seed.planIds.filter((planId) => knownPlanIds.has(planId));
    try {
      await db.helpGuide.create({
        data: {
          slug: seed.slug,
          title: seed.title,
          category: seed.category,
          summary: seed.summary,
          language: seed.language,
          readingMinutes: estimateReadingMinutes(seed.body),
          bodyJson: JSON.stringify(seed.body),
          status: "PUBLISHED",
          access: seed.access,
          featured: seed.featured,
          version: 1,
          sortOrder: seed.sortOrder,
          videoUrl: seed.videoUrl,
          videoTitle: seed.videoTitle,
          pdfMode: "GENERATED",
          publishedAt: now,
          plans: linkedPlans.length > 0 ? { create: linkedPlans.map((planId) => ({ planId })) } : undefined,
        },
      });
      created += 1;
    } catch (error) {
      // A concurrent seeder may have created the same slug first.
      console.error(`[help:seed] skipped ${seed.slug}`, error);
    }
  }
  return created;
}
