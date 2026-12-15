import type { Metadata } from "next";
import Link from "next/link";
import clsx from "clsx";
import { PageHeader } from "@/components/ui";
import { db } from "@/lib/db";
import {
  categoryLabel,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  SUBSCRIPTION_STATUS_LABELS,
} from "@/lib/subscription/catalog";
import { formatCents } from "@/lib/subscription/pricing";
import { effectiveStatus, formatDay, formatDayTime } from "@/lib/subscription/dates";
import { listAllOrders, listAllSubscriptions } from "@/lib/subscription/service";
import { ReceiptIcon } from "@/components/public/icons";
import { ConfirmPaymentForm, FailOrderForm, SubscriptionActions } from "../client";

export const metadata: Metadata = {
  title: "Payments · Admin · Things To Do and Safaris",
};

export const dynamic = "force-dynamic";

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

function subChip(status: string): string {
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

const STATUS_ORDER = ["AWAITING_VERIFICATION", "PENDING_PAYMENT", "PAID", "FAILED", "CANCELLED", "EXPIRED"];

export default async function AdminPaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const params = await searchParams;
  const statusFilter = STATUS_ORDER.includes(params.status ?? "") ? params.status! : "";

  const [allOrders, subscriptions, pendingCount] = await Promise.all([
    listAllOrders(),
    listAllSubscriptions(),
    db.subscriptionOrder.count({ where: { status: "AWAITING_VERIFICATION" } }),
  ]);
  const orders = statusFilter ? allOrders.filter((order) => order.status === statusFilter) : allOrders;
  const counts = new Map<string, number>();
  for (const order of allOrders) counts.set(order.status, (counts.get(order.status) ?? 0) + 1);

  return (
    <div>
      <PageHeader
        eyebrow="Platform admin"
        title="Payments & subscriptions"
        description="Verify bank transfers, review order states and manage partner subscriptions. Card payments are confirmed automatically by Stripe — only server-verified payments activate a plan."
      />

      {pendingCount > 0 ? (
        <div className="mb-6 rounded-2xl border border-[#C79A45]/40 bg-gold-pale/50 px-5 py-4 text-[13px] leading-relaxed text-[#5E4722]" role="status">
          <span className="font-semibold">{pendingCount} bank transfer{pendingCount === 1 ? "" : "s"} awaiting verification.</span> Check the
          bank account, then confirm or mark the order as failed.
        </div>
      ) : null}

      <section aria-labelledby="orders-heading">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="orders-heading" className="font-display text-2xl text-charcoal">
            Orders
          </h2>
          <div className="flex flex-wrap gap-1.5">
            <Link
              href="/admin/payments"
              className={clsx("chip", !statusFilter ? "bg-forest text-ivory" : "border-line bg-white text-muted")}
            >
              All ({allOrders.length})
            </Link>
            {STATUS_ORDER.map((status) => (
              <Link
                key={status}
                href={`/admin/payments?status=${status}`}
                className={clsx(
                  "chip",
                  statusFilter === status ? "bg-forest text-ivory" : "border-line bg-white text-muted",
                )}
              >
                {ORDER_STATUS_LABELS[status] ?? status} ({counts.get(status) ?? 0})
              </Link>
            ))}
          </div>
        </div>

        {orders.length === 0 ? (
          <div className="card mt-4 p-6 text-center text-sm text-muted">No orders in this view.</div>
        ) : (
          <div className="mt-4 space-y-4">
            {orders.map((order) => {
              const awaiting = order.status === "AWAITING_VERIFICATION";
              const pending = order.status === "PENDING_PAYMENT";
              return (
                <article key={order.id} className="card p-5 md:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-lg text-charcoal">{order.number}</h3>
                        <span className={clsx("chip", orderChip(order.status))}>{ORDER_STATUS_LABELS[order.status] ?? order.status}</span>
                        {order.kind !== "new" ? (
                          <span className="chip border-line bg-ivory text-[10px] text-muted">{order.kind === "renewal" ? "Renewal" : "Plan change"}</span>
                        ) : null}
                      </div>
                      <p className="mt-1 text-sm text-charcoal">
                        {order.operator.name} <span className="text-muted">· {order.operator.email}</span>
                      </p>
                      <p className="mt-1 text-xs text-muted">
                        {order.planName} · {categoryLabel(order.category)} · {order.billingCycle === "annual" ? "Annual" : order.billingCycle === "free" ? "Free" : "Monthly"} ·{" "}
                        {order.periodMonths} month{order.periodMonths === 1 ? "" : "s"} · created {formatDayTime(order.createdAt)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="tabular font-display text-2xl text-charcoal">{formatCents(order.totalCents, order.currency)}</p>
                      <p className="text-[11px] text-muted">
                        {order.paymentMethod ? PAYMENT_METHOD_LABELS[order.paymentMethod] ?? order.paymentMethod : "No method chosen yet"}
                      </p>
                    </div>
                  </div>

                  <dl className="mt-4 grid gap-x-6 gap-y-1.5 border-t border-line pt-4 text-xs sm:grid-cols-2 lg:grid-cols-3">
                    <div>
                      <dt className="text-muted">Payment reference</dt>
                      <dd className="break-all font-medium text-charcoal">
                        {order.paymentReference || (order.providerRef ? `Stripe session ${order.providerRef}` : "—")}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted">Billing contact</dt>
                      <dd className="text-charcoal">
                        {order.billingName ?? "—"}
                        {order.billingEmail ? ` · ${order.billingEmail}` : ""}
                        {order.billingPhone ? ` · ${order.billingPhone}` : ""}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted">Billing details</dt>
                      <dd className="text-charcoal">
                        {[order.billingCompany, order.billingAddress, order.billingCountry, order.billingTaxId ? `Tax ID ${order.billingTaxId}` : null]
                          .filter(Boolean)
                          .join(" · ") || "—"}
                      </dd>
                    </div>
                    {order.paidAt ? (
                      <div>
                        <dt className="text-muted">Paid</dt>
                        <dd className="text-charcoal">{formatDayTime(order.paidAt)}</dd>
                      </div>
                    ) : null}
                    {order.expiresAt && pending ? (
                      <div>
                        <dt className="text-muted">Checkout expires</dt>
                        <dd className="text-charcoal">{formatDayTime(order.expiresAt)}</dd>
                      </div>
                    ) : null}
                    {order.failureReason ? (
                      <div className="sm:col-span-2 lg:col-span-3">
                        <dt className="text-muted">Failure reason</dt>
                        <dd className="font-medium text-red-800">{order.failureReason}</dd>
                      </div>
                    ) : null}
                  </dl>

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    {order.invoice && order.invoice.status === "PAID" ? (
                      <a
                        href={`/api/subscription/invoices/${order.invoice.id}/pdf`}
                        target="_blank"
                        rel="noreferrer"
                        className="btn-outline btn-sm"
                      >
                        <ReceiptIcon className="h-3.5 w-3.5" />
                        Receipt {order.invoice.number}
                      </a>
                    ) : order.invoice ? (
                      <span className="text-xs text-muted">Invoice {order.invoice.number} · {order.invoice.status}</span>
                    ) : null}
                  </div>

                  {awaiting ? (
                    <div className="mt-4 space-y-4 rounded-xl border border-[#C79A45]/35 bg-gold-pale/25 p-4">
                      <ConfirmPaymentForm orderId={order.id} defaultReference={order.paymentReference} />
                      <div className="border-t border-[#C79A45]/20 pt-3">
                        <FailOrderForm orderId={order.id} />
                      </div>
                    </div>
                  ) : pending ? (
                    <div className="mt-4 rounded-xl border border-line bg-ivory/60 p-4">
                      <FailOrderForm orderId={order.id} />
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section aria-labelledby="subs-heading" className="mt-10">
        <h2 id="subs-heading" className="font-display text-2xl text-charcoal">
          Subscriptions
        </h2>
        <p className="mt-1 text-xs text-muted">
          Suspend a workspace for policy or payment issues; restoring returns it to active or expired based on its period end date.
        </p>
        {subscriptions.length === 0 ? (
          <div className="card mt-4 p-6 text-center text-sm text-muted">No subscriptions yet.</div>
        ) : (
          <div className="mt-4 space-y-3">
            {subscriptions.map((sub) => {
              const eff = effectiveStatus(sub);
              const suspended = sub.status === "SUSPENDED";
              return (
                <article key={sub.id} className="card p-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-lg text-charcoal">{sub.operator.name}</h3>
                        <span className={clsx("chip", subChip(eff.status))}>{SUBSCRIPTION_STATUS_LABELS[eff.status] ?? eff.status}</span>
                      </div>
                      <p className="mt-1 text-xs text-muted">
                        {sub.operator.email} · {sub.plan.name} · {categoryLabel(sub.category)} ·{" "}
                        {sub.billingCycle === "annual" ? "Annual" : sub.billingCycle === "free" ? "Free plan" : "Monthly"}
                        {sub.currentPeriodEnd ? ` · ${eff.status === "EXPIRED" ? "ended" : "active until"} ${formatDay(sub.currentPeriodEnd)}` : " · no expiry"}
                        {sub.cancelAtPeriodEnd ? " · cancels at period end" : ""}
                      </p>
                      {sub.suspensionReason ? (
                        <p className="mt-1.5 rounded-lg bg-red-50 px-3 py-1.5 text-xs text-red-800">
                          Suspended {sub.suspendedAt ? formatDay(sub.suspendedAt) : ""}: {sub.suspensionReason}
                        </p>
                      ) : null}
                    </div>
                    <SubscriptionActions operatorId={sub.operatorId} suspended={suspended} operatorName={sub.operator.name} />
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
