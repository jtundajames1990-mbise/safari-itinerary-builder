import { categoryLabel, PAYMENT_METHOD_LABELS } from "@/lib/subscription/catalog";
import { formatCents } from "@/lib/subscription/pricing";

export interface OrderSummaryOrder {
  number: string;
  planName: string;
  category: string;
  billingCycle: string;
  kind: string;
  currency: string;
  subtotalCents: number;
  discountCents: number;
  discountLabel: string | null;
  taxLabel: string | null;
  taxRatePct: number;
  taxCents: number;
  totalCents: number;
  periodMonths: number;
  paymentMethod: string | null;
  paymentReference?: string | null;
}

export function cycleSummary(order: Pick<OrderSummaryOrder, "billingCycle" | "periodMonths" | "planName">): string {
  if (order.billingCycle === "free") return "Free plan — no expiry";
  if (order.billingCycle === "annual") return `Annual · prepaid for ${order.periodMonths || 12} months`;
  return "Monthly · prepaid for 1 month";
}

export function OrderSummaryCard({
  order,
  title = "Order summary",
  compact = false,
}: {
  order: OrderSummaryOrder;
  title?: string;
  compact?: boolean;
}) {
  const money = (cents: number) => formatCents(cents, order.currency);
  const free = order.billingCycle === "free" || (order.subtotalCents === 0 && order.totalCents === 0);
  const discounted = Math.max(0, order.subtotalCents - order.discountCents);
  const monthly = order.periodMonths >= 12 ? Math.round(discounted / 12) : discounted;
  const monthsLabel =
    order.billingCycle === "annual"
      ? `${order.periodMonths || 12} months at ${money(monthly)}/month`
      : "1 month";

  return (
    <div className={compact ? "rounded-2xl border border-line bg-white p-5" : "rounded-2xl border border-line bg-white p-5 md:p-6"}>
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">{title}</p>
      <dl className="mt-4 space-y-0 divide-y divide-line/70">
        <div className="flex items-baseline justify-between gap-4 py-2.5 text-sm">
          <dt className="text-muted">Plan</dt>
          <dd className="font-medium text-charcoal">{order.planName}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-4 py-2.5 text-sm">
          <dt className="text-muted">Provider category</dt>
          <dd className="font-medium text-charcoal">{categoryLabel(order.category)}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-4 py-2.5 text-sm">
          <dt className="text-muted">Billing period</dt>
          <dd className="text-right font-medium text-charcoal">{cycleSummary(order)}</dd>
        </div>

        {free ? (
          <div className="flex items-baseline justify-between gap-4 py-2.5 text-sm">
            <dt className="text-muted">Starter plan</dt>
            <dd className="tabular font-medium text-charcoal">{money(0)}</dd>
          </div>
        ) : (
          <>
            <div className="flex items-baseline justify-between gap-4 py-2.5 text-sm">
              <dt className="text-muted">
                {order.planName} — {monthsLabel}
              </dt>
              <dd className="tabular font-medium text-charcoal">{money(order.subtotalCents)}</dd>
            </div>
            {order.discountCents > 0 ? (
              <div className="flex items-baseline justify-between gap-4 py-2.5 text-sm">
                <dt className="text-[#5E4722]">{order.discountLabel ?? "Discount"}</dt>
                <dd className="tabular font-medium text-[#5E4722]">−{money(order.discountCents)}</dd>
              </div>
            ) : null}
            {order.discountCents > 0 ? (
              <div className="flex items-baseline justify-between gap-4 py-2.5 text-sm">
                <dt className="text-muted">Subtotal</dt>
                <dd className="tabular font-medium text-charcoal">{money(discounted)}</dd>
              </div>
            ) : null}
            {order.taxCents > 0 || order.taxRatePct > 0 ? (
              <div className="flex items-baseline justify-between gap-4 py-2.5 text-sm">
                <dt className="text-muted">
                  {order.taxLabel || "Tax"}
                  {order.taxRatePct > 0 ? ` (${order.taxRatePct}%)` : ""}
                </dt>
                <dd className="tabular font-medium text-charcoal">{money(order.taxCents)}</dd>
              </div>
            ) : null}
          </>
        )}

        <div className="flex items-baseline justify-between gap-4 py-3.5">
          <dt className="font-display text-lg text-charcoal">{free ? "Total" : "Total due"}</dt>
          <dd className="tabular font-display text-2xl text-forest">{money(order.totalCents)}</dd>
        </div>
      </dl>

      <div className="mt-1 space-y-1 text-[11px] leading-relaxed text-muted">
        <p>Order reference: <span className="font-medium text-charcoal">{order.number}</span></p>
        {order.paymentMethod && order.paymentMethod !== "free" ? (
          <p>Payment method: {PAYMENT_METHOD_LABELS[order.paymentMethod] ?? order.paymentMethod}</p>
        ) : null}
        {order.kind === "renewal" ? <p>This order renews your current plan and extends its end date.</p> : null}
        {order.kind === "change" ? (
          <p>This order switches your plan. The new plan and billing period start once payment is confirmed.</p>
        ) : null}
        {!free ? <p>Prepaid for the period chosen. Subscriptions do not renew automatically.</p> : null}
      </div>
    </div>
  );
}
