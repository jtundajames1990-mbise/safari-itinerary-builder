import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getContactConfig } from "@/lib/subscription/config";
import { getOrderForOperator } from "@/lib/subscription/service";
import { formatDay } from "@/lib/subscription/dates";
import { formatCents } from "@/lib/subscription/pricing";
import { VERIFICATION_STATUS_LABELS } from "@/lib/subscription/catalog";
import { PublicShell } from "@/components/public/public-shell";
import {
  ArrowRightIcon,
  CheckIcon,
  ClockIcon,
  FileIcon,
  ReceiptIcon,
  ShieldIcon,
} from "@/components/public/icons";
import { OrderSummaryCard, cycleSummary } from "../summary";

export const metadata: Metadata = {
  title: "Order confirmation · Things To Do and Safaris",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function ConfirmationPage({ params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;
  const session = await getSession();
  if (!session) redirect("/login");

  const order = await getOrderForOperator(orderId, session.operatorId);
  if (!order) notFound();

  if (order.status === "PENDING_PAYMENT" || order.status === "FAILED" || order.status === "CANCELLED" || order.status === "EXPIRED") {
    redirect(`/checkout/${orderId}`);
  }

  const [subscription, profile, contact] = await Promise.all([
    db.subscription.findUnique({ where: { operatorId: session.operatorId } }),
    db.partnerProfile.findUnique({
      where: { operatorId: session.operatorId },
      select: { verificationStatus: true },
    }),
    Promise.resolve(getContactConfig()),
  ]);

  const money = (cents: number) => formatCents(cents, order.currency);
  const isPaid = order.status === "PAID";
  const isFree = order.billingCycle === "free";
  const awaiting = order.status === "AWAITING_VERIFICATION";
  const periodEndText =
    subscription && subscription.planId === order.planId
      ? subscription.currentPeriodEnd
        ? formatDay(subscription.currentPeriodEnd)
        : "No expiry"
      : null;

  const summary = (
    <OrderSummaryCard
      order={{
        number: order.number,
        planName: order.planName,
        category: order.category,
        billingCycle: order.billingCycle,
        kind: order.kind,
        currency: order.currency,
        subtotalCents: order.subtotalCents,
        discountCents: order.discountCents,
        discountLabel: order.discountLabel,
        taxLabel: order.taxLabel,
        taxRatePct: order.taxRatePct,
        taxCents: order.taxCents,
        totalCents: order.totalCents,
        periodMonths: order.periodMonths,
        paymentMethod: order.paymentMethod,
        paymentReference: order.paymentReference,
      }}
    />
  );

  if (awaiting) {
    return (
      <PublicShell signedIn hideCta>
        <div className="mx-auto max-w-5xl px-5 py-10 sm:px-8 md:py-14">
          <div className="rounded-2xl border border-[#C79A45]/40 bg-gold-pale/40 p-6 md:p-8">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#8A6A2F]">
              <ClockIcon className="h-5 w-5" />
            </span>
            <p className="eyebrow-ink mt-4">Awaiting payment verification</p>
            <h1 className="mt-2 max-w-2xl font-display text-3xl leading-tight text-charcoal md:text-4xl">
              Order received — we’re waiting for your bank transfer to clear
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-charcoal/80">
              Order <span className="font-semibold text-charcoal">{order.number}</span> for {order.planName} is
              reserved. Your plan activates only after our team verifies the transfer against order reference{" "}
              <span className="font-semibold text-charcoal">{order.number}</span>. We’ll notify you as soon as that
              happens.
            </p>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Link href={`/checkout/${orderId}`} className="btn-primary">
                View transfer instructions
              </Link>
              <Link href="/subscription" className="btn-outline">
                Go to subscription dashboard
              </Link>
            </div>
          </div>

          <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_0.9fr]">
            <div className="rounded-2xl border border-line bg-white p-5 md:p-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">What happens next</p>
              <ol className="mt-3 space-y-2 text-[13px] leading-relaxed text-charcoal/80">
                <li>1. Complete the bank transfer using the details on the order page.</li>
                <li>2. Save your transfer reference so our team can match your payment.</li>
                <li>3. Once verified, your {order.planName} plan is activated and your invoice marked paid.</li>
                <li>4. You’ll find the invoice and receipt in your subscription dashboard.</li>
              </ol>
            </div>
            <aside>{summary}</aside>
          </div>
        </div>
      </PublicShell>
    );
  }

  const invoice = order.invoice;
  const canDownloadInvoice = Boolean(invoice && isPaid);

  return (
    <PublicShell signedIn hideCta>
      <div className="mx-auto max-w-5xl px-5 py-10 sm:px-8 md:py-14">
        <div className="rounded-2xl border border-forest/20 bg-forest-mist/50 p-6 md:p-8">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-forest text-ivory">
            <CheckIcon className="h-5 w-5" strokeWidth={2.4} />
          </span>
          <p className="eyebrow-ink mt-4">{isFree ? "Free plan activated" : "Payment confirmed"}</p>
          <h1 className="mt-2 max-w-2xl font-display text-3xl leading-tight text-charcoal md:text-4xl">
            {order.kind === "renewal"
              ? `Your ${order.planName} plan has been renewed`
              : order.kind === "change"
                ? `You’re now on ${order.planName}`
                : `Welcome to ${order.planName}`}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-charcoal/80">
            {isFree
              ? "Your Starter plan is active right away — no payment was needed."
              : `${money(order.totalCents)} received and verified for order ${order.number}.`}{" "}
            {periodEndText
              ? order.billingCycle === "free" || !order.periodMonths
                ? "There is no expiry date on your plan."
                : `You’re covered until ${periodEndText}. Your plan does not renew automatically — we’ll remind you before it ends.`
              : "Your plan details are available in your subscription dashboard."}
          </p>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Link href="/subscription" className="btn-primary btn-lg">
              Go to subscription dashboard
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
            <Link href="/library" className="btn-outline">
              Add your first service
            </Link>
          </div>
        </div>

        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_0.9fr]">
          <div className="space-y-5">
            <div className="rounded-2xl border border-line bg-white p-5 md:p-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Next steps</p>
              <ol className="mt-4 space-y-4">
                <li className="flex items-start gap-3">
                  <span className="flex h-7 w-7 flex-none items-center justify-center rounded-full bg-forest-mist text-[11px] font-semibold text-forest">1</span>
                  <div className="min-w-0 text-[13px] leading-relaxed">
                    <p className="font-medium text-charcoal">Publish your eligible services</p>
                    <p className="mt-0.5 text-muted">
                      Add services from your library so travellers can discover you. Your plan’s listing and featured
                      allowances are shown on the dashboard.
                    </p>
                    <Link href="/library" className="link-quiet mt-1 inline-flex items-center gap-1 text-xs font-medium">
                      Go to Library <ArrowRightIcon className="h-3 w-3" />
                    </Link>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <span className="flex h-7 w-7 flex-none items-center justify-center rounded-full bg-forest-mist text-[11px] font-semibold text-forest">2</span>
                  <div className="min-w-0 text-[13px] leading-relaxed">
                    <p className="font-medium text-charcoal">Finish your trust checks</p>
                    <p className="mt-0.5 text-muted">
                      Verification status:{" "}
                      <span className="font-medium text-charcoal">
                        {VERIFICATION_STATUS_LABELS[profile?.verificationStatus ?? "NOT_SUBMITTED"] ?? "Not submitted"}
                      </span>
                      .{" "}
                      {profile?.verificationStatus === "PENDING"
                        ? "Our team is reviewing the documents you submitted — no action needed right now."
                        : profile?.verificationStatus === "VERIFIED"
                          ? "Your business is verified."
                          : "Upload your documents from your subscription page whenever you’re ready."}
                    </p>
                    <Link href="/subscription/verification" className="link-quiet mt-1 inline-flex items-center gap-1 text-xs font-medium">
                      Manage verification <ArrowRightIcon className="h-3 w-3" />
                    </Link>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <span className="flex h-7 w-7 flex-none items-center justify-center rounded-full bg-forest-mist text-[11px] font-semibold text-forest">3</span>
                  <div className="min-w-0 text-[13px] leading-relaxed">
                    <p className="font-medium text-charcoal">Start building itineraries and quotes</p>
                    <p className="mt-0.5 text-muted">
                      Use the itinerary planner and quotations to turn enquiries into booked journeys.
                    </p>
                    <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
                      <Link href="/itineraries/new" className="link-quiet inline-flex items-center gap-1 text-xs font-medium">
                        Build an itinerary <ArrowRightIcon className="h-3 w-3" />
                      </Link>
                      <Link href="/bookings" className="link-quiet inline-flex items-center gap-1 text-xs font-medium">
                        Review enquiries <ArrowRightIcon className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>
                </li>
              </ol>
            </div>

            <div className="rounded-2xl border border-line bg-white p-5 md:p-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Invoice &amp; receipt</p>
              {canDownloadInvoice && invoice ? (
                <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-forest-mist text-forest">
                      <ReceiptIcon className="h-4 w-4" />
                    </span>
                    <div className="text-[13px]">
                      <p className="font-medium text-charcoal">Invoice {invoice.number}</p>
                      <p className="text-xs text-muted">
                        {order.planName} · {cycleSummary(order)} · {money(order.totalCents)} · Paid
                      </p>
                    </div>
                  </div>
                  <a
                    href={`/api/subscription/invoices/${invoice.id}/pdf`}
                    className="btn-outline btn-sm flex-none"
                    target="_blank"
                    rel="noreferrer"
                  >
                    <FileIcon className="h-3.5 w-3.5" />
                    Download receipt (PDF)
                  </a>
                </div>
              ) : (
                <p className="mt-2 text-[13px] text-muted">
                  Your invoice will be available here and in your subscription dashboard.
                </p>
              )}
            </div>
          </div>

          <aside className="space-y-4">
            {summary}
            <p className="flex items-start gap-2 text-[11px] leading-relaxed text-muted">
              <ShieldIcon className="mt-0.5 h-3.5 w-3.5 flex-none text-forest" />
              <span>
                Questions about your order?{" "}
                {contact.email ? (
                  <a href={`mailto:${contact.email}?subject=${encodeURIComponent(`Order ${order.number}`)}`} className="link-quiet">
                    {contact.email}
                  </a>
                ) : (
                  <Link href="/contact" className="link-quiet">
                    Contact our team
                  </Link>
                )}{" "}
                — quote order reference {order.number}.
              </span>
            </p>
          </aside>
        </div>
      </div>
    </PublicShell>
  );
}
