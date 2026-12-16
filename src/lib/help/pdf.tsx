/**
 * Server-side PDF rendering for Help & Training Center guides.
 * Uses the standard PDF fonts only (no network, no embedded binaries) so the
 * same document generates reliably in local dev and on Vercel.
 */
import React from "react";
import { Document, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import type { HelpGuideBody } from "./catalog";

const C = {
  forest: "#1E3A2F",
  forestSoft: "#2F4A3D",
  gold: "#B08D57",
  goldInk: "#7A5E33",
  ink: "#26231E",
  muted: "#6F685B",
  line: "#E4DBC9",
  ivory: "#F8F4EB",
  cream: "#FCFAF5",
};

const styles = StyleSheet.create({
  page: {
    paddingTop: 40,
    paddingHorizontal: 44,
    paddingBottom: 66,
    fontFamily: "Helvetica",
    fontSize: 9.6,
    color: C.ink,
    lineHeight: 1.5,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: C.line,
    marginBottom: 18,
  },
  brandName: { fontFamily: "Times-Bold", fontSize: 14, color: C.forest },
  brandTag: { fontSize: 6.8, letterSpacing: 1.4, textTransform: "uppercase", color: C.muted, marginTop: 2 },
  headerRight: { alignItems: "flex-end" },
  headerLabel: { fontSize: 7.2, letterSpacing: 1.6, textTransform: "uppercase", color: C.gold },
  headerMeta: { fontSize: 7.6, color: C.muted, marginTop: 2 },
  eyebrow: { fontSize: 7.6, fontFamily: "Helvetica-Bold", letterSpacing: 1.8, textTransform: "uppercase", color: C.gold },
  title: { fontFamily: "Times-Bold", fontSize: 25, color: C.ink, marginTop: 6, lineHeight: 1.18 },
  summary: { fontSize: 10.6, color: C.muted, marginTop: 8, lineHeight: 1.5 },
  metaRow: { flexDirection: "row", flexWrap: "wrap", marginTop: 14 },
  metaChip: {
    backgroundColor: C.ivory,
    borderWidth: 0.6,
    borderColor: C.line,
    borderRadius: 10,
    paddingHorizontal: 9,
    paddingVertical: 4,
    marginRight: 6,
    marginBottom: 6,
  },
  metaChipText: { fontSize: 7.8, color: C.forestSoft },
  copyNote: {
    marginTop: 8,
    backgroundColor: C.cream,
    borderWidth: 0.6,
    borderColor: C.line,
    borderRadius: 4,
    padding: 10,
    fontSize: 8,
    color: C.muted,
    lineHeight: 1.5,
  },
  videoNote: { fontSize: 8.2, color: C.forestSoft, marginTop: 6 },
  toc: {
    marginTop: 18,
    backgroundColor: C.cream,
    borderWidth: 0.6,
    borderColor: C.line,
    borderRadius: 4,
    padding: 12,
  },
  tocTitle: {
    fontFamily: "Helvetica-Bold",
    fontSize: 7.6,
    letterSpacing: 1.3,
    textTransform: "uppercase",
    color: C.muted,
    marginBottom: 6,
  },
  tocRow: { flexDirection: "row", marginTop: 2.5 },
  tocNum: { width: 20, fontSize: 8.6, color: C.gold, fontFamily: "Helvetica-Bold" },
  tocText: { flex: 1, fontSize: 8.8, color: C.ink },
  section: { marginTop: 18 },
  sectionHead: { flexDirection: "row", alignItems: "flex-start", marginBottom: 6 },
  sectionNum: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: C.forest,
    color: "#FDFBF6",
    fontFamily: "Helvetica-Bold",
    fontSize: 9,
    textAlign: "center",
    paddingTop: 6,
    marginRight: 8,
  },
  sectionTitle: { flex: 1, fontFamily: "Times-Bold", fontSize: 15, color: C.forest, lineHeight: 1.25, paddingTop: 1 },
  paragraph: { marginBottom: 6, color: C.ink },
  subLabel: {
    fontFamily: "Helvetica-Bold",
    fontSize: 7.4,
    letterSpacing: 1.2,
    textTransform: "uppercase",
    color: C.muted,
    marginTop: 8,
    marginBottom: 4,
  },
  stepRow: { flexDirection: "row", marginBottom: 6 },
  stepNum: { width: 18, fontSize: 9.2, fontFamily: "Helvetica-Bold", color: C.gold },
  stepBody: { flex: 1 },
  stepTitle: { fontFamily: "Helvetica-Bold", fontSize: 9.4, color: C.ink },
  stepDetail: { fontSize: 9.2, color: C.muted, marginTop: 1, lineHeight: 1.48 },
  checkRow: { flexDirection: "row", marginBottom: 3.5 },
  checkDot: { width: 12, fontSize: 9.2, color: C.gold },
  checkText: { flex: 1, fontSize: 9.2, color: C.ink, lineHeight: 1.45 },
  exampleBox: {
    marginTop: 8,
    backgroundColor: C.ivory,
    borderWidth: 0.6,
    borderColor: C.line,
    borderRadius: 4,
    padding: 10,
  },
  exampleTitle: {
    fontFamily: "Helvetica-Bold",
    fontSize: 7.4,
    letterSpacing: 1.2,
    textTransform: "uppercase",
    color: C.goldInk,
    marginBottom: 5,
  },
  exampleLine: { fontFamily: "Courier", fontSize: 8.2, color: C.ink, marginBottom: 2.5, lineHeight: 1.45 },
  troubleBox: {
    marginTop: 8,
    borderWidth: 0.6,
    borderColor: C.line,
    borderRadius: 4,
    padding: 10,
  },
  troubleRow: { marginBottom: 6 },
  troubleProblem: { fontFamily: "Helvetica-Bold", fontSize: 9, color: C.ink },
  troubleFix: { fontSize: 9, color: C.muted, marginTop: 1.5, lineHeight: 1.48 },
  noteBox: {
    marginTop: 8,
    backgroundColor: C.cream,
    borderLeftWidth: 2,
    borderLeftColor: C.gold,
    borderRadius: 2,
    paddingVertical: 7,
    paddingHorizontal: 10,
  },
  noteLabel: { fontFamily: "Helvetica-Bold", fontSize: 7.2, letterSpacing: 1.2, textTransform: "uppercase", color: C.forest, marginBottom: 2 },
  noteText: { fontSize: 8.8, color: C.forestSoft, lineHeight: 1.48 },
  divider: { height: 0.6, backgroundColor: C.line, marginTop: 18, marginBottom: 2 },
  faqRow: { marginBottom: 9 },
  faqQ: { fontFamily: "Helvetica-Bold", fontSize: 9.8, color: C.ink },
  faqA: { fontSize: 9.2, color: C.muted, marginTop: 2, lineHeight: 1.5 },
  relatedRow: { flexDirection: "row", marginBottom: 4 },
  relatedDot: { width: 12, fontSize: 9.2, color: C.gold },
  relatedTitle: { fontFamily: "Helvetica-Bold", fontSize: 9.2, color: C.forest },
  relatedMeta: { fontSize: 8.4, color: C.muted },
  supportBox: {
    marginTop: 16,
    backgroundColor: C.forest,
    borderRadius: 5,
    padding: 14,
  },
  supportTitle: { fontFamily: "Times-Bold", fontSize: 12.5, color: "#FDFBF6", marginBottom: 4 },
  supportLine: { fontSize: 8.8, color: "#E9E3D5", marginTop: 2.5, lineHeight: 1.45 },
  supportStrong: { color: "#FDFBF6", fontFamily: "Helvetica-Bold" },
  footer: {
    position: "absolute",
    bottom: 26,
    left: 44,
    right: 44,
    borderTopWidth: 0.6,
    borderTopColor: C.line,
    paddingTop: 7,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  footerText: { fontSize: 6.8, color: C.muted },
  footerBrand: { fontSize: 6.8, color: C.forest, fontFamily: "Helvetica-Bold" },
  footerPage: { fontSize: 7.2, color: C.forestSoft, fontFamily: "Helvetica-Bold" },
});

/**
 * Standard PDF fonts cover WinAnsi only. Map characters used in the UI copy
 * (arrows, check marks) to plain equivalents so long text never breaks a page.
 */
export function pdfSafe(input: string): string {
  return input
    .replace(/[\u2192\u2794\u27A1]/g, "->")
    .replace(/[\u2190]/g, "<-")
    .replace(/[\u2191]/g, "up ")
    .replace(/[\u2193]/g, "down ")
    .replace(/[\u2197\u2198\u2713\u2714\u2610\u2611]/g, "")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/\u00A0/g, " ")
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, "")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

export interface HelpPdfRelated {
  slug: string;
  title: string;
  readingMinutes: number;
}

export interface HelpPdfData {
  guide: {
    slug: string;
    title: string;
    categoryLabel: string;
    summary: string;
    language: string;
    readingMinutes: number;
    accessLabel: string;
    version: number;
    updatedAt: Date;
    publishedAt: Date | null;
    body: HelpGuideBody;
    videoUrl: string | null;
    videoTitle: string | null;
    /** Present when the guide's PDF is a manually approved upload. */
    uploadedFileName?: string | null;
  };
  related: HelpPdfRelated[];
  support: { email: string | null; phone: string | null; hours: string | null };
  generatedAt?: Date;
}

function formatPdfDate(date: Date | null | undefined): string {
  if (!date) return "Not published";
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(date);
}

function Doc({ data }: { data: HelpPdfData }) {
  const { guide, related, support } = data;
  const body = guide.body;
  const showToc = body.sections.length >= 4;
  const supportConfigured = Boolean(support.email || support.phone || support.hours);
  const updated = formatPdfDate(guide.updatedAt);

  return (
    <Document
      title={`${guide.title} — Help & Training Center`}
      author="Things To Do and Safaris Marketplace"
      subject={`${guide.categoryLabel} guide · Version ${guide.version}`}
      creator="Things To Do and Safaris Marketplace"
    >
      <Page size="A4" style={styles.page}>
        <View style={styles.header} fixed>
          <View>
            <Text style={styles.brandName}>Things To Do and Safaris</Text>
            <Text style={styles.brandTag}>Marketplace · Help &amp; Training Center</Text>
          </View>
          <View style={styles.headerRight}>
            <Text style={styles.headerLabel}>User guide</Text>
            <Text style={styles.headerMeta}>
              {pdfSafe(guide.categoryLabel)} · v{guide.version}
            </Text>
          </View>
        </View>

        <Text style={styles.eyebrow}>{pdfSafe(guide.categoryLabel)}</Text>
        <Text style={styles.title}>{pdfSafe(guide.title)}</Text>
        <Text style={styles.summary}>{pdfSafe(guide.summary)}</Text>

        <View style={styles.metaRow}>
          <View style={styles.metaChip}>
            <Text style={styles.metaChipText}>Version {guide.version}</Text>
          </View>
          <View style={styles.metaChip}>
            <Text style={styles.metaChipText}>Last updated {pdfSafe(updated)}</Text>
          </View>
          <View style={styles.metaChip}>
            <Text style={styles.metaChipText}>{guide.readingMinutes} min read</Text>
          </View>
          <View style={styles.metaChip}>
            <Text style={styles.metaChipText}>Language: {pdfSafe(guide.language)}</Text>
          </View>
          <View style={styles.metaChip}>
            <Text style={styles.metaChipText}>{pdfSafe(guide.accessLabel)}</Text>
          </View>
        </View>

        <Text style={styles.copyNote}>
          This PDF is a snapshot of the guide as published on {pdfSafe(updated)}. Online guides are updated over time, so
          check the Help &amp; Training Center in your workspace for the latest version. Downloaded copies are saved to your
          device as ordinary files — once downloaded, they cannot be revoked remotely, and they remain readable even if your
          subscription later changes.{" "}
          {guide.uploadedFileName ? `This guide's manual is an approved PDF document (${pdfSafe(guide.uploadedFileName)}).` : ""}
        </Text>

        {guide.videoUrl ? (
          <Text style={styles.videoNote}>
            Video tutorial: {pdfSafe(guide.videoTitle || "Watch online")} — open the online guide to play it.
          </Text>
        ) : null}

        {showToc ? (
          <View style={styles.toc}>
            <Text style={styles.tocTitle}>Contents</Text>
            {body.sections.map((section, index) => (
              <View key={section.id} style={styles.tocRow}>
                <Text style={styles.tocNum}>{String(index + 1).padStart(2, "0")}</Text>
                <Text style={styles.tocText}>{pdfSafe(section.heading)}</Text>
              </View>
            ))}
            {body.faqs.length > 0 ? (
              <View style={styles.tocRow}>
                <Text style={styles.tocNum}>{String(body.sections.length + 1).padStart(2, "0")}</Text>
                <Text style={styles.tocText}>Frequently asked questions</Text>
              </View>
            ) : null}
          </View>
        ) : null}

        {body.sections.map((section, index) => (
          <View key={section.id} style={styles.section} wrap>
            <View style={styles.sectionHead} minPresenceAhead={30}>
              <Text style={styles.sectionNum}>{index + 1}</Text>
              <Text style={styles.sectionTitle}>{pdfSafe(section.heading)}</Text>
            </View>

            {section.paragraphs.map((paragraph, pIndex) => (
              <Text key={pIndex} style={styles.paragraph}>
                {pdfSafe(paragraph)}
              </Text>
            ))}

            {section.steps.length > 0 ? (
              <>
                <Text style={styles.subLabel}>Step by step</Text>
                {section.steps.map((step, sIndex) => (
                  <View key={sIndex} style={styles.stepRow}>
                    <Text style={styles.stepNum}>{sIndex + 1}.</Text>
                    <View style={styles.stepBody}>
                      <Text style={styles.stepTitle}>{pdfSafe(step.title)}</Text>
                      {step.detail ? <Text style={styles.stepDetail}>{pdfSafe(step.detail)}</Text> : null}
                    </View>
                  </View>
                ))}
              </>
            ) : null}

            {section.checklist.length > 0 ? (
              <>
                <Text style={styles.subLabel}>Checklist</Text>
                {section.checklist.map((item, cIndex) => (
                  <View key={cIndex} style={styles.checkRow}>
                    <Text style={styles.checkDot}>-</Text>
                    <Text style={styles.checkText}>{pdfSafe(item)}</Text>
                  </View>
                ))}
              </>
            ) : null}

            {section.example ? (
              <View style={styles.exampleBox}>
                <Text style={styles.exampleTitle}>{pdfSafe(section.example.title)}</Text>
                {section.example.lines.map((line, lIndex) => (
                  <Text key={lIndex} style={styles.exampleLine}>
                    {pdfSafe(line)}
                  </Text>
                ))}
              </View>
            ) : null}

            {section.troubleshooting.length > 0 ? (
              <View style={styles.troubleBox}>
                <Text style={styles.subLabel}>Troubleshooting</Text>
                {section.troubleshooting.map((entry, tIndex) => (
                  <View key={tIndex} style={styles.troubleRow}>
                    <Text style={styles.troubleProblem}>{pdfSafe(entry.problem)}</Text>
                    <Text style={styles.troubleFix}>{pdfSafe(entry.fix)}</Text>
                  </View>
                ))}
              </View>
            ) : null}

            {section.note ? (
              <View style={styles.noteBox}>
                <Text style={styles.noteLabel}>Good to know</Text>
                <Text style={styles.noteText}>{pdfSafe(section.note)}</Text>
              </View>
            ) : null}
          </View>
        ))}

        {body.faqs.length > 0 ? (
          <View style={styles.section} wrap>
            <View style={styles.divider} />
            <View style={styles.sectionHead} minPresenceAhead={30}>
              <Text style={styles.sectionNum}>{body.sections.length + 1}</Text>
              <Text style={styles.sectionTitle}>Frequently asked questions</Text>
            </View>
            {body.faqs.map((faq, fIndex) => (
              <View key={fIndex} style={styles.faqRow} wrap={false}>
                <Text style={styles.faqQ}>
                  Q{fIndex + 1}. {pdfSafe(faq.question)}
                </Text>
                <Text style={styles.faqA}>{pdfSafe(faq.answer)}</Text>
              </View>
            ))}
          </View>
        ) : null}

        {related.length > 0 ? (
          <View style={styles.section} wrap>
            <View style={styles.divider} />
            <Text style={styles.subLabel}>Related guides</Text>
            {related.map((item) => (
              <View key={item.slug} style={styles.relatedRow}>
                <Text style={styles.relatedDot}>-</Text>
                <Text style={styles.relatedTitle}>
                  {pdfSafe(item.title)} <Text style={styles.relatedMeta}>({item.readingMinutes} min · /help/{item.slug})</Text>
                </Text>
              </View>
            ))}
          </View>
        ) : null}

        {body.supportNote ? (
          <View style={styles.noteBox} wrap={false}>
            <Text style={styles.noteLabel}>Support note</Text>
            <Text style={styles.noteText}>{pdfSafe(body.supportNote)}</Text>
          </View>
        ) : null}

        {supportConfigured ? (
          <View style={styles.supportBox} wrap={false}>
            <Text style={styles.supportTitle}>Need a hand?</Text>
            <Text style={styles.supportLine}>
              Our team can help with anything in this guide. Open the Help &amp; Training Center in your workspace and use
              the contact card, or reach us directly:
            </Text>
            {support.email ? (
              <Text style={styles.supportLine}>
                Email: <Text style={styles.supportStrong}>{pdfSafe(support.email)}</Text>
              </Text>
            ) : null}
            {support.phone ? (
              <Text style={styles.supportLine}>
                Phone: <Text style={styles.supportStrong}>{pdfSafe(support.phone)}</Text>
              </Text>
            ) : null}
            {support.hours ? (
              <Text style={styles.supportLine}>
                Hours: <Text style={styles.supportStrong}>{pdfSafe(support.hours)}</Text>
              </Text>
            ) : null}
          </View>
        ) : null}

        <View style={styles.footer} fixed>
          <Text style={styles.footerBrand}>Things To Do and Safaris · Help &amp; Training Center</Text>
          <Text style={styles.footerText}>
            Downloaded copies cannot be revoked remotely · Updated {pdfSafe(updated)}
          </Text>
          <Text
            style={styles.footerPage}
            render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`}
          />
        </View>
      </Page>
    </Document>
  );
}

export async function renderHelpPdf(data: HelpPdfData): Promise<Buffer> {
  return renderToBuffer(<Doc data={data} />);
}
