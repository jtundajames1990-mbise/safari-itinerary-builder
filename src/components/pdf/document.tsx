/* eslint-disable jsx-a11y/alt-text -- @react-pdf/renderer Image is not a DOM img */
import React from "react";
import { readFile } from "node:fs/promises";
import path from "node:path";
import QRCode from "qrcode";
import { Document, Image, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import type { ProposalSnapshot } from "@/lib/proposal";
import { formatDate, formatMoney } from "@/lib/format";
import { MARKETPLACE_BRAND } from "@/lib/brand";

export type PdfDocType = "itinerary" | "quotation" | "summary" | "confirmation" | "invoice";

export const PDF_DOC_TYPES: PdfDocType[] = ["itinerary", "quotation", "summary", "confirmation", "invoice"];

export const PUBLIC_PDF_TYPES: PdfDocType[] = ["itinerary", "quotation", "summary"];

export const DOC_TITLES: Record<PdfDocType, string> = {
  itinerary: "Detailed itinerary",
  quotation: "Quotation",
  summary: "Trip summary",
  confirmation: "Booking confirmation",
  invoice: "Invoice",
};

export interface PdfPayment {
  amount: number;
  method: string;
  status: string;
  reference: string | null;
  dueDate: Date | null;
  paidAt: Date | null;
}

export interface PdfBooking {
  status: string;
  totalAmount: number;
  depositAmount: number;
  confirmedAt: Date | null;
  createdAt: Date;
  payments: PdfPayment[];
}

export interface PdfQr {
  url: string;
  caption: string;
}

export interface PdfData {
  docType: PdfDocType;
  snapshot: ProposalSnapshot;
  booking: PdfBooking | null;
  qr?: PdfQr | null;
}

const C = {
  forest: "#1E3A2F",
  forestSoft: "#2F4A3D",
  gold: "#B08D57",
  ink: "#26231E",
  muted: "#6F685B",
  line: "#E4DBC9",
  ivory: "#F8F4EB",
  cream: "#FCFAF5",
};

const styles = StyleSheet.create({
  page: {
    paddingTop: 38,
    paddingHorizontal: 42,
    paddingBottom: 56,
    fontFamily: "Helvetica",
    fontSize: 9,
    color: C.ink,
    lineHeight: 1.45,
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
  brandBlock: { flexDirection: "row", alignItems: "center", gap: 8 },
  brandLogo: { width: 38, height: 38, objectFit: "contain" },
  brandName: { fontFamily: "Times-Bold", fontSize: 14, color: C.forest },
  brandTag: { fontSize: 6.6, letterSpacing: 1.3, textTransform: "uppercase", color: C.muted, marginTop: 2 },
  docMeta: { alignItems: "flex-end" },
  docLabel: { fontSize: 8, letterSpacing: 1.8, textTransform: "uppercase", color: C.gold },
  docRef: { fontSize: 8, color: C.muted, marginTop: 3 },
  operatorLine: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 4 },
  operatorLogo: { width: 14, height: 14, objectFit: "contain", borderRadius: 7 },
  operatorName: { fontSize: 7.4, color: C.forestSoft },
  qrRow: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between" },
  qrTitleCol: { flex: 1, paddingRight: 14 },
  qrCard: {
    width: 90,
    alignItems: "center",
    borderWidth: 0.6,
    borderColor: C.line,
    backgroundColor: C.cream,
    borderRadius: 3,
    paddingHorizontal: 6,
    paddingVertical: 6,
  },
  qrImage: { width: 72, height: 72 },
  qrLabel: {
    fontSize: 6.2,
    letterSpacing: 1.1,
    textTransform: "uppercase",
    color: C.forest,
    marginTop: 4,
    textAlign: "center",
  },
  qrRef: { fontSize: 6, color: C.muted, marginTop: 1.5, textAlign: "center" },
  hero: { width: "100%", height: 140, objectFit: "cover", marginBottom: 14, borderRadius: 2 },
  title: { fontFamily: "Times-Bold", fontSize: 23, color: C.ink, lineHeight: 1.2 },
  subtitle: { fontSize: 9, color: C.muted, marginTop: 4 },
  metaRow: { flexDirection: "row", flexWrap: "wrap", marginTop: 8, gap: 6 },
  metaChip: {
    fontSize: 7.5,
    color: C.forestSoft,
    borderWidth: 0.6,
    borderColor: C.line,
    backgroundColor: C.ivory,
    borderRadius: 10,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  section: { marginTop: 16 },
  sectionTitle: {
    fontFamily: "Times-Bold",
    fontSize: 12.5,
    color: C.forest,
    marginBottom: 6,
    paddingBottom: 3,
    borderBottomWidth: 0.6,
    borderBottomColor: C.line,
  },
  paragraph: { fontSize: 9, color: C.ink, lineHeight: 1.55 },
  muted: { color: C.muted, fontSize: 8.5 },
  twoCol: { flexDirection: "row", gap: 16 },
  col: { flex: 1 },
  priceRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 14 },
  priceCard: {
    width: "31.5%",
    backgroundColor: C.forest,
    borderRadius: 3,
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  priceCardLight: {
    width: "31.5%",
    backgroundColor: C.ivory,
    borderWidth: 0.6,
    borderColor: C.line,
    borderRadius: 3,
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  priceLabel: { fontSize: 6.8, letterSpacing: 1.2, textTransform: "uppercase", color: "#C9D3CC" },
  priceLabelDark: { fontSize: 6.8, letterSpacing: 1.2, textTransform: "uppercase", color: C.muted },
  priceValue: { fontFamily: "Times-Bold", fontSize: 15, color: "#FDFBF6", marginTop: 3 },
  priceValueDark: { fontFamily: "Times-Bold", fontSize: 15, color: C.forest, marginTop: 3 },
  bullet: { flexDirection: "row", marginTop: 3 },
  bulletDot: { width: 10, color: C.gold, fontSize: 9 },
  bulletText: { flex: 1, fontSize: 8.8, lineHeight: 1.5 },
  day: { marginTop: 10, paddingBottom: 9, borderBottomWidth: 0.6, borderBottomColor: C.line },
  dayHeader: { flexDirection: "row", alignItems: "baseline", gap: 6 },
  dayNumber: { fontFamily: "Times-Bold", fontSize: 11, color: C.gold },
  dayTitle: { fontFamily: "Times-Bold", fontSize: 11, color: C.ink, flex: 1 },
  dayDate: { fontSize: 7.5, color: C.muted },
  dayMeta: { marginTop: 3, fontSize: 7.8, color: C.forestSoft },
  dayText: { marginTop: 2, fontSize: 8.6, lineHeight: 1.5 },
  activityLine: { flexDirection: "row", marginTop: 2 },
  activityTime: { width: 46, fontSize: 7.5, color: C.gold },
  activityText: { flex: 1, fontSize: 8.3 },
  table: { marginTop: 6, borderWidth: 0.6, borderColor: C.line, borderRadius: 2 },
  tableHead: { flexDirection: "row", backgroundColor: C.ivory, paddingVertical: 4, paddingHorizontal: 7 },
  tableRow: { flexDirection: "row", paddingVertical: 4, paddingHorizontal: 7, borderTopWidth: 0.6, borderTopColor: C.line },
  th: { fontSize: 7, letterSpacing: 0.8, textTransform: "uppercase", color: C.muted },
  td: { fontSize: 8.3, color: C.ink },
  policy: { marginTop: 8 },
  policyTitle: { fontFamily: "Times-Bold", fontSize: 9.5, color: C.forestSoft },
  footer: {
    position: "absolute",
    bottom: 26,
    left: 42,
    right: 42,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    fontSize: 7,
    color: C.muted,
    borderTopWidth: 0.6,
    borderTopColor: C.line,
    paddingTop: 5,
  },
  footerCopy: { flex: 1, paddingRight: 12 },
  footerBrand: { fontSize: 7, color: C.forest, fontFamily: "Helvetica-Bold" },
  footerMeta: { fontSize: 6.6, color: C.muted, marginTop: 1.5 },
  footerPage: { fontSize: 7, color: C.muted },
  note: {
    marginTop: 14,
    backgroundColor: C.cream,
    borderWidth: 0.6,
    borderColor: C.line,
    borderRadius: 3,
    padding: 9,
  },
  signBlock: { marginTop: 22, flexDirection: "row", gap: 24 },
  signLine: { flex: 1, borderTopWidth: 0.7, borderTopColor: C.muted, paddingTop: 4, fontSize: 7.5, color: C.muted },
});

function DocHeader({
  data,
  includeImages,
  label,
  brandLogoDataUrl,
}: {
  data: PdfData;
  includeImages: boolean;
  label: string;
  brandLogoDataUrl: string | null;
}) {
  const op = data.snapshot.operator;
  const issued = data.snapshot.issuedAt ? formatDate(new Date(data.snapshot.issuedAt)) : "";
  return (
    <View style={styles.header} fixed>
      <View style={styles.brandBlock}>
        {brandLogoDataUrl ? <Image src={brandLogoDataUrl} style={styles.brandLogo} /> : null}
        <View>
          <Text style={styles.brandName}>{MARKETPLACE_BRAND.name}</Text>
          <Text style={styles.brandTag}>
            {MARKETPLACE_BRAND.descriptor}  ·  Curated journeys
          </Text>
        </View>
      </View>
      <View style={styles.docMeta}>
        <Text style={styles.docLabel}>{label}</Text>
        <Text style={styles.docRef}>
          {data.snapshot.reference}
          {issued ? ` · Issued ${issued}` : ""}
        </Text>
        <View style={styles.operatorLine}>
          {includeImages && op.logoUrl ? <Image src={op.logoUrl} style={styles.operatorLogo} /> : null}
          <Text style={styles.operatorName}>Operated by {op.name}</Text>
        </View>
      </View>
    </View>
  );
}

function Footer({ data }: { data: PdfData }) {
  const op = data.snapshot.operator;
  const contact = [op.email, op.phone, op.website ? op.website.replace(/^https?:\/\//, "") : null]
    .filter(Boolean)
    .join("  ·  ");
  return (
    <View style={styles.footer} fixed>
      <View style={styles.footerCopy}>
        <Text style={styles.footerBrand}>
          {MARKETPLACE_BRAND.fullName}  ·  {op.name}
        </Text>
        <Text style={styles.footerMeta}>
          {[op.address, contact].filter(Boolean).join("  ·  ") || op.name}
        </Text>
      </View>
      <Text
        style={styles.footerPage}
        render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`}
      />
    </View>
  );
}

function TitleBlock({
  data,
  includeImages,
  qrDataUrl,
}: {
  data: PdfData;
  includeImages: boolean;
  qrDataUrl: string | null;
}) {
  const s = data.snapshot;
  const p = s.pricing;
  const showHero = includeImages && s.heroImageUrl && (data.docType === "itinerary" || data.docType === "quotation");
  const showQr = Boolean(qrDataUrl && data.qr && (data.docType === "itinerary" || data.docType === "invoice"));
  return (
    <View>
      {showHero ? <Image src={s.heroImageUrl!} style={styles.hero} /> : null}
      <View style={showQr ? styles.qrRow : undefined}>
        <View style={showQr ? styles.qrTitleCol : undefined}>
          <Text style={styles.title}>{s.title}</Text>
          <Text style={styles.subtitle}>
            {[s.country, s.regions.join(" · "), s.travelStyle.replaceAll("-", " ")].filter(Boolean).join("   ·   ")}
          </Text>
          <View style={styles.metaRow}>
            {s.startDate && s.endDate ? (
              <Text style={styles.metaChip}>
                {formatDate(new Date(s.startDate))} – {formatDate(new Date(s.endDate))}
              </Text>
            ) : null}
            <Text style={styles.metaChip}>
              {s.days} days · {s.nights} nights
            </Text>
            <Text style={styles.metaChip}>
              {p.adults} adult{p.adults === 1 ? "" : "s"}
              {p.children > 0 ? ` · ${p.children} child${p.children === 1 ? "" : "ren"}` : ""}
            </Text>
            {s.client ? <Text style={styles.metaChip}>Prepared for {s.client.name}</Text> : null}
          </View>
        </View>
        {showQr && qrDataUrl && data.qr ? (
          <View style={styles.qrCard} wrap={false}>
            <Image src={qrDataUrl} style={styles.qrImage} />
            <Text style={styles.qrLabel}>{data.qr.caption}</Text>
            <Text style={styles.qrRef}>{s.reference}</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

function PriceSection({ data }: { data: PdfData }) {
  const p = data.snapshot.pricing;
  const cur = p.currency;
  return (
    <View style={styles.priceRow} wrap={false}>
      <View style={styles.priceCard}>
        <Text style={styles.priceLabel}>Per traveller</Text>
        <Text style={styles.priceValue}>{formatMoney(p.perTravelerSelling, cur)}</Text>
      </View>
      <View style={styles.priceCard}>
        <Text style={styles.priceLabel}>Trip total</Text>
        <Text style={styles.priceValue}>{formatMoney(p.totalSelling, cur)}</Text>
      </View>
      <View style={styles.priceCardLight}>
        <Text style={styles.priceLabelDark}>Deposit to confirm ({p.depositPct}%)</Text>
        <Text style={styles.priceValueDark}>{formatMoney(p.depositAmount, cur)}</Text>
      </View>
    </View>
  );
}

function Highligths({ data }: { data: PdfData }) {
  if (data.snapshot.highlights.length === 0) return null;
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Highlights</Text>
      <View style={styles.twoCol}>
        <View style={styles.col}>
          {data.snapshot.highlights.slice(0, Math.ceil(data.snapshot.highlights.length / 2)).map((item, i) => (
            <View key={i} style={styles.bullet}>
              <Text style={styles.bulletDot}>•</Text>
              <Text style={styles.bulletText}>{item}</Text>
            </View>
          ))}
        </View>
        <View style={styles.col}>
          {data.snapshot.highlights.slice(Math.ceil(data.snapshot.highlights.length / 2)).map((item, i) => (
            <View key={i} style={styles.bullet}>
              <Text style={styles.bulletDot}>•</Text>
              <Text style={styles.bulletText}>{item}</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

function DayBlock({ day }: { day: ProposalSnapshot["itineraryDays"][number] }) {
  const meta = [
    day.accommodation ? `Stay: ${day.accommodation}${day.roomType ? ` (${day.roomType})` : ""}` : null,
    day.meals.length > 0 ? `Meals: ${day.meals.join(", ")}` : null,
    day.vehicle ? `Vehicle: ${day.vehicle}` : null,
    day.guide ? `Guide: ${day.guide}` : null,
    day.driveKm ? `Distance: ${Math.round(day.driveKm)} km${day.driveMinutes ? ` · ~${Math.round(day.driveMinutes / 60)} hr driving` : ""}` : null,
  ]
    .filter(Boolean)
    .join("   ·   ");

  return (
    <View style={styles.day}>
      <View style={styles.dayHeader}>
        <Text style={styles.dayNumber}>Day {day.dayNumber}</Text>
        <Text style={styles.dayTitle}>{day.title || day.destination || "Journey day"}</Text>
        {day.date ? <Text style={styles.dayDate}>{formatDate(new Date(day.date))}</Text> : null}
      </View>
      {day.destination || day.routeDescription ? (
        <Text style={styles.dayMeta}>
          {[day.destination, day.routeDescription].filter(Boolean).join("  ·  ")}
        </Text>
      ) : null}
      {day.description ? <Text style={styles.dayText}>{day.description}</Text> : null}
      {day.activities.map((activity, index) => (
        <View key={index} style={styles.activityLine}>
          <Text style={styles.activityTime}>{activity.time ?? "—"}</Text>
          <Text style={styles.activityText}>
            {activity.name}
            {activity.durationMinutes ? ` (${Math.round((activity.durationMinutes / 60) * 10) / 10} hr)` : ""}
            {activity.optional ? " — optional" : ""}
            {activity.notes ? ` — ${activity.notes}` : ""}
          </Text>
        </View>
      ))}
      {meta ? <Text style={styles.dayMeta}>{meta}</Text> : null}
      {day.travelerNotes ? <Text style={styles.dayText}>{day.travelerNotes}</Text> : null}
    </View>
  );
}

function SummaryTable({ data }: { data: PdfData }) {
  return (
    <View style={styles.table}>
      <View style={styles.tableHead}>
        <Text style={[styles.th, { width: "12%" }]}>Day</Text>
        <Text style={[styles.th, { width: "46%" }]}>Highlights</Text>
        <Text style={[styles.th, { width: "26%" }]}>Stay</Text>
        <Text style={[styles.th, { width: "16%" }]}>Meals</Text>
      </View>
      {data.snapshot.itineraryDays.map((day) => (
        <View key={day.dayNumber} style={styles.tableRow} wrap={false}>
          <Text style={[styles.td, { width: "12%" }]}>{day.dayNumber}</Text>
          <Text style={[styles.td, { width: "46%" }]}>
            {day.title || day.destination || "—"}
            {day.destination && day.title ? ` · ${day.destination}` : ""}
          </Text>
          <Text style={[styles.td, { width: "26%" }]}>{day.accommodation ?? "—"}</Text>
          <Text style={[styles.td, { width: "16%" }]}>{day.meals.length > 0 ? day.meals.join(", ") : "—"}</Text>
        </View>
      ))}
    </View>
  );
}

function Inclusions({ data }: { data: PdfData }) {
  const s = data.snapshot;
  if (s.inclusions.length === 0 && s.exclusions.length === 0) return null;
  return (
    <View style={styles.section} wrap={false}>
      <Text style={styles.sectionTitle}>What’s included</Text>
      <View style={styles.twoCol}>
        <View style={styles.col}>
          <Text style={[styles.policyTitle, { marginBottom: 3 }]}>Included</Text>
          {s.inclusions.map((item, i) => (
            <View key={i} style={styles.bullet}>
              <Text style={styles.bulletDot}>•</Text>
              <Text style={styles.bulletText}>{item}</Text>
            </View>
          ))}
        </View>
        <View style={styles.col}>
          <Text style={[styles.policyTitle, { marginBottom: 3 }]}>Not included</Text>
          {s.exclusions.map((item, i) => (
            <View key={i} style={styles.bullet}>
              <Text style={styles.bulletDot}>•</Text>
              <Text style={styles.bulletText}>{item}</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

function PriceSummary({ data }: { data: PdfData }) {
  const p = data.snapshot.pricing;
  const cur = p.currency;
  return (
    <View style={styles.section} wrap={false}>
      <Text style={styles.sectionTitle}>Price summary</Text>
      <View style={styles.table}>
        <View style={styles.tableRow} wrap={false}>
          <Text style={[styles.td, { flex: 1 }]}>Package price for {p.travelers} travellers</Text>
          <Text style={[styles.td, { width: 90, textAlign: "right" }]}>{formatMoney(p.totalSelling, cur)}</Text>
        </View>
        <View style={styles.tableRow} wrap={false}>
          <Text style={[styles.td, { flex: 1 }]}>
            {p.taxInclusive ? "Included taxes" : "Taxes"} {p.taxRatePct > 0 ? `(${p.taxRatePct}%)` : ""}
          </Text>
          <Text style={[styles.td, { width: 90, textAlign: "right" }]}>{formatMoney(p.taxAmount, cur)}</Text>
        </View>
        <View style={styles.tableRow} wrap={false}>
          <Text style={[styles.td, { flex: 1, fontFamily: "Helvetica-Bold" }]}>Total</Text>
          <Text style={[styles.td, { width: 90, textAlign: "right", fontFamily: "Helvetica-Bold" }]}>
            {formatMoney(p.totalSelling, cur)}
          </Text>
        </View>
        <View style={styles.tableRow} wrap={false}>
          <Text style={[styles.td, { flex: 1 }]}>Deposit due to confirm ({p.depositPct}%)</Text>
          <Text style={[styles.td, { width: 90, textAlign: "right" }]}>{formatMoney(p.depositAmount, cur)}</Text>
        </View>
        <View style={styles.tableRow} wrap={false}>
          <Text style={[styles.td, { flex: 1 }]}>Balance before travel</Text>
          <Text style={[styles.td, { width: 90, textAlign: "right" }]}>{formatMoney(p.balance, cur)}</Text>
        </View>
      </View>
      {p.optionalServices.length > 0 ? (
        <View style={{ marginTop: 8 }}>
          <Text style={styles.policyTitle}>Optional extras</Text>
          {p.optionalServices.map((service, i) => (
            <View key={i} style={styles.bullet}>
              <Text style={styles.bulletDot}>+</Text>
              <Text style={styles.bulletText}>
                {service.label} — {formatMoney(service.price, cur)}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

function Policies({ data }: { data: PdfData }) {
  const s = data.snapshot;
  const policies: [string, string | null][] = [
    ["Accommodation", s.accommodationSummary],
    ["Transport", s.transportSummary],
    ["Park fees", s.parkFeesNote],
    ["Booking conditions", s.bookingConditions],
    ["Payment schedule", s.paymentSchedule],
    ["Cancellation policy", s.cancellationPolicy],
    ["Children", s.childPolicy],
    ["Luggage", s.luggageGuidance],
    ["Clothing & equipment", s.clothingEquipment],
    ["Health", s.healthInfo],
    ["Important notes", s.importantNotes],
    ["Emergency contact", s.emergencyContact],
  ];
  const rendered = policies.filter(([, body]) => body && body.trim().length > 0);
  if (rendered.length === 0) return null;
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Travel information & policies</Text>
      {rendered.map(([title, body]) => (
        <View key={title} style={styles.policy} wrap={false}>
          <Text style={styles.policyTitle}>{title}</Text>
          <Text style={styles.paragraph}>{body}</Text>
        </View>
      ))}
    </View>
  );
}

function PaymentsSection({ data }: { data: PdfData }) {
  const booking = data.booking;
  if (!booking) return null;
  const paid = booking.payments.filter((p) => p.status === "PAID").reduce((sum, p) => sum + p.amount, 0);
  const balance = booking.totalAmount - paid;
  const cur = data.snapshot.pricing.currency;
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>
        {data.docType === "invoice" ? "Invoice & payments" : "Payments received"}
      </Text>
      <View style={styles.table}>
        <View style={styles.tableHead}>
          <Text style={[styles.th, { width: "22%" }]}>Amount</Text>
          <Text style={[styles.th, { width: "20%" }]}>Method</Text>
          <Text style={[styles.th, { width: "18%" }]}>Status</Text>
          <Text style={[styles.th, { width: "26%" }]}>Date</Text>
          <Text style={[styles.th, { width: "14%" }]}>Ref</Text>
        </View>
        {booking.payments.length === 0 ? (
          <View style={styles.tableRow}>
            <Text style={styles.td}>No payments recorded yet.</Text>
          </View>
        ) : (
          booking.payments.map((payment, index) => (
            <View key={index} style={styles.tableRow} wrap={false}>
              <Text style={[styles.td, { width: "22%" }]}>{formatMoney(payment.amount, cur)}</Text>
              <Text style={[styles.td, { width: "20%" }]}>{payment.method.replaceAll("_", " ").toLowerCase()}</Text>
              <Text style={[styles.td, { width: "18%" }]}>{payment.status.toLowerCase()}</Text>
              <Text style={[styles.td, { width: "26%" }]}>
                {payment.paidAt
                  ? formatDate(payment.paidAt)
                  : payment.dueDate
                    ? `due ${formatDate(payment.dueDate)}`
                    : "—"}
              </Text>
              <Text style={[styles.td, { width: "14%" }]}>{payment.reference ?? "—"}</Text>
            </View>
          ))
        )}
        <View style={styles.tableRow} wrap={false}>
          <Text style={[styles.td, { width: "50%", fontFamily: "Helvetica-Bold" }]}>Balance due</Text>
          <Text style={[styles.td, { width: "50%", textAlign: "right", fontFamily: "Helvetica-Bold" }]}>
            {formatMoney(balance, cur)}
          </Text>
        </View>
      </View>
    </View>
  );
}

export function TravelDocument({
  data,
  includeImages,
  brandLogoDataUrl = null,
  qrDataUrl = null,
}: {
  data: PdfData;
  includeImages: boolean;
  brandLogoDataUrl?: string | null;
  qrDataUrl?: string | null;
}) {
  const s = data.snapshot;
  const doc = data.docType;
  const compact = doc === "summary";
  const isCommercial = doc === "invoice" || doc === "confirmation";

  return (
    <Document
      title={`${DOC_TITLES[doc]} — ${s.title}`}
      author={s.operator.name}
      subject={s.reference}
      creator={MARKETPLACE_BRAND.fullName}
    >
      <Page size="A4" style={styles.page}>
        <DocHeader
          data={data}
          includeImages={includeImages}
          label={DOC_TITLES[doc]}
          brandLogoDataUrl={brandLogoDataUrl}
        />
        <TitleBlock data={data} includeImages={includeImages} qrDataUrl={qrDataUrl} />

        {doc === "invoice" ? (
          <View style={styles.note} wrap={false}>
            <Text style={styles.paragraph}>
              Invoice for {s.client?.name ?? "the traveller"} · Booking created {formatDate(data.booking!.createdAt)}
              {data.booking!.confirmedAt ? ` · Confirmed ${formatDate(data.booking!.confirmedAt)}` : ""}
            </Text>
          </View>
        ) : null}

        {doc === "confirmation" ? (
          <View style={styles.note} wrap={false}>
            <Text style={styles.paragraph}>
              Thank you — this confirms your booking for {s.client?.name ?? "the traveller"}.
              {data.booking!.confirmedAt ? ` Confirmed on ${formatDate(data.booking!.confirmedAt)}.` : ""}
            </Text>
          </View>
        ) : null}

        <PriceSection data={data} />

        {!compact && s.introduction ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Your journey in brief</Text>
            <Text style={styles.paragraph}>{s.introduction}</Text>
          </View>
        ) : null}

        {!isCommercial ? <Highligths data={data} /> : null}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{compact ? "At a glance" : "Route at a glance"}</Text>
          {compact ? (
            <SummaryTable data={data} />
          ) : (
            <Text style={styles.paragraph}>
              {s.itineraryDays
                .map((day) => `Day ${day.dayNumber}: ${day.destination || day.title || "Journey"}`)
                .join("   ·   ")}
            </Text>
          )}
        </View>

        {compact ? null : (
          <View>
            <Text style={[styles.sectionTitle, { marginTop: 16 }]}>Day by day</Text>
            {s.itineraryDays.map((day) => (
              <DayBlock key={day.dayNumber} day={day} />
            ))}
          </View>
        )}

        <Inclusions data={data} />
        {!isCommercial ? <PriceSummary data={data} /> : null}
        {isCommercial ? <PaymentsSection data={data} /> : null}
        {!compact ? <Policies data={data} /> : null}

        {doc === "confirmation" || doc === "invoice" ? (
          <View style={styles.signBlock} wrap={false}>
            <View style={styles.signLine}>Authorised by {s.operator.name}</View>
            <View style={styles.signLine}>Traveller acceptance</View>
          </View>
        ) : null}

        <Footer data={data} />
      </Page>
    </Document>
  );
}

let brandLogoPromise: Promise<string | null> | null = null;

function loadBrandLogoDataUrl(): Promise<string | null> {
  brandLogoPromise ??= readFile(path.join(process.cwd(), "public", MARKETPLACE_BRAND.logoPath.replace(/^\//, "")))
    .then((buffer) => `data:image/png;base64,${buffer.toString("base64")}`)
    .catch(() => null);
  return brandLogoPromise;
}

async function buildQrDataUrl(qr: PdfQr | null | undefined): Promise<string | null> {
  if (!qr?.url) return null;
  try {
    return await QRCode.toDataURL(qr.url, {
      errorCorrectionLevel: "M",
      margin: 1,
      width: 288,
      color: { dark: "#1E3A2FFF", light: "#FFFFFFFF" },
    });
  } catch {
    return null;
  }
}

export async function renderTravelPdf(data: PdfData): Promise<Buffer> {
  const [brandLogoDataUrl, qrDataUrl] = await Promise.all([
    loadBrandLogoDataUrl(),
    buildQrDataUrl(data.qr),
  ]);
  try {
    return await renderToBuffer(
      <TravelDocument
        data={data}
        includeImages
        brandLogoDataUrl={brandLogoDataUrl}
        qrDataUrl={qrDataUrl}
      />,
    );
  } catch {
    return await renderToBuffer(
      <TravelDocument
        data={data}
        includeImages={false}
        brandLogoDataUrl={brandLogoDataUrl}
        qrDataUrl={qrDataUrl}
      />,
    );
  }
}
