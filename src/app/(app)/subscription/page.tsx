import type { Metadata } from "next";
import Link from "next/link";
import clsx from "clsx";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageHeader, EmptyState } from "@/components/ui";
import {
  categoryLabel,
  ORDER_STATUS_LABELS,
  SUBSCRIPTION_STATUS_LABELS,
  VERIFICATION_STATUS_LABELS,
  isBillingCycle,
} from "@/lib/subscription/catalog";
import { getPlans } from "@/lib/subscription/plans";
import { formatCents, planQuote, resolvePlan } from "@/lib/subscription/pricing";
import { formatDay } from "@/lib/subscription/dates";
import { getPlanContext, listOrdersForOperator, reconcileOrderExpiry, type OrderWithInvoice } from "@/lib/subscription/service";
import {
  AlertIcon,
  ArrowRightIcon,
  ClockIcon,
  CompassIcon,
  FileIcon,
  MailIcon,
  PlusIcon,
  ReceiptIcon,
  ShieldIcon,
  UsersIcon,
} from "@/components/public/icons";
import { CancelPlanButton, ResumePlanButton } from "./manage-buttons";

export const metadata: Metadata = {
  title: "Subscription · Things To Do and Safaris",
};

export const dynamic = "force-dynamic";

function statusChip(status: string): string {
  switch (status) {
    case "ACTIVE":
      return "border-forest/25 bg-forest-mist text-forest-deep";
    case "EXPIRING":
    case "CANCELLING":
      return "border-[#C79A45]/45 bg-gold-pale text-[#5E4722]";
    case "EXPIRED":
    case "SUSPENDED":
    case "CANCELLED":
      return "border-red-200 bg-red-50 text-red-700";
    default:
      return "border-line bg-ivory text-muted";
  }
}

function orderChip(status: string): string {
  switch (status) {
    case "PAID":
      return "border-forest/25 bg-forest-mist text-forest-deep";
    case "PENDING_PAYMENT":
    case "AWAITING_VERIFICATION":
      return "border-[#C79A45]/45 bg-gold-pale text-[#5E4722]";
    case "FAILED":
      return "border-red-200 bg-red-50 text-red-700";
    default:
      return "border-line bg-ivory text-muted";
  }
}

function Notice({
  tone,
  title,
  children,
}: {
  tone: "warn" | "error" | "info";
  title: string;
  children: React.ReactNode;
}) {
  const styles = {
    warn: "border-[#C79A45]/40 bg-gold-pale/50 text-[#5E4722]",
    error: "border-red-200 bg-red-50/80 text-red-900",
    info: "border-forest/15 bg-forest-mist/70 text-forest-deep",
  }[tone];
  return (
    <div className={clsx("rounded-2xl border px-4 py-3.5 md:px-5", styles)} role={tone === "error" ? "alert" : "status"}>
      <div className="flex items-start gap-3">
        <AlertIcon className="mt-0.5 h-4 w-4 flex-none" />
        <div className="min-w-0 text-[13px] leading-relaxed">
          <p className="font-semibold">{title}</p>
          <div className="mt-0.5 opacity-90">{children}</div>
        </div>
      </div>
    </div>
  );
}

function UsageRow({
  label,
  used,
  limit,
  detail,
  href,
  hrefLabel,
}: {
  label: string;
  used: number;
  limit: number | null;
  detail?: string;
  href: string;
  hrefLabel: string;
}) {
  const unlimited = limit === null;
  const pct = unlimited ? 0 : limit === 0 ? 100 : Math.min(100, Math.round((used / limit) * 100));
  const atLimit = !unlimited && used >= limit;

  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm font-medium text-charcoal">{label}</p>
        <p className="tabular text-sm text-muted">
          <span className={clsx("font-semibold", atLimit ? "text-[#8A5A14]" : "text-charcoal")}>{used}</span>
          {unlimited ? " used · no plan limit" : ` of ${limit} used`}
        </p>
      </div>
      {unlimited ? null : (
        <div
          className="usage-track mt-2"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={limit}
          aria-valuenow={Math.min(used, limit)}
          aria-label={`${label}: ${used} of ${limit} used`}
        >
          <div className={clsx(atLimit ? "usage-fill-warn" : "usage-fill")} style={{ width: `${Math.max(pct, used > 0 ? 4 : 0)}%` }} />
        </div>
      )}
      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-muted">
        <span>
          {detail ?? (atLimit ? "Allowance fully used" : unlimited ? "Legacy workspace — limits not applied" : `${Math.max(0, (limit ?? 0) - used)} remaining`)}
        </span>
        <Link href={href} className="link-quiet font-medium">
          {hrefLabel}
        </Link>
      </div>
    </div>
  );
}

export default async function SubscriptionPage() {
  const user = await requireUser();

  const [ctx, profile, rawOrders, plans] = await Promise.all([
    getPlanContext(user.operatorId),
    db.partnerProfile.findUnique({
      where: { operatorId: user.operatorId },
      select: { category: true, verificationStatus: true, verificationNote: true, verificationSubmittedAt: true },
    }),
    listOrdersForOperator(user.operatorId),
    getPlans(),
  ]);

  const orders: OrderWithInvoice[] = await Promise.all(rawOrders.map((order) => reconcileOrderExpiry(order)));
  const sub = ctx.subscription;
  const effStatus = ctx.effective.status;
  const usable = effStatus === "ACTIVE" || effStatus === "EXPIRING" || effStatus === "CANCELLING";
  const hasPlan = Boolean(sub && usable);
  const starterFallback = !sub && ctx.limits.source === "starter" && ctx.plan !== null;
  const statusLabel = SUBSCRIPTION_STATUS_LABELS[effStatus] ?? effStatus;
  const displayStatusLabel = starterFallback ? "Starter allowances" : statusLabel;
  const status = sub?.status === "SUSPENDED" ? "SUSPENDED" : effStatus;
  const verificationStatus = profile?.verificationStatus ?? "NOT_SUBMITTED";
  const openOrder = orders.find((o) => o.status === "PENDING_PAYMENT" || o.status === "AWAITING_VERIFICATION") ?? null;

  const activePlan = sub?.plan ?? null;
  const activeResolved = sub && usable ? resolvePlan(sub.plan, sub.category) : activePlan ? resolvePlan(activePlan, sub?.category) : null;
  const cycle = sub && isBillingCycle(sub.billingCycle) ? sub.billingCycle : null;
  const quote = activeResolved && cycle && !activeResolved.free ? planQuote(activeResolved, cycle) : null;
  const money = (cents: number | null | undefined, currency?: string) =>
    formatCents(cents, currency ?? activePlan?.currency ?? plans[0]?.currency ?? "USD");

  const periodEnd = sub?.currentPeriodEnd ?? null;
  const endText = periodEnd ? formatDay(periodEnd) : sub?.plan.free ? "No expiry" : "—";
  const daysLeft = ctx.effective.daysLeft;

  const planNameDisplay =
    sub && hasPlan ? sub.plan.name : sub ? `${sub.plan.name}` : starterFallback ? ctx.plan!.name : "No plan on file";
  const planTagline = sub
    ? hasPlan
      ? sub.plan.tagline
      : `Your ${sub.plan.name} plan is ${statusLabel.toLowerCase()}. Your workspace currently has Starter allowances.`
    : starterFallback
      ? "No paid plan is active yet. Your workspace is on Starter allowances until your first order is paid."
      : "This workspace was set up before subscriptions. You can keep using the tools, or choose a plan for a verified profile and higher allowances.";

  const billingText = sub && hasPlan
    ? sub.plan.free || sub.billingCycle === "free"
      ? "Free plan · no expiry"
      : sub.billingCycle === "annual"
        ? "Annual · prepaid for 12 months"
        : "Monthly · prepaid for 1 month"
    : sub && !hasPlan && cycle
      ? sub.billingCycle === "annual"
        ? "Annual · prepaid for 12 months"
        : "Monthly · prepaid for 1 month"
      : starterFallback
        ? "Starter · free plan"
        : "—";

  const priceText = activeResolved && sub
    ? activeResolved.free || sub.billingCycle === "free"
      ? "Free"
      : cycle && quote
        ? cycle === "annual"
          ? `${money(activeResolved.effectiveAnnualCents)} / year`
          : `${money(activeResolved.effectiveMonthlyCents)} / month`
        : "—"
    : starterFallback
      ? "Free"
      : "—";

  const usageSourceNote =
    ctx.limits.source === "starter" && sub
      ? `Starter allowances apply while your ${sub.plan.name} plan is ${statusLabel.toLowerCase()}.`
      : starterFallback
        ? "Starter allowances apply until your first paid plan is active."
        : ctx.limits.source === "legacy"
          ? "Legacy workspace — plan limits are not applied."
          : null;

  return (
    <div>
      <PageHeader
        eyebrow="Subscription"
        title="Plan, usage & billing"
        description="Your current plan, what you’re using, verification and every invoice in one place."
        actions={
          <>
            <Link href="/pricing" className="btn-ghost">
              View public pricing
            </Link>
            <Link href="/subscription/plans" className="btn-primary">
              {hasPlan ? "Change plan" : "Choose a plan"}
            </Link>
          </>
        }
      />

      {/* Status warnings */}
      <div className="mb-6 space-y-3">
        {effStatus === "EXPIRING" && sub ? (
          <Notice tone="warn" title={`Your ${sub.plan.name} plan expires in ${daysLeft ?? 0} day${daysLeft === 1 ? "" : "s"} on ${endText}`}>
            Renew before then to keep your current listings, staff accounts and tools. After expiry your workspace moves to
            Starter allowances — nothing is deleted.{" "}
            <Link href="/subscription/plans" className="font-semibold underline underline-offset-2">
              Renew your plan
            </Link>
            .
          </Notice>
        ) : null}
        {effStatus === "CANCELLING" && sub ? (
          <Notice tone="warn" title={`Your ${sub.plan.name} plan is set to end on ${endText}`}>
            You keep full access until then. After that, your workspace moves to Starter allowances. Changed your mind? Use
            “Keep my plan” below.
          </Notice>
        ) : null}
        {effStatus === "EXPIRED" && sub ? (
          <Notice tone="error" title={`Your ${sub.plan.name} plan expired on ${endText}`}>
            Your workspace is now limited to Starter allowances: {ctx.limits.listingLimit ?? 3} listings and{" "}
            {ctx.limits.staffLimit ?? 1} staff account. Your data is safe. Choose a plan to restore your previous
            allowances — or stay on Starter at no cost.{" "}
            <Link href="/subscription/plans" className="font-semibold underline underline-offset-2">
              View plans
            </Link>
            .
          </Notice>
        ) : null}
        {effStatus === "SUSPENDED" && sub ? (
          <Notice tone="error" title="Your subscription is suspended">
            {sub.suspensionReason
              ? `Reason: ${sub.suspensionReason}`
              : "Please contact our team to resolve this and restore your plan."}{" "}
            Your workspace is limited to Starter allowances until the suspension is lifted.
          </Notice>
        ) : null}
        {effStatus === "CANCELLED" && sub ? (
          <Notice tone="warn" title="Your subscription is cancelled">
            Your plan is no longer active. Choose a plan whenever you’re ready to reactivate your allowances and tools.
          </Notice>
        ) : null}
        {openOrder ? (
          <Notice tone="info" title={openOrder.status === "AWAITING_VERIFICATION" ? `Order ${openOrder.number} is awaiting payment verification` : `Order ${openOrder.number} is awaiting payment`}>
            {openOrder.planName} · {money(openOrder.totalCents, openOrder.currency)} ·{" "}
            {openOrder.billingCycle === "annual" ? "Annual" : "Monthly"} plan.{" "}
            <Link href={`/checkout/${openOrder.id}`} className="font-semibold underline underline-offset-2">
              {openOrder.status === "AWAITING_VERIFICATION" ? "View transfer instructions" : "Continue checkout"}
            </Link>
            .
          </Notice>
        ) : null}
        {verificationStatus === "REJECTED" ? (
          <Notice tone="error" title="Your verification documents need attention">
            {profile?.verificationNote ?? "Please review our feedback and upload updated documents."}{" "}
            <Link href="/subscription/verification" className="font-semibold underline underline-offset-2">
              Update documents
            </Link>
            .
          </Notice>
        ) : null}
      </div>

      {/* Plan + usage */}
      <div className="grid items-stretch gap-6 lg:grid-cols-[1.08fr_0.92fr]">
        <section className="relative flex flex-col overflow-hidden rounded-2xl bg-forest p-6 text-ivory shadow-lift md:p-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-gold-soft">Current plan</p>
              <h2 className="mt-2 font-display text-3xl leading-tight text-ivory">{planNameDisplay}</h2>
              <p className="mt-1.5 max-w-md text-sm leading-relaxed text-ivory/70">{planTagline}</p>
            </div>
            <span className={clsx("chip flex-none border", statusChip(starterFallback ? "NONE" : status))}>{displayStatusLabel}</span>
          </div>

          {sub && hasPlan && effStatus === "EXPIRING" && periodEnd ? (
            <p className="mt-4 inline-flex w-fit items-center gap-2 rounded-full bg-ivory/10 px-3 py-1 text-xs font-medium text-gold-soft">
              <ClockIcon className="h-3.5 w-3.5" />
              {daysLeft} day{daysLeft === 1 ? "" : "s"} left · ends {endText}
            </p>
          ) : null}

          <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-ivory/10 pt-5 text-sm">
            <div>
              <dt className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ivory/50">Billing</dt>
              <dd className="mt-1 font-medium text-ivory">{billingText}</dd>
            </div>
            <div>
              <dt className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ivory/50">
                {usable || !sub ? "Active until" : effStatus === "SUSPENDED" ? "Paid through" : "Ended on"}
              </dt>
              <dd className="mt-1 font-medium text-ivory">{endText}</dd>
            </div>
            <div>
              <dt className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ivory/50">Category</dt>
              <dd className="mt-1 font-medium text-ivory">{sub ? categoryLabel(sub.category) : profile?.category ? categoryLabel(profile.category) : "Not set"}</dd>
            </div>
            <div>
              <dt className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ivory/50">Plan price</dt>
              <dd className="mt-1 font-medium text-ivory">{priceText}</dd>
            </div>
          </dl>

          {sub && hasPlan && !sub.plan.free && sub.billingCycle !== "free" ? (
            <p className="mt-4 text-[11px] leading-relaxed text-ivory/55">
              Prepaid for the current period. Subscriptions do not renew automatically — you choose whether to renew
              before {periodEnd ? endText : "the period ends"}.
            </p>
          ) : null}

          <div className="mt-6 flex flex-1 flex-wrap items-end gap-3">
            {sub && usable ? (
              <>
                <Link href="/subscription/plans" className="btn-gold-ink btn-sm">
                  {sub.plan.free ? "Upgrade plan" : effStatus === "EXPIRING" ? "Renew or change plan" : "Change plan"}
                </Link>
                {effStatus === "CANCELLING" ? <ResumePlanButton /> : null}
                <Link href="/pricing" className="btn-outline-ivory btn-sm">
                  Compare plans
                </Link>
                {!sub.plan.free && effStatus !== "CANCELLING" ? (
                  <CancelPlanButton free={false} periodEndText={periodEnd ? endText : null} />
                ) : null}
                {sub.plan.free ? <CancelPlanButton free periodEndText={null} /> : null}
              </>
            ) : (
              <>
                <Link href="/subscription/plans" className="btn-gold-ink btn-sm">
                  {sub ? "Choose a plan" : "Choose your plan"}
                </Link>
                <Link href="/pricing" className="btn-outline-ivory btn-sm">
                  Compare plans
                </Link>
              </>
            )}
          </div>
        </section>

        <section className="card flex flex-col p-6 md:p-7">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Usage &amp; allowances</p>
              <h2 className="mt-1 font-display text-xl text-charcoal">
                {ctx.limits.source === "plan"
                  ? `${ctx.limits.planName} plan limits`
                  : ctx.limits.source === "starter"
                    ? sub
                      ? "Starter allowances in effect"
                      : "Starter allowances"
                    : "Workspace usage"}
              </h2>
            </div>
            {ctx.limits.source === "plan" && activeResolved?.free ? (
              <span className="chip border-line bg-ivory text-muted">Free plan</span>
            ) : null}
          </div>
          {usageSourceNote ? <p className="mt-2 text-xs leading-relaxed text-muted">{usageSourceNote}</p> : null}

          <div className="mt-6 flex-1 space-y-6">
            <UsageRow
              label="Service listings"
              used={ctx.usage.listings}
              limit={ctx.limits.listingLimit}
              detail={
                ctx.usage.listings === 0
                  ? "No listings yet — add your first service"
                  : `${ctx.usage.activeListings} currently active (published)`
              }
              href="/library"
              hrefLabel={ctx.limits.listingLimit !== null && ctx.usage.listings >= ctx.limits.listingLimit ? "Manage / upgrade" : "Manage listings"}
            />
            <UsageRow
              label="Staff accounts"
              used={ctx.usage.staff}
              limit={ctx.limits.staffLimit}
              detail={ctx.usage.staff === 1 ? "You’re the account owner" : "Includes the owner account"}
              href="/team"
              hrefLabel="Manage team"
            />
            <div className="border-t border-line/70 pt-4">
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-sm font-medium text-charcoal">Featured placements</p>
                <p className="text-sm text-muted">
                  {ctx.limits.source === "legacy"
                    ? "No plan limit"
                    : ctx.limits.featuredPlacements > 0
                      ? `${ctx.limits.featuredPlacements} included`
                      : "Not included in your plan"}
                </p>
              </div>
              <p className="mt-1.5 text-xs text-muted">
                {ctx.limits.source === "legacy"
                  ? "Legacy workspaces keep their existing visibility."
                  : ctx.limits.featuredPlacements > 0
                    ? "Featured placements are used to highlight your services across discovery surfaces during your plan period."
                    : "Upgrade to Professional or above to include featured placements for your services."}
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* Verification + quick links */}
      <div className="mt-6 grid items-stretch gap-6 lg:grid-cols-2">
        <section className="card flex flex-col p-6 md:p-7">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Trust &amp; verification</p>
              <h2 className="mt-1 font-display text-xl text-charcoal">Business verification</h2>
            </div>
            <span
              className={clsx(
                "chip flex-none border",
                verificationStatus === "VERIFIED"
                  ? "border-forest/25 bg-forest-mist text-forest-deep"
                  : verificationStatus === "PENDING"
                    ? "border-[#C79A45]/45 bg-gold-pale text-[#5E4722]"
                    : verificationStatus === "REJECTED"
                      ? "border-red-200 bg-red-50 text-red-700"
                      : "border-line bg-ivory text-muted",
              )}
            >
              {VERIFICATION_STATUS_LABELS[verificationStatus] ?? verificationStatus}
            </span>
          </div>
          <p className="mt-3 flex-1 text-sm leading-relaxed text-muted">
            {verificationStatus === "VERIFIED"
              ? "Your business is verified. Travellers see your verified status on your public profile."
              : verificationStatus === "PENDING"
                ? "Our team is reviewing your documents. You’ll be notified as soon as a decision is made."
                : verificationStatus === "REJECTED"
                  ? "Your documents need an update before we can verify your business. Review the feedback and upload new files."
                  : "Upload your licence or registration documents so travellers know your business is legitimate. Verification is required for some categories before your profile is fully trusted."}
          </p>
          {profile?.verificationSubmittedAt && verificationStatus !== "NOT_SUBMITTED" ? (
            <p className="mt-2 text-xs text-muted">
              Last submitted {formatDay(profile.verificationSubmittedAt)}
            </p>
          ) : null}
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Link href="/subscription/verification" className="btn-primary btn-sm">
              {verificationStatus === "VERIFIED" ? "View verification" : verificationStatus === "REJECTED" ? "Update documents" : verificationStatus === "PENDING" ? "View submitted documents" : "Submit documents"}
            </Link>
            <Link href="/policies/verification" className="link-quiet text-xs font-medium">
              Verification policy
            </Link>
          </div>
        </section>

        <section className="card flex flex-col p-6 md:p-7">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Quick links</p>
          <h2 className="mt-1 font-display text-xl text-charcoal">Keep your business moving</h2>
          <ul className="mt-4 flex-1 divide-y divide-line/70">
            {[
              {
                href: "/library",
                title: "Add a service",
                body: "Create a listing travellers can discover and enquire about.",
                icon: <PlusIcon className="h-4 w-4" />,
              },
              {
                href: "/itineraries/new",
                title: "Build an itinerary",
                body: "Plan a day-by-day journey and share it as a branded proposal.",
                icon: <CompassIcon className="h-4 w-4" />,
              },
              {
                href: "/bookings",
                title: "Review enquiries & bookings",
                body: "Follow up on travellers, quotations, deposits and confirmations.",
                icon: <MailIcon className="h-4 w-4" />,
              },
              {
                href: "/team",
                title: "Manage your team",
                body: "Add staff logins within your plan’s staff allowance.",
                icon: <UsersIcon className="h-4 w-4" />,
              },
            ].map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="group flex items-center gap-3.5 py-3 first:pt-0">
                  <span className="flex h-9 w-9 flex-none items-center justify-center rounded-xl bg-forest-mist text-forest transition-colors group-hover:bg-forest group-hover:text-ivory">
                    {item.icon}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium text-charcoal group-hover:text-forest">{item.title}</span>
                    <span className="mt-0.5 block text-xs text-muted">{item.body}</span>
                  </span>
                  <ArrowRightIcon className="h-4 w-4 flex-none text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-forest" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Invoices & payments */}
      <section className="card mt-6 overflow-hidden p-0" id="invoices">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-6 py-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Billing history</p>
            <h2 className="mt-1 font-display text-xl text-charcoal">Invoices &amp; payments</h2>
            <p className="mt-1 text-xs text-muted">
              Receipts are available to download as PDF for every paid order. Subscriptions are prepaid and do not renew
              automatically.
            </p>
          </div>
          <Link href="/policies/refund" className="link-quiet text-xs font-medium">
            Refund policy
          </Link>
        </div>

        {orders.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No orders or invoices yet"
              description="When you choose a plan, your order, invoice and receipt will appear here. The Starter plan is free and generates a $0 invoice for your records."
              action={
                <Link href="/subscription/plans" className="btn-primary">
                  Choose a plan
                </Link>
              }
            />
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="table-base">
                <thead>
                  <tr className="border-b border-line text-left text-[11px] uppercase tracking-[0.1em] text-muted">
                    <th className="px-6 py-3 font-semibold">Order / invoice</th>
                    <th className="px-4 py-3 font-semibold">Plan</th>
                    <th className="px-4 py-3 font-semibold">Date</th>
                    <th className="px-4 py-3 text-right font-semibold">Total</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-6 py-3 text-right font-semibold">Receipt</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr key={order.id} className="border-b border-line/60 last:border-b-0">
                      <td className="px-6 py-4 align-top">
                        <p className="font-medium text-charcoal">{order.number}</p>
                        <p className="mt-0.5 text-xs text-muted">
                          {order.invoice ? order.invoice.number : "No invoice"} · {order.kind === "renewal" ? "Renewal" : order.kind === "change" ? "Plan change" : "New subscription"}
                        </p>
                      </td>
                      <td className="px-4 py-4 align-top">
                        <p className="font-medium text-charcoal">{order.planName}</p>
                        <p className="mt-0.5 text-xs text-muted">
                          {categoryLabel(order.category)} · {order.billingCycle === "free" ? "Free" : order.billingCycle === "annual" ? "Annual" : "Monthly"}
                        </p>
                      </td>
                      <td className="px-4 py-4 align-top text-sm text-charcoal/80">
                        {formatDay(order.paidAt ?? order.createdAt)}
                      </td>
                      <td className="tabular px-4 py-4 align-top text-right font-medium text-charcoal">
                        {money(order.totalCents, order.currency)}
                      </td>
                      <td className="px-4 py-4 align-top">
                        <span className={clsx("chip border", orderChip(order.status))}>
                          {ORDER_STATUS_LABELS[order.status] ?? order.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 align-top text-right">
                        <OrderAction order={order} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <ul className="divide-y divide-line/70 md:hidden">
              {orders.map((order) => (
                <li key={order.id} className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium text-charcoal">{order.planName}</p>
                      <p className="mt-0.5 text-xs text-muted">
                        {order.number} · {formatDay(order.paidAt ?? order.createdAt)}
                      </p>
                    </div>
                    <span className={clsx("chip flex-none border", orderChip(order.status))}>
                      {ORDER_STATUS_LABELS[order.status] ?? order.status}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-muted">
                    {categoryLabel(order.category)} · {order.billingCycle === "free" ? "Free" : order.billingCycle === "annual" ? "Annual" : "Monthly"} ·{" "}
                    <span className="tabular font-medium text-charcoal">{money(order.totalCents, order.currency)}</span>
                    {order.invoice ? ` · ${order.invoice.number}` : ""}
                  </p>
                  <div className="mt-3">
                    <OrderAction order={order} />
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-muted">
        <ShieldIcon className="mt-0.5 h-3.5 w-3.5 flex-none text-forest" />
        <span>
          Need an invoice correction, refund or help with a payment? Read our{" "}
          <Link href="/policies/refund" className="link-quiet">
            Refund Policy
          </Link>{" "}
          or{" "}
          <Link href="/contact" className="link-quiet">
            contact our team
          </Link>{" "}
          with your order reference. Receipts are only issued for payments verified on our side.
        </span>
      </p>
    </div>
  );
}

function OrderAction({ order }: { order: OrderWithInvoice }) {
  if (order.status === "PAID") {
    const invoice = order.invoice;
    return (
      <div className="flex flex-wrap items-center gap-2 md:justify-end">
        {invoice && invoice.status === "PAID" ? (
          <a
            href={`/api/subscription/invoices/${invoice.id}/pdf`}
            target="_blank"
            rel="noreferrer"
            className="btn-outline btn-sm"
          >
            <FileIcon className="h-3.5 w-3.5" />
            Receipt (PDF)
          </a>
        ) : (
          <span className="text-xs text-muted">Receipt pending</span>
        )}
        <Link href={`/checkout/${order.id}/confirmation`} className="btn-ghost btn-sm">
          Details
        </Link>
      </div>
    );
  }
  if (order.status === "PENDING_PAYMENT") {
    return (
      <Link href={`/checkout/${order.id}`} className="btn-primary btn-sm">
        Continue checkout
      </Link>
    );
  }
  if (order.status === "AWAITING_VERIFICATION") {
    return (
      <Link href={`/checkout/${order.id}`} className="btn-outline btn-sm">
        <ReceiptIcon className="h-3.5 w-3.5" />
        View instructions
      </Link>
    );
  }
  return (
    <Link href={`/checkout/${order.id}`} className="btn-ghost btn-sm">
      {order.status === "FAILED" ? "Retry payment" : order.status === "EXPIRED" ? "Restart checkout" : "Review order"}
    </Link>
  );
}
