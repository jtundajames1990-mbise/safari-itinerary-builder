/**
 * Server-side PDF rendering for Tutorials & Learning Center written guides.
 * Standard PDF fonts only (no network, no embedded binaries) so generation works
 * identically in local dev and on Vercel.
 */
import React from "react";
import { Document, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { pdfSafe } from "@/lib/help/pdf";
import type { TutorialGuide } from "./catalog";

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
    fontSize: 9.8,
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
    marginBottom: 16,
  },
  brandName: { fontFamily: "Times-Bold", fontSize: 14, color: C.forest },
  brandTag: { fontSize: 6.8, letterSpacing: 1.4, textTransform: "uppercase", color: C.muted, marginTop: 2 },
  headerRight: { alignItems: "flex-end" },
  headerLabel: { fontSize: 7.2, letterSpacing: 1.6, textTransform: "uppercase", color: C.gold },
  headerMeta: { fontSize: 7.6, color: C.muted, marginTop: 2 },
  eyebrow: { fontSize: 7.6, fontFamily: "Helvetica-Bold", letterSpacing: 1.8, textTransform: "uppercase", color: C.gold },
  title: { fontFamily: "Times-Bold", fontSize: 22, color: C.ink, marginTop: 6, lineHeight: 1.2 },
  summary: { fontSize: 10.4, color: C.muted, marginTop: 8, lineHeight: 1.5 },
  metaRow: { flexDirection: "row", flexWrap: "wrap", marginTop: 12 },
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
  block: { marginTop: 16 },
  blockHead: { flexDirection: "row", alignItems: "flex-start", marginBottom: 6 },
  blockNum: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: C.forest,
    color: "#FDFBF6",
    fontFamily: "Helvetica-Bold",
    fontSize: 8.6,
    textAlign: "center",
    paddingTop: 5,
    marginRight: 8,
  },
  blockTitle: { flex: 1, fontFamily: "Times-Bold", fontSize: 14, color: C.forest, lineHeight: 1.25, paddingTop: 1 },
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
  bulletRow: { flexDirection: "row", marginBottom: 3.5 },
  bulletDot: { width: 12, fontSize: 9.2, color: C.gold },
  bulletText: { flex: 1, fontSize: 9.2, color: C.ink, lineHeight: 1.45 },
  troubleRow: { marginBottom: 6 },
  troubleProblem: { fontFamily: "Helvetica-Bold", fontSize: 9, color: C.ink },
  troubleFix: { fontSize: 9, color: C.muted, marginTop: 1, lineHeight: 1.45 },
  callout: {
    marginTop: 12,
    backgroundColor: C.cream,
    borderWidth: 0.6,
    borderColor: C.line,
    borderRadius: 4,
    padding: 10,
  },
  calloutLabel: {
    fontFamily: "Helvetica-Bold",
    fontSize: 7.4,
    letterSpacing: 1.2,
    textTransform: "uppercase",
    color: C.goldInk,
    marginBottom: 4,
  },
  calloutText: { fontSize: 8.8, color: C.ink, lineHeight: 1.5 },
  divider: { borderTopWidth: 0.6, borderTopColor: C.line, marginTop: 16 },
  footer: {
    position: "absolute",
    left: 44,
    right: 44,
    bottom: 24,
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 0.6,
    borderTopColor: C.line,
    paddingTop: 6,
  },
  footerBrand: { fontSize: 7, color: C.forest, fontFamily: "Helvetica-Bold" },
  footerText: { fontSize: 6.6, color: C.muted, flex: 1, paddingHorizontal: 10 },
  footerPage: { fontSize: 7, color: C.muted },
});

export interface TutorialPdfRelated {
  slug: string;
  title: string;
  durationMinutes: number;
}

export interface TutorialPdfData {
  tutorial: {
    slug: string;
    title: string;
    categoryLabel: string;
    summary: string;
    language: string;
    levelLabel: string;
    durationMinutes: number;
    accessLabel: string;
    updatedAt: Date;
    youtubeUrl: string | null;
    comingSoon: boolean;
    guide: TutorialGuide;
  };
  related: TutorialPdfRelated[];
  support: { email: string | null; phone: string | null; hours: string | null };
  generatedAt?: Date;
}

export function TutorialPdfDocument({ data }: { data: TutorialPdfData }) {
  const { tutorial } = data;
  const guide = tutorial.guide;
  const supportConfigured = Boolean(data.support.email || data.support.phone || data.support.hours);
  const updated = tutorial.updatedAt.toISOString().slice(0, 10);

  const usedBlocks = [
    guide.objectives.length > 0,
    guide.steps.length > 0,
    guide.checklist.length > 0,
    guide.tips.length > 0,
    guide.mistakes.length > 0,
  ];
  let runningIndex = 0;
  const numbering = usedBlocks.map((used) => (used ? ++runningIndex : 0));

  return (
    <Document title={pdfSafe(`${tutorial.title} - written guide`)} author="Things To Do and Safaris">
      <Page size="A4" style={styles.page}>
        <View style={styles.header} fixed>
          <View>
            <Text style={styles.brandName}>Things To Do and Safaris</Text>
            <Text style={styles.brandTag}>Safari Itinerary Builder · Tutorials</Text>
          </View>
          <View style={styles.headerRight}>
            <Text style={styles.headerLabel}>Written guide</Text>
            <Text style={styles.headerMeta}>Updated {updated} · {tutorial.language}</Text>
          </View>
        </View>

        <Text style={styles.eyebrow}>{pdfSafe(tutorial.categoryLabel)}</Text>
        <Text style={styles.title}>{pdfSafe(tutorial.title)}</Text>
        <Text style={styles.summary}>{pdfSafe(tutorial.summary)}</Text>

        <View style={styles.metaRow}>
          {[tutorial.levelLabel, `${tutorial.durationMinutes} min`, tutorial.accessLabel, `/tutorials/${tutorial.slug}`].map(
            (chip) => (
              <View key={chip} style={styles.metaChip}>
                <Text style={styles.metaChipText}>{pdfSafe(chip)}</Text>
              </View>
            ),
          )}
        </View>

        {tutorial.youtubeUrl ? (
          <View style={styles.callout} wrap={false}>
            <Text style={styles.calloutLabel}>Watch the video</Text>
            <Text style={styles.calloutText}>{pdfSafe(tutorial.youtubeUrl)}</Text>
            <Text style={{ ...styles.calloutText, color: C.muted, marginTop: 4 }}>
              The written steps below stand on their own, so you can follow this guide without opening YouTube.
            </Text>
          </View>
        ) : tutorial.comingSoon ? (
          <View style={styles.callout} wrap={false}>
            <Text style={styles.calloutLabel}>Video coming soon</Text>
            <Text style={styles.calloutText}>
              The film for this lesson is still being recorded. Use the written steps below in the meantime.
            </Text>
          </View>
        ) : null}

        {numbering[0] ? (
          <View style={styles.block} wrap>
            <View style={styles.blockHead} minPresenceAhead={30}>
              <Text style={styles.blockNum}>{String(numbering[0])}</Text>
              <Text style={styles.blockTitle}>What you will be able to do</Text>
            </View>
            {guide.objectives.map((item, index) => (
              <View key={index} style={styles.bulletRow} wrap={false}>
                <Text style={styles.bulletDot}>-</Text>
                <Text style={styles.bulletText}>{pdfSafe(item)}</Text>
              </View>
            ))}
          </View>
        ) : null}

        {numbering[1] ? (
          <View style={styles.block} wrap>
            <View style={styles.blockHead} minPresenceAhead={30}>
              <Text style={styles.blockNum}>{String(numbering[1])}</Text>
              <Text style={styles.blockTitle}>Step by step</Text>
            </View>
            {guide.steps.map((step, index) => (
              <View key={index} style={styles.stepRow} wrap={false}>
                <Text style={styles.stepNum}>{`${index + 1}.`}</Text>
                <View style={styles.stepBody}>
                  <Text style={styles.stepTitle}>{pdfSafe(step.title)}</Text>
                  {step.detail ? <Text style={styles.stepDetail}>{pdfSafe(step.detail)}</Text> : null}
                </View>
              </View>
            ))}
          </View>
        ) : null}

        {numbering[2] ? (
          <View style={styles.block} wrap>
            <View style={styles.blockHead} minPresenceAhead={30}>
              <Text style={styles.blockNum}>{String(numbering[2])}</Text>
              <Text style={styles.blockTitle}>Checklist before you finish</Text>
            </View>
            {guide.checklist.map((item, index) => (
              <View key={index} style={styles.bulletRow} wrap={false}>
                <Text style={styles.bulletDot}>[ ]</Text>
                <Text style={styles.bulletText}>{pdfSafe(item)}</Text>
              </View>
            ))}
          </View>
        ) : null}

        {numbering[3] ? (
          <View style={styles.block} wrap>
            <View style={styles.blockHead} minPresenceAhead={30}>
              <Text style={styles.blockNum}>{String(numbering[3])}</Text>
              <Text style={styles.blockTitle}>Operator tips</Text>
            </View>
            {guide.tips.map((item, index) => (
              <View key={index} style={styles.bulletRow} wrap={false}>
                <Text style={styles.bulletDot}>-</Text>
                <Text style={styles.bulletText}>{pdfSafe(item)}</Text>
              </View>
            ))}
          </View>
        ) : null}

        {numbering[4] ? (
          <View style={styles.block} wrap>
            <View style={styles.blockHead} minPresenceAhead={30}>
              <Text style={styles.blockNum}>{String(numbering[4])}</Text>
              <Text style={styles.blockTitle}>Common mistakes and fixes</Text>
            </View>
            {guide.mistakes.map((entry, index) => (
              <View key={index} style={styles.troubleRow} wrap={false}>
                <Text style={styles.troubleProblem}>{pdfSafe(entry.problem)}</Text>
                <Text style={styles.troubleFix}>{pdfSafe(entry.fix)}</Text>
              </View>
            ))}
          </View>
        ) : null}

        {guide.appPath ? (
          <View style={styles.callout} wrap={false}>
            <Text style={styles.calloutLabel}>Where to do this in the app</Text>
            <Text style={styles.calloutText}>
              {pdfSafe(guide.appLabel || "Open the page")} — {pdfSafe(guide.appPath)}
            </Text>
          </View>
        ) : null}

        {data.related.length > 0 ? (
          <View style={styles.block} wrap>
            <View style={styles.divider} />
            <Text style={styles.subLabel}>Next lessons in this track</Text>
            {data.related.map((item) => (
              <View key={item.slug} style={styles.bulletRow} wrap={false}>
                <Text style={styles.bulletDot}>-</Text>
                <Text style={styles.bulletText}>
                  {pdfSafe(item.title)}{" "}
                  <Text style={{ color: C.muted }}>
                    ({item.durationMinutes} min · /tutorials/{item.slug})
                  </Text>
                </Text>
              </View>
            ))}
          </View>
        ) : null}

        {supportConfigured ? (
          <View style={styles.callout} wrap={false}>
            <Text style={styles.calloutLabel}>Need a hand?</Text>
            <Text style={styles.calloutText}>
              Ask our team anything about this lesson. If you are signed in, the contact card on every tutorial page has
              these details.
            </Text>
            {data.support.email ? (
              <Text style={styles.calloutText}>Email: {pdfSafe(data.support.email)}</Text>
            ) : null}
            {data.support.phone ? (
              <Text style={styles.calloutText}>Phone: {pdfSafe(data.support.phone)}</Text>
            ) : null}
            {data.support.hours ? (
              <Text style={styles.calloutText}>Hours: {pdfSafe(data.support.hours)}</Text>
            ) : null}
          </View>
        ) : null}

        <Text style={{ ...styles.calloutText, color: C.muted, marginTop: 14 }}>
          {pdfSafe(
            `Generated ${data.generatedAt ? data.generatedAt.toISOString().slice(0, 10) : updated}. Downloaded copies are ordinary files and cannot be revoked remotely.`,
          )}
        </Text>

        <View style={styles.footer} fixed>
          <Text style={styles.footerBrand}>Things To Do and Safaris</Text>
          <Text style={styles.footerText}>Tutorials &amp; Learning Center · written guide</Text>
          <Text
            style={styles.footerPage}
            render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`}
          />
        </View>
      </Page>
    </Document>
  );
}

export async function renderTutorialPdf(data: TutorialPdfData): Promise<Buffer> {
  return renderToBuffer(<TutorialPdfDocument data={data} />);
}
