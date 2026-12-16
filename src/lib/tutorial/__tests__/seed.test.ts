import { beforeEach, describe, expect, it, vi } from "vitest";

interface Row {
  slug: string;
  status: string;
  comingSoon: boolean;
  youtubeId: string | null;
  youtubeUrl: string | null;
  access: string;
  sequence: number;
  guideJson: string;
  publishedAt: Date | null;
}

const state = vi.hoisted(() => ({ rows: [] as unknown[] }));

vi.mock("@/lib/db", () => ({
  db: {
    tutorial: {
      findMany: vi.fn(async () => state.rows.map((row) => ({ slug: (row as Row).slug }))),
      create: vi.fn(async ({ data }: { data: Row }) => {
        state.rows.push(data);
        return { id: `tut_${data.slug}` };
      }),
    },
  },
}));

import { ensureTutorialsSeeded } from "../seed";
import { parseTutorialGuide } from "../catalog";

beforeEach(() => {
  state.rows = [];
});

describe("ensureTutorialsSeeded", () => {
  it("publishes all 45 lessons without inventing a single video", async () => {
    const created = await ensureTutorialsSeeded();
    expect(created).toBe(45);
    expect(state.rows).toHaveLength(45);
    for (const row of state.rows as Row[]) {
      expect(row.youtubeId).toBeNull();
      expect(row.youtubeUrl).toBeNull();
      expect(row.comingSoon).toBe(true);
      expect(row.status).toBe("PUBLISHED");
      expect(row.access).toBe("FREE");
      expect(row.publishedAt).toBeInstanceOf(Date);
      const guide = parseTutorialGuide(row.guideJson);
      expect(guide.steps.length).toBeGreaterThan(2);
      expect(guide.objectives.length).toBeGreaterThan(2);
    }
  });

  it("assigns the recommended learning-path sequence with room to insert", async () => {
    await ensureTutorialsSeeded();
    const sequences = (state.rows as Row[]).map((row) => row.sequence);
    expect(sequences).toEqual([...sequences].sort((a, b) => a - b));
    expect(new Set(sequences).size).toBe(45);
    expect(sequences[0]).toBeGreaterThanOrEqual(10);
  });

  it("is idempotent and never overwrites an admin's edits", async () => {
    await ensureTutorialsSeeded();
    const edited = state.rows[0] as Row;
    edited.status = "DRAFT";
    edited.comingSoon = false;
    edited.youtubeId = "dQw4w9WgXcQ";
    edited.youtubeUrl = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";

    const second = await ensureTutorialsSeeded();
    expect(second).toBe(0);
    expect(state.rows).toHaveLength(45);
    expect(state.rows[0]).toMatchObject({ status: "DRAFT", comingSoon: false, youtubeId: "dQw4w9WgXcQ" });
  });

  it("only adds lessons that are genuinely missing", async () => {
    state.rows = [{ slug: "introduction-to-the-safari-itinerary-builder" }];
    expect(await ensureTutorialsSeeded()).toBe(44);
    expect(state.rows).toHaveLength(45);
  });
});
