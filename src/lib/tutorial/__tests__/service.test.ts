import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({ db: {} }));

import { buildLearningSummary, sequenceNeighbors, type TutorialCard } from "../service";

function card(id: string, overrides: Partial<TutorialCard> = {}): TutorialCard {
  return {
    id,
    slug: `lesson-${id}`,
    title: `Lesson ${id}`,
    summary: "A short lesson summary for the card.",
    category: "getting-started",
    level: "BEGINNER",
    language: "English",
    durationMinutes: 6,
    youtubeId: null,
    thumbnailUrl: null,
    watchUrl: null,
    comingSoon: true,
    status: "PUBLISHED",
    access: "FREE",
    featured: false,
    sequence: Number(id) * 10,
    views: 0,
    updatedAt: "2026-12-16T00:00:00.000Z",
    publishedAt: "2026-12-01T00:00:00.000Z",
    planIds: [],
    completed: false,
    hasWrittenGuide: true,
    ...overrides,
  };
}

describe("sequenceNeighbors", () => {
  const cards = [card("2"), card("1"), card("3")];

  it("walks the recommended learning path by sequence, not by id", () => {
    const middle = sequenceNeighbors(cards, "2");
    expect(middle.position).toBe(2);
    expect(middle.total).toBe(3);
    expect(middle.previous?.id).toBe("1");
    expect(middle.next?.id).toBe("3");

    const first = sequenceNeighbors(cards, "1");
    expect(first.previous).toBeNull();
    expect(first.next?.id).toBe("2");

    const last = sequenceNeighbors(cards, "3");
    expect(last.next).toBeNull();
    expect(last.previous?.id).toBe("2");
  });

  it("stays safe for an unknown lesson", () => {
    expect(sequenceNeighbors(cards, "missing")).toEqual({ previous: null, next: null, position: 0, total: 3 });
    expect(sequenceNeighbors([], "1").total).toBe(0);
  });

  it("breaks sequence ties by title so the order is stable", () => {
    const tied = [card("b", { sequence: 10, title: "Zebra" }), card("a", { sequence: 10, title: "Antelope" })];
    expect(sequenceNeighbors(tied, "a").next?.id).toBe("b");
    expect(sequenceNeighbors(tied, "b").previous?.id).toBe("a");
  });
});

describe("buildLearningSummary", () => {
  const cards = [
    card("1", { sequence: 10, level: "BEGINNER" }),
    card("2", { sequence: 20, level: "INTERMEDIATE" }),
    card("3", { sequence: 30, level: "ADVANCED", featured: true }),
    card("4", { sequence: 40, status: "DRAFT" }),
    card("5", { sequence: 50, language: "Swahili" }),
  ];

  it("ignores drafts and archived lessons when counting the path", () => {
    const summary = buildLearningSummary(cards, new Map());
    expect(summary.totalPublished).toBe(4);
    expect(summary.completedCount).toBe(0);
    expect(summary.percentComplete).toBe(0);
    expect(summary.resume?.id).toBe("1");
    expect(summary.categoryCounts).toEqual({
      "getting-started": 4,
    });
  });

  it("resumes the lesson last opened but not finished", () => {
    const progress = new Map<string, { completed: boolean; lastViewedAt: number }>([
      ["1", { completed: true, lastViewedAt: 10 }],
      ["3", { completed: false, lastViewedAt: 99 }],
      ["2", { completed: false, lastViewedAt: 50 }],
    ]);
    const summary = buildLearningSummary(cards, progress);
    expect(summary.completedCount).toBe(1);
    expect(summary.inProgressCount).toBe(2);
    expect(summary.percentComplete).toBe(25);
    expect(summary.resume?.id).toBe("3");
  });

  it("falls back to the next sequenced lesson when nothing is in progress", () => {
    const progress = new Map([["1", { completed: true, lastViewedAt: 10 }]]);
    expect(buildLearningSummary(cards, progress).resume?.id).toBe("2");
  });

  it("reports completion honestly once everything is done", () => {
    const progress = new Map(cards.filter((c) => c.status === "PUBLISHED").map((c) => [c.id, { completed: true, lastViewedAt: 1 }]));
    const summary = buildLearningSummary(cards, progress);
    expect(summary.percentComplete).toBe(100);
    expect(summary.resume).toBeNull();
  });

  it("feeds the beginner path, featured rail, filters and category counts", () => {
    const summary = buildLearningSummary(cards, new Map());
    expect(summary.beginnerCards.map((item) => item.id)).toEqual(["1", "5"]);
    expect(summary.featuredCards.map((item) => item.id)).toEqual(["3"]);
    expect(summary.languages).toEqual(["English", "Swahili"]);
  });
});
