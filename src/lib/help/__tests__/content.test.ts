import { describe, expect, it } from "vitest";
import {
  ALL_PLANS,
  DEFAULT_HELP_GUIDES,
} from "../content";
import {
  HELP_CATEGORIES,
  HELP_MAX_FAQS,
  HELP_MAX_SECTIONS,
  countGuideWords,
  estimateReadingMinutes,
  isHelpAccessMode,
  isHelpCategory,
  parseVideoEmbed,
} from "../catalog";

describe("starter help content", () => {
  const slugs = new Set(DEFAULT_HELP_GUIDES.map((guide) => guide.slug));

  it("has unique, URL-safe slugs", () => {
    expect(slugs.size).toBe(DEFAULT_HELP_GUIDES.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9-]{2,80}$/);
  });

  it("covers every category and includes featured guides", () => {
    for (const category of HELP_CATEGORIES) {
      expect(DEFAULT_HELP_GUIDES.some((guide) => guide.category === category.id)).toBe(true);
    }
    expect(DEFAULT_HELP_GUIDES.filter((guide) => guide.featured).length).toBeGreaterThanOrEqual(3);
    expect(DEFAULT_HELP_GUIDES.length).toBeGreaterThanOrEqual(15);
  });

  it("keeps content valid and grounded in structured sections", () => {
    for (const guide of DEFAULT_HELP_GUIDES) {
      expect(isHelpCategory(guide.category)).toBe(true);
      expect(isHelpAccessMode(guide.access)).toBe(true);
      expect(guide.title.length).toBeGreaterThan(5);
      expect(guide.title.length).toBeLessThanOrEqual(140);
      expect(guide.summary.length).toBeGreaterThanOrEqual(10);
      expect(guide.summary.length).toBeLessThanOrEqual(400);
      expect(guide.language).toBe("English");
      expect(guide.planIds.length).toBeGreaterThan(0);
      for (const planId of guide.planIds) expect(ALL_PLANS).toContain(planId);
      expect(guide.body.sections.length).toBeGreaterThan(0);
      expect(guide.body.sections.length).toBeLessThanOrEqual(HELP_MAX_SECTIONS);
      expect(guide.body.faqs.length).toBeLessThanOrEqual(HELP_MAX_FAQS);
      for (const section of guide.body.sections) {
        expect(section.heading.trim().length).toBeGreaterThan(0);
        expect(section.paragraphs.length + section.steps.length + section.checklist.length).toBeGreaterThan(0);
        for (const step of section.steps) expect(step.title.trim().length).toBeGreaterThan(0);
        for (const entry of section.troubleshooting) {
          expect(entry.problem.trim().length).toBeGreaterThan(0);
          expect(entry.fix.trim().length).toBeGreaterThan(0);
        }
      }
      for (const faq of guide.body.faqs) {
        expect(faq.question.trim().length).toBeGreaterThan(0);
        expect(faq.answer.trim().length).toBeGreaterThan(0);
      }
      for (const related of guide.body.relatedSlugs) {
        expect(slugs.has(related)).toBe(true);
        expect(related).not.toBe(guide.slug);
      }
      if (guide.videoUrl) expect(parseVideoEmbed(guide.videoUrl)).not.toBeNull();
      expect(countGuideWords(guide.body)).toBeGreaterThan(80);
      expect(estimateReadingMinutes(guide.body)).toBeGreaterThanOrEqual(1);
      // Guard against oversized bodies that would bloat the DB row and PDF.
      expect(JSON.stringify(guide.body).length).toBeLessThan(60_000);
    }
  });

  it("documents the team guide as a paid-plan guide only", () => {
    const team = DEFAULT_HELP_GUIDES.find((guide) => guide.slug === "team-and-staff-accounts");
    expect(team).toBeTruthy();
    expect(team?.access).toBe("PLANS");
    expect(team?.planIds).not.toContain("starter");
  });

  it("marks the supplier module guide as free and truthful about the missing module", () => {
    const supplier = DEFAULT_HELP_GUIDES.find((guide) => guide.slug === "supplier-records-what-is-available-today");
    expect(supplier).toBeTruthy();
    expect(supplier?.access).toBe("FREE");
    const text = JSON.stringify(supplier?.body);
    expect(text.toLowerCase()).toContain("not yet");
  });
});
