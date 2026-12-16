import { describe, expect, it } from "vitest";
import { normalizeTutorialInput, tutorialPublishBlocker, type TutorialAdminInput } from "../admin";
import { TUTORIAL_MAX_STEPS, parseTutorialGuide } from "../catalog";

const PLANS = ["starter", "professional", "business_growth"];

function draft(overrides: Partial<TutorialAdminInput> = {}): TutorialAdminInput {
  return {
    title: "How to issue a quotation",
    slug: "",
    category: "pricing-quotations",
    level: "INTERMEDIATE",
    summary: "Turn a priced itinerary into a proposal the client can accept.",
    language: "English",
    durationMinutes: 8,
    youtubeUrl: "",
    comingSoon: true,
    access: "FREE",
    planIds: [],
    featured: false,
    sequence: 210,
    objectivesText: "Issue a proposal\nTrack its state",
    stepsText: "Open the pricing tab | Check every cost line\nPress Issue proposal | Choose the document type",
    checklistText: "Prices match the cost sheet",
    tipsText: "Re-issue a version instead of editing a sent proposal",
    mistakesText: "Sending the draft | Preview before you send",
    appPath: "/pricing",
    appLabel: "Pricing",
    relatedSlugsText: "calculate-the-total-package-price",
    ...overrides,
  };
}

describe("normalizeTutorialInput", () => {
  it("accepts a complete written lesson and keeps it honest about the video", () => {
    const result = normalizeTutorialInput(draft(), PLANS);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.slug).toBe("how-to-issue-a-quotation");
    expect(result.data.youtubeId).toBeNull();
    expect(result.data.youtubeUrl).toBeNull();
    expect(result.data.comingSoon).toBe(true);
    expect(result.data.hasGuide).toBe(true);
    expect(result.data.stepCount).toBe(2);
    expect(parseTutorialGuide(result.data.guideJson).appPath).toBe("/pricing");
  });

  it("rejects a non-YouTube link instead of storing a foreign player", () => {
    for (const url of ["https://vimeo.com/123456789", "not a link", "javascript:alert(1)", "https://evil.example/watch?v=dQw4w9WgXcQ"]) {
      const result = normalizeTutorialInput(draft({ youtubeUrl: url }), PLANS);
      expect(result.ok, url).toBe(false);
      if (result.ok) continue;
      expect(result.error).toMatch(/not a YouTube video link/);
    }
  });

  it("stores the id plus a canonical watch url and clears coming soon", () => {
    const result = normalizeTutorialInput(draft({ youtubeUrl: "https://youtu.be/dQw4w9WgXcQ?t=30", comingSoon: false }), PLANS);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.youtubeId).toBe("dQw4w9WgXcQ");
    expect(result.data.youtubeUrl).toBe("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
    expect(result.data.comingSoon).toBe(false);
  });

  it("forces coming soon whenever no video id was parsed", () => {
    const result = normalizeTutorialInput(draft({ comingSoon: false }), PLANS);
    expect(result.ok && result.data.comingSoon).toBe(true);
  });

  it("validates the fields an admin can leave blank", () => {
    expect(normalizeTutorialInput(draft({ title: "  " }), PLANS)).toMatchObject({ ok: false });
    expect(normalizeTutorialInput(draft({ title: "x".repeat(141) }), PLANS)).toMatchObject({ ok: false });
    expect(normalizeTutorialInput(draft({ summary: "too short" }), PLANS)).toMatchObject({ ok: false });
    expect(normalizeTutorialInput(draft({ summary: "y".repeat(401) }), PLANS)).toMatchObject({ ok: false });
    expect(normalizeTutorialInput(draft({ category: "made-up" }), PLANS)).toMatchObject({ ok: false });
    expect(normalizeTutorialInput(draft({ level: "EXPERT" }), PLANS)).toMatchObject({ ok: false });
    expect(normalizeTutorialInput(draft({ access: "EVERYONE" }), PLANS)).toMatchObject({ ok: false });
    expect(normalizeTutorialInput(draft({ durationMinutes: "0" }), PLANS)).toMatchObject({ ok: false });
    // A messy slug is repaired rather than rejected, so admins never see a
    // "invalid characters" error for something the platform can normalise.
    const messy = normalizeTutorialInput(draft({ slug: "Bad Slug!" }), PLANS);
    expect(messy.ok && messy.data.slug).toBe("bad-slug");
    expect(normalizeTutorialInput(draft({ youtubeUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ".padEnd(320, "x") }), PLANS)).toMatchObject({
      ok: false,
    });
  });

  it("defaults the language and clamps the numbers", () => {
    const result = normalizeTutorialInput(draft({ language: "   ", durationMinutes: 9000, sequence: -40 }), PLANS);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.language).toBe("English");
    expect(result.data.durationMinutes).toBe(600);
    expect(result.data.sequence).toBe(0);
  });

  it("only maps plans that exist and demands one for paid lessons", () => {
    const phantom = normalizeTutorialInput(draft({ access: "PLANS", planIds: ["professional", "ghost_plan"] }), PLANS);
    expect(phantom.ok && phantom.data.planIds).toEqual(["professional"]);

    const none = normalizeTutorialInput(draft({ access: "PLANS", planIds: ["ghost_plan"] }), PLANS);
    expect(none).toMatchObject({ ok: false });
    if (!none.ok) expect(none.error).toMatch(/at least one plan/i);
  });

  it("refuses an off-site in-app link and oversized guides", () => {
    expect(normalizeTutorialInput(draft({ appPath: "https://evil.example" }), PLANS)).toMatchObject({ ok: false });
    const tooMany = Array.from({ length: TUTORIAL_MAX_STEPS + 5 }, (_, i) => `Step ${i} | detail`).join("\n");
    expect(normalizeTutorialInput(draft({ stepsText: tooMany }), PLANS)).toMatchObject({ ok: false });
  });
});

describe("tutorialPublishBlocker", () => {
  const base = { summary: "Turn a priced itinerary into a proposal.", access: "FREE", planIds: [], youtubeUrl: null, youtubeId: null, hasGuide: true };

  it("publishes a written lesson but blocks an empty one", () => {
    expect(tutorialPublishBlocker(base)).toBeNull();
    expect(tutorialPublishBlocker({ ...base, hasGuide: false })).toMatch(/written guide or a linked YouTube video/);
  });

  it("allows a video-only lesson and a plan-mapped lesson", () => {
    expect(tutorialPublishBlocker({ ...base, hasGuide: false, youtubeId: "dQw4w9WgXcQ", youtubeUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" })).toBeNull();
    expect(tutorialPublishBlocker({ ...base, access: "PLANS", planIds: ["starter"] })).toBeNull();
  });

  it("keeps unfinished records out of the learning center", () => {
    expect(tutorialPublishBlocker({ ...base, summary: "short" })).toMatch(/summary/);
    expect(tutorialPublishBlocker({ ...base, access: "PLANS", planIds: [] })).toMatch(/at least one plan/);
    expect(tutorialPublishBlocker({ ...base, youtubeUrl: "https://vimeo.com/1", youtubeId: null })).toMatch(/no longer a valid YouTube address/);
  });
});
