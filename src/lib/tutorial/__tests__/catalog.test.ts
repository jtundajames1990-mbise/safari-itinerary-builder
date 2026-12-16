import { describe, expect, it } from "vitest";
import {
  TUTORIAL_CATEGORIES,
  TUTORIAL_CATEGORY_IDS,
  TUTORIAL_LEVELS,
  TUTORIAL_MAX_STEPS,
  emptyGuide,
  formatDuration,
  guideHasContent,
  guideWordCount,
  isTutorialCategory,
  isTutorialLevel,
  isTutorialStatus,
  normalizeAppPath,
  normalizeYouTubeUrl,
  pairedLinesText,
  parsePairedLines,
  parseTutorialGuide,
  parseYouTubeId,
  serializeTutorialGuide,
  tutorialCategoryLabel,
  tutorialLevelLabel,
  tutorialSlugify,
  youTubeEmbedUrl,
  youTubeThumbnailUrl,
  youTubeWatchUrl,
} from "../catalog";

describe("tutorial taxonomy", () => {
  it("ships the seven learning-centre categories", () => {
    expect(TUTORIAL_CATEGORY_IDS).toEqual([
      "getting-started",
      "creating-itineraries",
      "pricing-quotations",
      "itinerary-design",
      "clients-bookings",
      "subscription-account",
      "troubleshooting-tips",
    ]);
    for (const category of TUTORIAL_CATEGORIES) {
      expect(category.blurb.length).toBeGreaterThan(20);
      expect(isTutorialCategory(category.id)).toBe(true);
      expect(tutorialCategoryLabel(category.id)).toBe(category.label);
    }
    expect(tutorialCategoryLabel("nope")).toBe("Tutorial");
    expect(tutorialCategoryLabel(null)).toBe("Tutorial");
  });

  it("guards level and status vocabulary", () => {
    expect(TUTORIAL_LEVELS.map((level) => level.id)).toEqual(["BEGINNER", "INTERMEDIATE", "ADVANCED"]);
    expect(isTutorialLevel("BEGINNER")).toBe(true);
    expect(isTutorialLevel("beginner")).toBe(false);
    expect(isTutorialLevel(undefined)).toBe(false);
    expect(tutorialLevelLabel("ADVANCED")).toBe("Advanced");
    expect(isTutorialStatus("PUBLISHED")).toBe(true);
    expect(isTutorialStatus("LIVE")).toBe(false);
  });

  it("formats durations the way the gallery shows them", () => {
    expect(formatDuration(8)).toBe("8 min");
    expect(formatDuration(0)).toBe("1 min");
    expect(formatDuration(60)).toBe("1h");
    expect(formatDuration(95)).toBe("1h 35min");
  });

  it("slugifies titles and keeps the fallback", () => {
    expect(tutorialSlugify("Build Your First Safari Itinerary")).toBe("build-your-first-safari-itinerary");
    expect(tutorialSlugify("  ")).toBe("tutorial");
    expect(tutorialSlugify("Ünïcödé — Trip Planning")).toBe("unicode-trip-planning");
  });
});

describe("parseYouTubeId", () => {
  it("accepts the link shapes an admin pastes", () => {
    expect(parseYouTubeId("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
    expect(parseYouTubeId("https://youtube.com/watch?v=dQw4w9WgXcQ&list=PL123&index=2")).toBe("dQw4w9WgXcQ");
    expect(parseYouTubeId("https://youtu.be/dQw4w9WgXcQ?t=45")).toBe("dQw4w9WgXcQ");
    expect(parseYouTubeId("https://www.youtube.com/embed/dQw4w9WgXcQ?start=10")).toBe("dQw4w9WgXcQ");
    expect(parseYouTubeId("https://m.youtube.com/shorts/dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
    expect(parseYouTubeId("https://www.youtube.com/live/dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
    expect(parseYouTubeId("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
    expect(parseYouTubeId("youtube.com/watch?v=dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
    expect(parseYouTubeId("  https://www.youtube.com/watch?v=dQw4w9WgXcQ  ")).toBe("dQw4w9WgXcQ");
  });

  it("rejects anything that is not a YouTube video", () => {
    expect(parseYouTubeId("")).toBeNull();
    expect(parseYouTubeId(null)).toBeNull();
    expect(parseYouTubeId(undefined)).toBeNull();
    expect(parseYouTubeId("not a link at all")).toBeNull();
    expect(parseYouTubeId("https://vimeo.com/123456789")).toBeNull();
    expect(parseYouTubeId("https://youtube.com/playlist?list=PLabcdef123")).toBeNull();
    expect(parseYouTubeId("https://www.youtube.com/watch?v=short")).toBeNull();
    expect(parseYouTubeId("https://www.youtube.com/watch?v=toolongid12345")).toBeNull();
    expect(parseYouTubeId("https://www.youtube.com/watch?v=bad!chars*")).toBeNull();
    expect(parseYouTubeId("javascript:alert(1)")).toBeNull();
    expect(parseYouTubeId("file:///etc/passwd")).toBeNull();
    expect(parseYouTubeId("https://evil.example.com/watch?v=dQw4w9WgXcQ")).toBeNull();
    expect(parseYouTubeId("https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ")).toBeNull();
  });

  it("resolves a protocol-relative link only when its host is YouTube", () => {
    expect(parseYouTubeId("//youtu.be/dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
    expect(parseYouTubeId("//evil.example/dQw4w9WgXcQ")).toBeNull();
  });

  it("only ever emits privacy-enhanced embed, watch and thumbnail urls", () => {
    const id = "dQw4w9WgXcQ";
    expect(youTubeEmbedUrl(id)).toBe("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0");
    expect(youTubeWatchUrl(id)).toBe("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
    expect(youTubeThumbnailUrl(id)).toBe("https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg");
    expect(normalizeYouTubeUrl("https://youtu.be/dQw4w9WgXcQ", id)).toBe(youTubeWatchUrl(id));
    expect(youTubeEmbedUrl("../evil")).not.toContain("/embed/../");
  });
});

describe("normalizeAppPath", () => {
  it("keeps only known in-app destinations", () => {
    expect(normalizeAppPath("/itineraries/new")).toBe("/itineraries/new");
    expect(normalizeAppPath("/pricing?tab=services")).toBe("/pricing");
    expect(normalizeAppPath("/dashboard/")).toBe("/dashboard");
    expect(normalizeAppPath(null)).toBeNull();
    expect(normalizeAppPath("")).toBeNull();
    expect(normalizeAppPath("dashboard")).toBeNull();
    expect(normalizeAppPath("//evil.example")).toBeNull();
    expect(normalizeAppPath("https://evil.example/dashboard")).toBeNull();
    expect(normalizeAppPath("/settings\\..")).toBeNull();
    expect(normalizeAppPath("/api/users")).toBeNull();
  });
});

describe("written-guide parsing", () => {
  it("turns admin editor lines into structured steps and back", () => {
    const parsed = parsePairedLines("Open the day tab | Add the lodge name\nA title with no detail\n\n| orphan", 10);
    expect(parsed).toEqual([
      { left: "Open the day tab", right: "Add the lodge name" },
      { left: "A title with no detail", right: "" },
    ]);
    expect(pairedLinesText([{ title: "Open the day tab", detail: "Add the lodge name" }, { title: "A title with no detail", detail: "" }])).toBe(
      "Open the day tab | Add the lodge name\nA title with no detail",
    );
    expect(pairedLinesText([{ problem: "No rates", fix: "Fill pricing" }])).toBe("No rates | Fill pricing");
    expect(pairedLinesText([])).toBe("");
  });

  it("round-trips a guide through serialisation", () => {
    const { guide, json } = serializeTutorialGuide({
      objectivesText: "Build a 3-day trip\nPrice it per person",
      stepsText: "Open the builder | Click create itinerary\nAdd days | Name each day",
      checklistText: "Guests confirmed",
      tipsText: "Save before leaving the page",
      mistakesText: "Lost work | Press save first",
      appPath: "/itineraries/new",
      appLabel: "New itinerary",
      relatedSlugsText: "build-your-first-safari-itinerary, Pricing Basics",
    });
    expect(guide.steps).toHaveLength(2);
    expect(guide.appPath).toBe("/itineraries/new");
    // The field takes slugs, and any whitespace is a separator too, so a pasted
    // list of titles degrades into harmless fragments rather than a broken link.
    expect(guide.relatedSlugs).toEqual(["build-your-first-safari-itinerary", "pricing", "basics"]);

    const again = parseTutorialGuide(json);
    expect(again).toEqual(guide);
    expect(guideHasContent(again)).toBe(true);
    expect(guideWordCount(again)).toBeGreaterThan(10);
  });

  it("survives hostile or malformed stored json", () => {
    expect(parseTutorialGuide(null)).toEqual(emptyGuide());
    expect(parseTutorialGuide("{not json")).toEqual(emptyGuide());
    expect(parseTutorialGuide('"a string"')).toEqual(emptyGuide());
    expect(parseTutorialGuide("{}")).toEqual(emptyGuide());
    const junk = parseTutorialGuide(
      JSON.stringify({
        objectives: ["ok", 42, null, "", "x".repeat(900)],
        steps: [null, { detail: "no title" }, "Plain string step", { title: "Step", detail: 7 }],
        checklist: "not an array",
        tips: [],
        mistakes: [{ problem: "only a problem" }, { problem: "p", fix: "f" }],
        appPath: "//evil.example",
        appLabel: 12,
        relatedSlugs: ["../secret"],
      }),
    );
    expect(junk.objectives).toEqual(["ok", "x".repeat(600)]);
    expect(junk.steps).toEqual([
      { title: "Plain string step", detail: "" },
      { title: "Step", detail: "" },
    ]);
    expect(junk.checklist).toEqual([]);
    expect(junk.mistakes).toEqual([{ problem: "p", fix: "f" }]);
    expect(junk.appPath).toBeNull();
    expect(junk.appLabel).toBeNull();
    expect(junk.relatedSlugs).toEqual(["secret"]);
    expect(guideHasContent(junk)).toBe(true);
  });

  it("caps steps at the documented limit", () => {
    const many = Array.from({ length: TUTORIAL_MAX_STEPS + 20 }, (_, i) => `Step ${i + 1} | detail`).join("\n");
    const { guide } = serializeTutorialGuide({
      objectivesText: "",
      stepsText: many,
      checklistText: "",
      tipsText: "",
      mistakesText: "",
      appPath: "",
      appLabel: "",
      relatedSlugsText: "",
    });
    expect(guide.steps).toHaveLength(TUTORIAL_MAX_STEPS);
    expect(guideHasContent(guide)).toBe(true);
    expect(parseTutorialGuide(JSON.stringify(guide)).steps).toHaveLength(TUTORIAL_MAX_STEPS);
  });

  it("reports an empty guide as content-less", () => {
    expect(guideHasContent(emptyGuide())).toBe(false);
    expect(guideWordCount(emptyGuide())).toBe(0);
  });
});
