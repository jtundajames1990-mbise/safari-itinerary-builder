import React from "react";
import { Document, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import type { SubscriptionInvoice, SubscriptionOrder } from "@prisma/client";
import { categoryLabel, PAYMENT_METHOD_LABELS } from "./catalog";
import { formatDay } from "./dates";
import { formatCents } from "./pricing";

const C = {
  forest: "#1E3A2F",
  forestSoft: "#2F4A3D",
  gold: "#B08D57",
  ink: "#26231E",
  muted: "#6F685B",
  line: "#E4DBC9",
  ivory: "#F8F4EB",
  cream: "#FCFAF5",
  danger: "#8C2F2F",
};

const styles = StyleSheet.create({
  page: {
    paddingTop: 40,
    paddingHorizontal: 44,
    paddingBottom: 64,
    fontFamily: "Helvetica",
    fontSize: 9,
    color: C.ink,
    lineHeight: 1.45,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: C.line,
    marginBottom: 20,
  },
  brandName: { fontFamily: "Times-Bold", fontSize: 15, color: C.forest },
  brandTag: { fontSize: 6.8, letterSpacing: 1.4, textTransform: "uppercase", color: C.muted, marginTop: 2 },
  docMeta: { alignItems: "flex-end" },
  docLabel: { fontSize: 8, letterSpacing: 1.8, textTransform: "uppercase", color: C.gold },
  docRef: { fontSize: 8.4, color: C.muted, marginTop: 3 },
  titleRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 16 },
  title: { fontFamily: "Times-Bold", fontSize: 24, color: C.ink },
  subtitle: { fontSize: 8.6, color: C.muted, marginTop: 3 },
  pill: {
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
    fontSize: 7.4,
    fontFamily: "Helvetica-Bold",
    letterSpacing: 1.1,
    textTransform: "uppercase",
  },
  pillPaid: { backgroundColor: C.forest, color: "#FDFBF6" },
  pillVoid: { backgroundColor: "#F3E3E3", color: C.danger },
  pillIssued: { backgroundColor: C.ivory, color: C.forestSoft, borderWidth: 0.6, borderColor: C.line },
  cols: { flexDirection: "row", gap: 14, marginBottom: 18 },
  card: {
    flex: 1,
    backgroundColor: C.cream,
    borderWidth: 0.6,
    borderColor: C.line,
    borderRadius: 4,
    padding: 12,
  },
  cardTitle: {
    fontSize: 7.2,
    letterSpacing: 1.3,
    textTransform: "uppercase",
    color: C.muted,
    fontFamily: "Helvetica-Bold",
    marginBottom: 6,
  },
  strong: { fontFamily: "Helvetica-Bold", fontSize: 9.6, color: C.ink },
  line: { fontSize: 8.6, color: C.ink, marginTop: 1.5 },
  mutedLine: { fontSize: 8.4, color: C.muted, marginTop: 1.5 },
  kvRow: { flexDirection: "row", marginTop: 2.5 },
  kvKey: { width: 84, fontSize: 8, color: C.muted },
  kvVal: { flex: 1, fontSize: 8.4, color: C.ink },
  table: { borderWidth: 0.6, borderColor: C.line, borderRadius: 4, overflow: "hidden", marginBottom: 14 },
  tr: { flexDirection: "row", paddingHorizontal: 12, paddingVertical: 8, borderBottomWidth: 0.6, borderBottomColor: C.line },
  trLast: { flexDirection: "row", paddingHorizontal: 12, paddingVertical: 10, backgroundColor: C.ivory },
  th: { fontFamily: "Helvetica-Bold", fontSize: 7.2, letterSpacing: 1.1, textTransform: "uppercase", color: C.muted },
  tdDesc: { flex: 1, fontSize: 8.8, color: C.ink, paddingRight: 8 },
  tdDescMuted: { fontSize: 7.6, color: C.muted, marginTop: 1.5 },
  tdAmt: { width: 96, textAlign: "right", fontSize: 8.8, color: C.ink },
  tdAmtStrong: { width: 96, textAlign: "right", fontFamily: "Times-Bold", fontSize: 12.5, color: C.forest },
  discountText: { color: C.forestSoft },
  noteBox: {
    backgroundColor: C.cream,
    borderWidth: 0.6,
    borderColor: C.line,
    borderRadius: 4,
    padding: 12,
    marginTop: 4,
  },
  noteTitle: { fontFamily: "Helvetica-Bold", fontSize: 7.6, letterSpacing: 1, textTransform: "uppercase", color: C.forest, marginBottom: 4 },
  note: { fontSize: 8, color: C.muted, lineHeight: 1.5 },
  voidBanner: {
    borderWidth: 0.8,
    borderColor: "#E3C2C2",
    backgroundColor: "#FBF1F1",
    borderRadius: 4,
    padding: 10,
    marginBottom: 14,
    fontSize: 8.4,
    color: C.danger,
  },
  footer: {
    position: "absolute",
    bottom: 28,
    left: 44,
    right: 44,
    borderTopWidth: 0.6,
    borderTopColor: C.line,
    paddingTop: 8,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  footerText: { fontSize: 7, color: C.muted },
  footerBrand: { fontSize: 7, color: C.forest, fontFamily: "Helvetica-Bold" },
});

export interface InvoicePdfData {
  invoice: SubscriptionInvoice;
  order: Pick<SubscriptionOrder, "number" | "kind">;
  operator: { name: string; email: string | null; phone: string | null; website: string | null };
  supportEmail: string | null;
}

const KIND_LABELS: Record<string, string> = {
  new: "New subscription",
  renewal: "Renewal",
  change: "Plan change",
  free: "Free plan",
};

function InvoiceDocument({ data }: { data: InvoicePdfData }) {
  const { invoice, order, operator, supportEmail } = data;
  const money = (cents: number) => formatCents(cents, invoice.currency, { alwaysDecimals: true });
  const isFree = invoice.billingCycle === "free";
  const isPaid = invoice.status === "PAID";
  const period =
    invoice.billingCycle === "annual" ? "12 months" : invoice.billingCycle === "free" ? "Free plan" : "1 month";
  const statusLabel = invoice.status === "PAID" ? "Paid" : invoice.status === "VOID" ? "Void" : "Issued — unpaid";
  const statusStyle = invoice.status === "PAID" ? styles.pillPaid : invoice.status === "VOID" ? styles.pillVoid : styles.pillIssued;
  const paymentMethodLabel = invoice.paymentMethod
    ? PAYMENT_METHOD_LABELS[invoice.paymentMethod] ?? invoice.paymentMethod
    : "—";

  return (
    <Document title={`Invoice ${invoice.number} — Things To Do and Safaris`} author="Things To Do and Safaris">
      <Page size="A4" style={styles.page}>
        <View style={styles.header} fixed>
          <View>
            <Text style={styles.brandName}>Things To Do and Safaris</Text>
            <Text style={styles.brandTag}>Marketplace · Subscription billing</Text>
          </View>
          <View style={styles.docMeta}>
            <Text style={styles.docLabel}>{isPaid ? "Invoice & receipt" : "Invoice"}</Text>
            <Text style={styles.docRef}>{invoice.number}</Text>
          </View>
        </View>

        <View style={styles.titleRow}>
          <View>
            <Text style={styles.title}>Subscription invoice</Text>
            <Text style={styles.subtitle}>
              {invoice.planName} · {categoryLabel(invoice.category)} · {invoice.periodLabel}
            </Text>
          </View>
          <Text style={[styles.pill, statusStyle]}>{statusLabel}</Text>
        </View>

        {invoice.status === "VOID" ? (
          <Text style={styles.voidBanner}>
            This invoice has been voided and is not payable. Order reference {order.number}.
          </Text>
        ) : null}
        {invoice.status === "ISSUED" ? (
          <Text style={styles.voidBanner}>
            This invoice is not yet paid. It becomes a receipt once payment is verified on order {order.number}.
          </Text>
        ) : null}

        <View style={styles.cols}>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Billed to</Text>
            <Text style={styles.strong}>{invoice.billingName || operator.name}</Text>
            {invoice.billingCompany && invoice.billingCompany !== invoice.billingName ? (
              <Text style={styles.line}>{invoice.billingCompany}</Text>
            ) : null}
            {invoice.billingEmail ? <Text style={styles.line}>{invoice.billingEmail}</Text> : null}
            {invoice.billingAddress ? <Text style={styles.line}>{invoice.billingAddress}</Text> : null}
            {invoice.billingCountry ? <Text style={styles.line}>{invoice.billingCountry}</Text> : null}
            {invoice.billingTaxId ? <Text style={styles.mutedLine}>Tax / TIN: {invoice.billingTaxId}</Text> : null}
            <Text style={styles.mutedLine}>Provider account: {operator.name}</Text>
          </View>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Invoice details</Text>
            <View style={styles.kvRow}>
              <Text style={styles.kvKey}>Invoice number</Text>
              <Text style={styles.kvVal}>{invoice.number}</Text>
            </View>
            <View style={styles.kvRow}>
              <Text style={styles.kvKey}>Order number</Text>
              <Text style={styles.kvVal}>{order.number}</Text>
            </View>
            <View style={styles.kvRow}>
              <Text style={styles.kvKey}>Order type</Text>
              <Text style={styles.kvVal}>{KIND_LABELS[order.kind] ?? order.kind}</Text>
            </View>
            <View style={styles.kvRow}>
              <Text style={styles.kvKey}>Issued</Text>
              <Text style={styles.kvVal}>{formatDay(invoice.issuedAt)}</Text>
            </View>
            <View style={styles.kvRow}>
              <Text style={styles.kvKey}>Paid</Text>
              <Text style={styles.kvVal}>{invoice.paidAt ? formatDay(invoice.paidAt) : "Not paid"}</Text>
            </View>
            <View style={styles.kvRow}>
              <Text style={styles.kvKey}>Payment method</Text>
              <Text style={styles.kvVal}>{paymentMethodLabel}</Text>
            </View>
            {invoice.paymentRef ? (
              <View style={styles.kvRow}>
                <Text style={styles.kvKey}>Reference</Text>
                <Text style={styles.kvVal}>{invoice.paymentRef}</Text>
              </View>
            ) : null}
          </View>
        </View>

        <View style={styles.table}>
          <View style={styles.tr}>
            <Text style={[styles.th, { flex: 1 }]}>Description</Text>
            <Text style={[styles.th, { width: 96, textAlign: "right" }]}>Amount ({invoice.currency})</Text>
          </View>
          <View style={styles.tr}>
            <View style={styles.tdDesc}>
              <Text style={{ fontFamily: "Helvetica-Bold" }}>{invoice.planName} subscription</Text>
              <Text style={styles.tdDescMuted}>
                {categoryLabel(invoice.category)} · {period} · {invoice.periodLabel}
              </Text>
            </View>
            <Text style={styles.tdAmt}>{isFree ? money(0) : money(invoice.subtotalCents)}</Text>
          </View>
          {invoice.discountCents > 0 ? (
            <View style={styles.tr}>
              <View style={styles.tdDesc}>
                <Text style={styles.discountText}>{invoice.discountLabel ?? "Discount"}</Text>
              </View>
              <Text style={[styles.tdAmt, styles.discountText]}>−{money(invoice.discountCents)}</Text>
            </View>
          ) : null}
          {invoice.taxCents > 0 || invoice.taxRatePct > 0 ? (
            <View style={styles.tr}>
              <View style={styles.tdDesc}>
                <Text>
                  {invoice.taxLabel || "Tax"}
                  {invoice.taxRatePct > 0 ? ` (${invoice.taxRatePct}%)` : ""}
                </Text>
              </View>
              <Text style={styles.tdAmt}>{money(invoice.taxCents)}</Text>
            </View>
          ) : null}
          <View style={styles.trLast}>
            <Text style={[styles.tdDesc, { fontFamily: "Times-Bold", fontSize: 12, color: C.forest }]}>Total</Text>
            <Text style={styles.tdAmtStrong}>{money(invoice.totalCents)}</Text>
          </View>
        </View>

        <View style={styles.noteBox}>
          <Text style={styles.noteTitle}>Renewal &amp; terms</Text>
          <Text style={styles.note}>
            Subscriptions are prepaid for the period chosen and do not renew automatically. A subscription gives access
            to the plan’s tools and allowances only — it does not guarantee bookings, enquiries or revenue. Plan changes,
            cancellations and refunds are handled under the Refund Policy and Terms of Service published on the platform.
            {isFree ? " This is a free plan; no payment is due." : ""}
          </Text>
        </View>

        <View style={styles.footer} fixed>
          <Text style={styles.footerBrand}>Things To Do and Safaris · Marketplace</Text>
          <Text style={styles.footerText}>
            {supportEmail ? `Billing support: ${supportEmail} · ` : ""}
            {operator.name} · {invoice.number}
          </Text>
        </View>
      </Page>
    </Document>
  );
}

export async function renderInvoicePdf(data: InvoicePdfData): Promise<Buffer> {
  return renderToBuffer(<InvoiceDocument data={data} />);
}
