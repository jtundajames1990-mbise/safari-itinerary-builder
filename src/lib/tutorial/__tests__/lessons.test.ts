import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({ db: {} }));

import {
  LESSON_SEQUENCE_STEP,
  TUTORIAL_LESSONS,
  type LessonSeed,
} from "../lessons";
import { guideFromSeed } from "../seed";
import {
  TUTORIAL_APP_PATHS,
  TUTORIAL_CATEGORY_IDS,
  TUTORIAL_SLUG_PATTERN,
  guideHasContent,
  guideWordCount,
  isTutorialLevel,
  parseTutorialGuide,
  serializeTutorialGuide,
} from "../catalog";

const EXPECTED_BY_CATEGORY: Record<string, number> = {
  "getting-started": 5,
  "creating-itineraries": 11,
  "pricing-quotations": 6,
  "itinerary-design": 7,
  "clients-bookings": 5,
  "subscription-account": 5,
  "troubleshooting-tips": 6,
};

const slugs = TUTORIAL_LESSONS.map((lesson) => lesson.slug);

describe("the 45-lesson library", () => {
  it("has exactly 45 lessons across the seven categories in path order", () => {
    expect(TUTORIAL_LESSONS).toHaveLength(45);
    for (const [category, count] of Object.entries(EXPECTED_BY_CATEGORY)) {
      expect(TUTORIAL_LESSONS.filter((lesson) => lesson.category === category), category).toHaveLength(count);
    }
    // The learning path runs A → G in the seeded order.
    const order = TUTORIAL_LESSONS.map((lesson) => lesson.category).filter(
      (value, index, all) => all.indexOf(value) === index,
    );
    expect(order).toEqual(TUTORIAL_CATEGORY_IDS);
  });

  it("keeps one unique, admin-editable record per lesson", () => {
    expect(new Set(slugs).size).toBe(45);
    for (const lesson of TUTORIAL_LESSONS) {
      expect(lesson.slug, lesson.title).toMatch(TUTORIAL_SLUG_PATTERN);
      expect(lesson.title.length, lesson.slug).toBeGreaterThan(8);
      expect(lesson.title.length, lesson.slug).toBeLessThanOrEqual(90);
      expect(lesson.summary.length, lesson.slug).toBeGreaterThanOrEqual(40);
      expect(lesson.summary.length, lesson.slug).toBeLessThanOrEqual(280);
      expect(isTutorialLevel(lesson.level), lesson.slug).toBe(true);
      expect(lesson.minutes).toBeGreaterThanOrEqual(3);
      expect(lesson.minutes).toBeLessThanOrEqual(45);
    }
  });

  it("keeps every lesson beginner-first at the front of the path", () => {
    expect(TUTORIAL_LESSONS.slice(0, 5).every((lesson) => lesson.level === "BEGINNER")).toBe(true);
    expect(TUTORIAL_LESSONS.filter((lesson) => lesson.level === "BEGINNER").length).toBeGreaterThan(15);
    expect(TUTORIAL_LESSONS.filter((lesson) => lesson.level === "ADVANCED").length).toBeGreaterThan(0);
  });

  it("writes a real guide for every lesson, not a placeholder", () => {
    for (const lesson of TUTORIAL_LESSONS) {
      expect(lesson.objectives.length, lesson.slug).toBeGreaterThanOrEqual(3);
      expect(lesson.steps.length, lesson.slug).toBeGreaterThanOrEqual(3);
      expect(lesson.checklist.length, lesson.slug).toBeGreaterThanOrEqual(3);
      expect(lesson.tips?.length ?? 0, lesson.slug).toBeGreaterThanOrEqual(2);
      expect(lesson.mistakes?.length ?? 0, lesson.slug).toBeGreaterThanOrEqual(2);
      for (const [title, detail] of lesson.steps) {
        expect(title.trim(), lesson.slug).toBeTruthy();
        expect(detail.trim().length, `${lesson.slug}: ${title}`).toBeGreaterThan(20);
      }
      const guide = guideFromSeed(lesson);
      expect(guideHasContent(guide), lesson.slug).toBe(true);
      expect(guideWordCount(guide), lesson.slug).toBeGreaterThanOrEqual(80);
      expect(guide.steps).toEqual(lesson.steps.map(([title, detail]) => ({ title, detail })));
    }
  });

  it("links each lesson to a screen that exists in the app", () => {
    for (const lesson of TUTORIAL_LESSONS) {
      expect(lesson.app, lesson.slug).toBeDefined();
      const [path, label] = lesson.app!;
      expect(TUTORIAL_APP_PATHS as readonly string[], lesson.slug).toContain(path);
      expect(label.trim().length, lesson.slug).toBeGreaterThan(2);
      expect(guideFromSeed(lesson).appPath).toBe(path);
    }
  });

  it("only cross-references lessons that exist, never itself", () => {
    const known = new Set(slugs);
    for (const lesson of TUTORIAL_LESSONS) {
      for (const related of lesson.related ?? []) {
        expect(known.has(related), `${lesson.slug} → ${related}`).toBe(true);
        expect(related).not.toBe(lesson.slug);
      }
      expect(lesson.related?.length ?? 0, lesson.slug).toBeLessThanOrEqual(6);
      expect(guideFromSeed(lesson).relatedSlugs).toEqual(lesson.related ?? []);
    }
  });

  it("stores no video links in the written content", () => {
    for (const lesson of TUTORIAL_LESSONS) {
      const text = JSON.stringify(lesson).toLowerCase();
      expect(text.includes("youtube"), lesson.slug).toBe(false);
      expect(text.includes("youtu.be"), lesson.slug).toBe(false);
      expect(text.includes("http://"), lesson.slug).toBe(false);
      expect(text.includes("]("), lesson.slug).toBe(false);
      const record = lesson as unknown as Record<string, unknown>;
      expect(record.youtubeId ?? null, lesson.slug).toBeNull();
      expect(record.youtubeUrl ?? null, lesson.slug).toBeNull();
    }
  });

  it("survives an editor round-trip so admin saves do not lose content", () => {
    for (const lesson of TUTORIAL_LESSONS) {
      const guide = guideFromSeed(lesson);
      const [appPath, appLabel] = lesson.app!;
      const seed: LessonSeed = { ...lesson, app: [appPath, appLabel] };
      const { json } = serializeTutorialGuide({
        objectivesText: seed.objectives.join("\n"),
        stepsText: seed.steps.map(([title, detail]) => `${title} | ${detail}`).join("\n"),
        checklistText: seed.checklist.join("\n"),
        tipsText: (seed.tips ?? []).join("\n"),
        mistakesText: (seed.mistakes ?? []).map(([problem, fix]) => `${problem} | ${fix}`).join("\n"),
        appPath,
        appLabel,
        relatedSlugsText: (seed.related ?? []).join(", "),
      });
      expect(parseTutorialGuide(json), lesson.slug).toEqual(guide);
    }
  });

  it("spaces the recommended sequence so lessons can be inserted later", () => {
    expect(LESSON_SEQUENCE_STEP).toBeGreaterThanOrEqual(10);
    TUTORIAL_LESSONS.forEach((_, index) => {
      expect((index + 1) * LESSON_SEQUENCE_STEP).toBeGreaterThan(index * LESSON_SEQUENCE_STEP);
    });
  });
});
