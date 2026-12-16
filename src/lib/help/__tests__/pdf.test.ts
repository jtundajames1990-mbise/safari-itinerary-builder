import { describe, expect, it } from "vitest";
import { DEFAULT_HELP_GUIDES } from "../content";
import { pdfSafe, renderHelpPdf } from "../pdf";

describe("guide PDF helpers", () => {
  it("sanitises text for the built-in PDF fonts", () => {
    expect(pdfSafe("Pricing → Quotation")).toBe("Pricing -> Quotation");
    expect(pdfSafe("Step 1 ✓ done")).toBe("Step 1 done");
    expect(pdfSafe("“Smart” quotes — dash")).toBe('"Smart" quotes - dash');
    expect(pdfSafe("Wait… 10:00\u00A0EAT")).toBe("Wait... 10:00 EAT");
    expect(pdfSafe("Emoji 🦁 removed")).toBe("Emoji removed");
    expect(pdfSafe("  collapse   spaces\nnext line  ")).toBe("collapse spaces\nnext line");
  });

  it("renders a non-trivial PDF buffer from a seeded guide", async () => {
    const seed = DEFAULT_HELP_GUIDES[0];
    const related = DEFAULT_HELP_GUIDES
      .filter((guide) => guide.body.relatedSlugs.includes(guide.slug) || seed.body.relatedSlugs.includes(guide.slug))
      .slice(0, 2)
      .map((guide) => ({ slug: guide.slug, title: guide.title, readingMinutes: 4 }));
    const buffer = await renderHelpPdf({
      guide: {
        slug: seed.slug,
        title: seed.title,
        categoryLabel: "Getting started",
        summary: seed.summary,
        language: "English",
        readingMinutes: 5,
        accessLabel: "Free guide",
        version: 2,
        updatedAt: new Date("2026-12-15T10:00:00Z"),
        publishedAt: new Date("2026-12-01T10:00:00Z"),
        body: seed.body,
        videoUrl: null,
        videoTitle: null,
      },
      related,
      support: { email: "support@example.com", phone: "+255 700 000 000", hours: "Mon–Fri, 09:00–17:00 EAT" },
    });
    expect(Buffer.isBuffer(buffer)).toBe(true);
    expect(buffer.subarray(0, 5).toString("latin1")).toBe("%PDF-");
    expect(buffer.length).toBeGreaterThan(5000);
  }, 30_000);
});
