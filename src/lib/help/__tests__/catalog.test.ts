import { describe, expect, it } from "vitest";
import {
  accessBadgeLabel,
  emptyGuideBody,
  emptySection,
  estimateReadingMinutes,
  guideSlugify,
  helpCategoryLabel,
  isHelpAccessMode,
  isHelpCategory,
  isHelpStatus,
  parseHelpBody,
  parseVideoEmbed,
  HELP_MAX_FAQS,
  HELP_MAX_SECTIONS,
} from "../catalog";

describe("help catalog helpers", () => {
  it("validates categories, statuses and access modes", () => {
    expect(isHelpCategory("itinerary-builder")).toBe(true);
    expect(isHelpCategory("unknown")).toBe(false);
    expect(isHelpCategory(null)).toBe(false);
    expect(helpCategoryLabel("pricing-quotation")).toBe("Pricing & Quotation");
    expect(helpCategoryLabel("nope")).toBe("Help guide");
    expect(isHelpStatus("PUBLISHED")).toBe(true);
    expect(isHelpStatus("LIVE")).toBe(false);
    expect(isHelpAccessMode("FREE")).toBe(true);
    expect(isHelpAccessMode("PLANS")).toBe(true);
    expect(isHelpAccessMode("PREMIUM")).toBe(false);
  });

  it("slugifies titles safely", () => {
    expect(guideSlugify("Build Your First Itinerary!")).toBe("build-your-first-itinerary");
    expect(guideSlugify("  Café & Résumé → guide  ")).toBe("cafe-resume-guide");
    expect(guideSlugify("!!!")).toBe("guide");
    expect(guideSlugify(`a${"b".repeat(120)}`).length).toBeLessThanOrEqual(80);
  });

  it("parses invalid or empty bodies into an empty structure", () => {
    expect(parseHelpBody(null)).toEqual(emptyGuideBody());
    expect(parseHelpBody("")).toEqual(emptyGuideBody());
    expect(parseHelpBody("not json")).toEqual(emptyGuideBody());
    expect(parseHelpBody("[]")).toEqual(emptyGuideBody());
    expect(parseHelpBody("{}")).toEqual(emptyGuideBody());
  });

  it("tolerates messy input and drops empty entries", () => {
    const raw = JSON.stringify({
      sections: [
        null,
        "nope",
        { heading: "", paragraphs: [], steps: [], checklist: [] },
        {
          id: "intro",
          heading: "  Intro  ",
          paragraphs: [" one ", "", 42],
          steps: ["Do the thing", { title: "  ", detail: "x" }, { title: "Next", detail: " Details " }],
          checklist: ["a", "  "],
          example: { title: "", lines: ["line"] },
          troubleshooting: [{ problem: "P", fix: "" }, { problem: "Broken", fix: "Fixed" }],
          note: "  keep  ",
        },
      ],
      faqs: [{ question: "Q?", answer: "A" }, { question: "Q2", answer: "" }, "junk"],
      relatedSlugs: ["Pricing-Costs!", " pricing-costs "],
      supportNote: "  Reach us  ",
    });
    const body = parseHelpBody(raw);
    expect(body.sections).toHaveLength(1);
    const section = body.sections[0];
    expect(section.heading).toBe("Intro");
    expect(section.paragraphs).toEqual(["one"]);
    expect(section.steps).toEqual([
      { title: "Do the thing", detail: "" },
      { title: "Next", detail: "Details" },
    ]);
    expect(section.checklist).toEqual(["a"]);
    expect(section.example).toEqual({ title: "Example from the interface", lines: ["line"] });
    expect(section.troubleshooting).toEqual([{ problem: "Broken", fix: "Fixed" }]);
    expect(section.note).toBe("keep");
    expect(body.faqs).toEqual([{ question: "Q?", answer: "A" }]);
    expect(body.relatedSlugs).toEqual(["pricing-costs", "pricing-costs"]);
    expect(body.supportNote).toBe("Reach us");
  });

  it("dedupes section ids and enforces section/faq limits", () => {
    const sections = Array.from({ length: HELP_MAX_SECTIONS + 5 }, (_, i) => ({
      id: "same",
      heading: `Section ${i}`,
      paragraphs: ["text"],
    }));
    const faqs = Array.from({ length: HELP_MAX_FAQS + 5 }, (_, i) => ({ question: `Q${i}`, answer: "A" }));
    const body = parseHelpBody(JSON.stringify({ sections, faqs }));
    expect(body.sections).toHaveLength(HELP_MAX_SECTIONS);
    expect(new Set(body.sections.map((section) => section.id)).size).toBe(HELP_MAX_SECTIONS);
    expect(body.sections[0].id).toBe("same");
    expect(body.sections[1].id).toBe("same-2");
    expect(body.faqs).toHaveLength(HELP_MAX_FAQS);
  });

  it("falls back to a numbered heading when only paragraphs exist", () => {
    const body = parseHelpBody(JSON.stringify({ sections: [{ paragraphs: ["Only text"] }] }));
    expect(body.sections[0].heading).toBe("Section 1");
    expect(body.sections[0].id).toBe("section-1");
    expect(emptySection(2).id).toBe("section-3");
  });

  it("estimates reading minutes with a floor of 1", () => {
    expect(estimateReadingMinutes(emptyGuideBody())).toBe(1);
    const short = { ...emptyGuideBody(), sections: [{ ...emptySection(), heading: "A", paragraphs: [Array(150).fill("word").join(" ")] }] };
    expect(estimateReadingMinutes(short)).toBe(1);
    const longer = { ...emptyGuideBody(), sections: [{ ...emptySection(), heading: "A", paragraphs: [Array(210).fill("word").join(" ")] }] };
    expect(estimateReadingMinutes(longer)).toBe(2);
  });

  it("builds privacy-friendly embeds only for YouTube and Vimeo", () => {
    expect(parseVideoEmbed("https://youtu.be/dQw4w9WgXcQ")).toEqual({
      provider: "youtube",
      id: "dQw4w9WgXcQ",
      embedUrl: "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
    });
    expect(parseVideoEmbed("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=30s")?.embedUrl).toBe(
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
    );
    expect(parseVideoEmbed("https://youtube.com/shorts/abc123XYZ_-")?.embedUrl).toBe(
      "https://www.youtube-nocookie.com/embed/abc123XYZ_-",
    );
    expect(parseVideoEmbed("https://www.youtube.com/embed/abc123XYZ_-")?.embedUrl).toBe(
      "https://www.youtube-nocookie.com/embed/abc123XYZ_-",
    );
    expect(parseVideoEmbed("https://vimeo.com/123456789")).toEqual({
      provider: "vimeo",
      id: "123456789",
      embedUrl: "https://player.vimeo.com/video/123456789",
    });
    expect(parseVideoEmbed("https://player.vimeo.com/video/123456789")?.provider).toBe("vimeo");

    expect(parseVideoEmbed(null)).toBeNull();
    expect(parseVideoEmbed("javascript:alert(1)")).toBeNull();
    expect(parseVideoEmbed("https://evil.example.com/watch?v=dQw4w9WgXcQ")).toBeNull();
    expect(parseVideoEmbed("https://youtu.be/short")).toBeNull();
    expect(parseVideoEmbed("https://www.youtube.com/watch")).toBeNull();
    expect(parseVideoEmbed("https://vimeo.com/notavideo")).toBeNull();
    expect(parseVideoEmbed("ftp://vimeo.com/123456789")).toBeNull();
  });

  it("labels access badges consistently", () => {
    expect(
      accessBadgeLabel({ access: "FREE", status: "PUBLISHED" }, { allowed: true, reason: "FREE", label: "Free guide", message: "" }),
    ).toBe("Free guide");
    expect(
      accessBadgeLabel(
        { access: "PLANS", status: "PUBLISHED" },
        { allowed: true, reason: "INCLUDED", label: "Included in Professional", message: "" },
      ),
    ).toBe("Included in Professional");
    expect(
      accessBadgeLabel(
        { access: "PLANS", status: "DRAFT" },
        { allowed: true, reason: "PREVIEW", label: "Admin preview", message: "" },
      ),
    ).toBe("Admin preview");
    expect(
      accessBadgeLabel(
        { access: "FREE", status: "PUBLISHED" },
        { allowed: false, reason: "LOGIN_REQUIRED", label: "Sign in to access", message: "" },
      ),
    ).toBe("Sign in to access");
    expect(
      accessBadgeLabel(
        { access: "PLANS", status: "PUBLISHED" },
        { allowed: false, reason: "SUBSCRIPTION_INACTIVE", label: "Subscription inactive", message: "" },
      ),
    ).toBe("Subscription inactive");
    expect(
      accessBadgeLabel(
        { access: "PLANS", status: "PUBLISHED" },
        { allowed: false, reason: "PLAN_NOT_INCLUDED", label: "Not in current plan", message: "" },
      ),
    ).toBe("Not in current plan");
    expect(
      accessBadgeLabel(
        { access: "PLANS", status: "ARCHIVED" },
        { allowed: false, reason: "NOT_PUBLISHED", label: "Not published", message: "" },
      ),
    ).toBe("Not published");
  });
});
