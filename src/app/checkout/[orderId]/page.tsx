import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getBankTransferDetails, getContactConfig, getPaymentMethods } from "@/lib/subscription/config";
import { getOrderForOperator, parseOrderEvents } from "@/lib/subscription/service";
import { formatCents } from "@/lib/subscription/pricing";
import { formatDayTime as formatDateTime } from "@/lib/subscription/dates";
import { PublicShell } from "@/components/public/public-shell";
import { AlertIcon, ArrowRightIcon, ClockIcon, ShieldIcon } from "@/components/public/icons";
import { OrderSummaryCard, cycleSummary } from "./summary";
import { CheckoutClient } from "./checkout-client";
import { ReopenOrderButton } from "./order-recovery";
import { BankTransferPanel } from "./bank-instructions";

export const metadata: Metadata = {
  title: "Checkout · Things To Do and Safaris",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

function StatePanel({
  tone,
  title,
  children,
  actions,
}: {
  tone: "error" | "neutral" | "warn";
  title: string;
  children: React.ReactNode;
  actions?: React.ReactNode;
}) {
  const styles = {
    error: "border-red-200 bg-red-50/70 text-red-900",
    neutral: "border-line bg-ivory/70 text-charcoal",
    warn: "border-[#C79A45]/40 bg-gold-pale/50 text-[#5E4722]",
  }[tone];
  return (
    <div className={`rounded-2xl border p-6 md:p-8 ${styles}`}>
      <div className="flex items-start gap-3">
        <AlertIcon className="mt-0.5 h-5 w-5 flex-none" />
        <div className="min-w-0">
          <h2 className="font-display text-2xl leading-snug">{title}</h2>
          <div className="mt-2 text-sm leading-relaxed opacity-90">{children}</div>
          {actions ? <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">{actions}</div> : null}
        </div>
      </div>
    </div>
  );
}

export default async function CheckoutPage({
  params,
  searchParams,
}: {
  params: Promise<{ orderId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { orderId } = await params;
  const sp = await searchParams;
  const session = await getSession();
  if (!session) redirect("/login");

  const [order, user, operator, spMethods, spBank, contact] = await Promise.all([
    getOrderForOperator(orderId, session.operatorId),
    db.user.findUnique({ where: { id: session.id }, select: { name: true, email: true } }),
    db.operator.findUnique({ where: { id: session.operatorId }, select: { name: true } }),
    Promise.resolve(getPaymentMethods()),
    Promise.resolve(getBankTransferDetails()),
    Promise.resolve(getContactConfig()),
  ]);
  if (!order || !user) notFound();
  if (order.status === "PAID") redirect(`/checkout/${orderId}/confirmation`);

  const money = (cents: number) => formatCents(cents, order.currency);
  const totalText = money(order.totalCents);
  const justCancelled = sp.cancelled === "1";
  const lastFailure = [...parseOrderEvents(order.eventsJson)].reverse().find((e) => e.type === "FAILED");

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

  return (
    <PublicShell signedIn hideCta>
      <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8 md:py-12">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
          <Link href="/subscription" className="link-quiet">
            Subscription
          </Link>
          <span aria-hidden="true">/</span>
          <span>Checkout</span>
          <span aria-hidden="true">/</span>
          <span className="font-medium text-charcoal">{order.number}</span>
        </div>

        {order.status === "PENDING_PAYMENT" ? (
          <>
            <header className="mt-4">
              <p className="eyebrow-ink">Secure checkout</p>
              <h1 className="mt-2 max-w-2xl font-display text-4xl leading-[1.08] text-charcoal md:text-5xl">
                Complete your subscription
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted md:text-base">
                {order.planName} · {cycleSummary(order)}. Nothing is activated until your payment is verified — review the
                summary, add your billing details and choose how to pay.
              </p>
            </header>

            {justCancelled ? (
              <div className="mt-6 rounded-xl border border-[#C79A45]/40 bg-gold-pale/50 px-4 py-3 text-[13px] leading-relaxed text-[#5E4722]" role="status">
                <span className="font-semibold">Payment wasn’t completed.</span> Nothing has been charged — your order is
                still reserved and you can try again below.
              </div>
            ) : null}

            <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1.08fr_0.92fr]">
              <div className="min-w-0">
                <CheckoutClient
                  orderId={order.id}
                  planId={order.planId}
                  methods={spMethods}
                  totalText={totalText}
                  supportEmail={contact.email}
                  defaults={{
                    billingName: order.billingName ?? user.name,
                    billingEmail: order.billingEmail ?? user.email,
                    billingPhone: order.billingPhone ?? "",
                    billingCompany: order.billingCompany ?? operator?.name ?? "",
                    billingAddress: order.billingAddress ?? "",
                    billingCountry: order.billingCountry ?? "Tanzania",
                    billingTaxId: order.billingTaxId ?? "",
                  }}
                />
              </div>
              <aside className="min-w-0 space-y-4 lg:sticky lg:top-24">
                {summary}
                <ul className="space-y-2.5 rounded-2xl border border-line bg-ivory/60 p-5 text-[12px] leading-relaxed text-charcoal/75">
                  <li className="flex items-start gap-2.5">
                    <ShieldIcon className="mt-0.5 h-3.5 w-3.5 flex-none text-forest" />
                    <span>Your plan activates only after the payment is verified on our side — never from a browser redirect.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <ClockIcon className="mt-0.5 h-3.5 w-3.5 flex-none text-forest" />
                    <span>This order is reserved for 72 hours. If it expires, nothing is charged and you can restart it from your dashboard.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <ArrowRightIcon className="mt-0.5 h-3.5 w-3.5 flex-none text-forest" />
                    <span>
                      Questions before paying?{" "}
                      <Link href="/contact" className="link-quiet">
                        Contact our team
                      </Link>
                      {contact.email ? (
                        <>
                          {" "}or email{" "}
                          <a href={`mailto:${contact.email}`} className="link-quiet">
                            {contact.email}
                          </a>
                        </>
                      ) : null}
                      .
                    </span>
                  </li>
                </ul>
              </aside>
            </div>
          </>
        ) : null}

        {order.status === "AWAITING_VERIFICATION" ? (
          <>
            <header className="mt-4">
              <p className="eyebrow-ink">Bank transfer</p>
              <h1 className="mt-2 max-w-2xl font-display text-4xl leading-[1.08] text-charcoal md:text-5xl">
                Complete your bank transfer
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted md:text-base">
                Transfer <span className="font-semibold text-charcoal">{totalText}</span> quoting reference{" "}
                <span className="font-semibold text-charcoal">{order.number}</span>. Your {order.planName} plan activates as
                soon as our team verifies the payment — we’ll notify you and update your dashboard.
              </p>
            </header>

            <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1.08fr_0.92fr]">
              <div className="min-w-0">
                <BankTransferPanel
                  orderId={order.id}
                  orderNumber={order.number}
                  bank={spBank}
                  existingReference={order.paymentReference}
                />
              </div>
              <aside className="min-w-0 space-y-4 lg:sticky lg:top-24">
                {summary}
                <div className="rounded-2xl border border-line bg-ivory/60 p-5 text-[12px] leading-relaxed text-charcoal/75">
                  <p className="font-semibold text-charcoal">What happens next</p>
                  <ol className="mt-2 list-decimal space-y-1.5 pl-4">
                    <li>Make the transfer using the details on this page.</li>
                    <li>Save your transfer reference above so we can match the payment.</li>
                    <li>Our team verifies the payment and activates your plan — you’ll see it on your subscription dashboard.</li>
                  </ol>
                  {contact.email || contact.phone ? (
                    <p className="mt-3">
                      Need help?{" "}
                      {contact.email ? (
                        <a href={`mailto:${contact.email}`} className="link-quiet">
                          {contact.email}
                        </a>
                      ) : null}
                      {contact.email && contact.phone ? " · " : null}
                      {contact.phone ? <span>{contact.phone}</span> : null}
                    </p>
                  ) : null}
                </div>
              </aside>
            </div>
          </>
        ) : null}

        {order.status === "FAILED" ? (
          <>
            <header className="mt-4">
              <p className="eyebrow-ink">Payment not completed</p>
              <h1 className="mt-2 max-w-2xl font-display text-4xl leading-[1.08] text-charcoal md:text-5xl">
                Your payment didn’t go through
              </h1>
            </header>
            <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1.08fr_0.92fr]">
              <StatePanel
                tone="error"
                title="Nothing has been charged for this attempt"
                actions={
                  <>
                    <ReopenOrderButton orderId={order.id} label="Try payment again" />
                    <Link href="/subscription" className="btn-ghost">
                      Back to subscription
                    </Link>
                  </>
                }
              >
                <p>
                  {order.failureReason ??
                    lastFailure?.message ??
                    "The payment provider didn’t confirm this payment."}{" "}
                  You can restart checkout and try again — your order and details are saved.
                </p>
                {order.failedAt ? (
                  <p className="mt-2 text-xs opacity-80">Recorded {formatDateTime(order.failedAt)}.</p>
                ) : null}
                <p className="mt-3">
                  If money left your account, contact our team with order reference{" "}
                  <span className="font-semibold">{order.number}</span> before trying again.
                </p>
              </StatePanel>
              <aside className="min-w-0">{summary}</aside>
            </div>
          </>
        ) : null}

        {order.status === "CANCELLED" ? (
          <>
            <header className="mt-4">
              <p className="eyebrow-ink">Order cancelled</p>
              <h1 className="mt-2 max-w-2xl font-display text-4xl leading-[1.08] text-charcoal md:text-5xl">
                This order was cancelled
              </h1>
            </header>
            <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1.08fr_0.92fr]">
              <StatePanel
                tone="neutral"
                title="Nothing was charged"
                actions={
                  <>
                    <ReopenOrderButton orderId={order.id} label="Resume checkout" />
                    <Link href="/pricing" className="btn-outline">
                      Compare plans
                    </Link>
                  </>
                }
              >
                <p>
                  Order {order.number} for {order.planName} was cancelled and its invoice voided. You can resume it below,
                  or choose a different plan if your needs have changed.
                </p>
              </StatePanel>
              <aside className="min-w-0">{summary}</aside>
            </div>
          </>
        ) : null}

        {order.status === "EXPIRED" ? (
          <>
            <header className="mt-4">
              <p className="eyebrow-ink">Checkout expired</p>
              <h1 className="mt-2 max-w-2xl font-display text-4xl leading-[1.08] text-charcoal md:text-5xl">
                This checkout has expired
              </h1>
            </header>
            <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1.08fr_0.92fr]">
              <StatePanel
                tone="warn"
                title="No payment was taken"
                actions={
                  <>
                    <ReopenOrderButton orderId={order.id} label="Restart checkout" />
                    <Link href={`/onboarding?plan=${encodeURIComponent(order.planId)}`} className="btn-ghost">
                      Choose a different plan
                    </Link>
                  </>
                }
              >
                <p>
                  Order {order.number} reserved {order.planName} ({cycleSummary(order)}) but checkout wasn’t completed in
                  time, so the reservation expired. Restart it to get a fresh 72-hour window — your billing details are
                  kept.
                </p>
              </StatePanel>
              <aside className="min-w-0">{summary}</aside>
            </div>
          </>
        ) : null}
      </div>
    </PublicShell>
  );
}
