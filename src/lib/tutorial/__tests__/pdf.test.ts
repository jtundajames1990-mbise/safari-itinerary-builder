import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({ db: {} }));

import { TUTORIAL_LESSONS } from "../lessons";
import { guideFromSeed } from "../seed";
import { tutorialCategoryLabel, tutorialLevelLabel } from "../catalog";
import { renderTutorialPdf } from "../pdf";

const lesson = TUTORIAL_LESSONS.find((item) => item.slug === "download-a-professional-pdf") ?? TUTORIAL_LESSONS[0];

function data(withVideo: boolean) {
  return {
    tutorial: {
      slug: lesson.slug,
      title: lesson.title,
      categoryLabel: tutorialCategoryLabel(lesson.category),
      summary: lesson.summary,
      language: "English",
      levelLabel: tutorialLevelLabel(lesson.level),
      durationMinutes: lesson.minutes,
      accessLabel: withVideo ? "Free tutorial" : "Free tutorial · video coming soon",
      updatedAt: new Date("2026-12-16T09:00:00Z"),
      youtubeUrl: withVideo ? "https://www.youtube.com/watch?v=dQw4w9WgXcQ" : null,
      comingSoon: !withVideo,
      guide: guideFromSeed(lesson),
    },
    related: (lesson.related ?? []).slice(0, 3).map((slug) => {
      const match = TUTORIAL_LESSONS.find((item) => item.slug === slug);
      return { slug, title: match?.title ?? slug, durationMinutes: match?.minutes ?? 8 };
    }),
    support: { email: "support@example.com", phone: "+255 700 000 000", hours: "Mon-Fri, 09:00-17:00 EAT" },
    generatedAt: new Date("2026-12-16T12:00:00Z"),
  };
}

describe("renderTutorialPdf", () => {
  it("produces a real PDF from a seeded written guide", async () => {
    const buffer = await renderTutorialPdf(data(false));
    expect(Buffer.isBuffer(buffer)).toBe(true);
    expect(buffer.subarray(0, 5).toString("latin1")).toBe("%PDF-");
    expect(buffer.length).toBeGreaterThan(5000);
  }, 60_000);

  it("renders the linked video url variant too", async () => {
    const buffer = await renderTutorialPdf(data(true));
    expect(buffer.subarray(0, 5).toString("latin1")).toBe("%PDF-");
    expect(buffer.length).toBeGreaterThan(5000);
  }, 60_000);
});
