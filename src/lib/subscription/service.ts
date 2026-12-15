/**
 * Server-side subscription service: orders, activation, renewals, cancellation,
 * limits and usage. Every state change that grants a plan goes through
 * `markOrderPaid` — which is only called after server-side verification
 * (platform admin confirmation or Stripe session retrieval), never directly
 * from a browser signal.
 */
import { randomBytes } from "node:crypto";
import type { Prisma, Subscription, SubscriptionInvoice, SubscriptionOrder } from "@prisma/client";
import { db } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import { notify } from "@/lib/notify";
import {
  categoryLabel,
  isBillingCycle,
  isProviderCategory,
  PAYMENT_METHOD_LABELS,
  type BillingCycle,
} from "./catalog";
import { addDays, addMonths, effectiveStatus, formatDay, isUsable, type EffectiveSubscriptionStatus } from "./dates";
import { getPlans } from "./plans";
import { getTaxConfig, ORDER_AWAITING_TTL_DAYS, ORDER_PENDING_TTL_HOURS } from "./config";
import {
  computeOrderTotals,
  planQuote,
  resolvePlan,
  type PlanQuote,
  type PlanView,
  type ResolvedPlan,
} from "./pricing";

export interface OrderEvent {
  at: string;
  type: string;
  message: string;
  actor?: string;
}

export function parseOrderEvents(raw: string | null | undefined): OrderEvent[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as OrderEvent[]) : [];
  } catch {
    return [];
  }
}

export type OrderWithInvoice = SubscriptionOrder & { invoice: SubscriptionInvoice | null };

export interface SubscriptionRecord extends Subscription {
  plan: PlanView;
}

export interface PlanContext {
  subscription: SubscriptionRecord | null;
  effective: { status: EffectiveSubscriptionStatus; daysLeft: number | null };
  /** Plan whose limits apply right now (null for legacy workspaces without a subscription). */
  plan: PlanView | null;
  resolved: ResolvedPlan | null;
  limits: {
    listingLimit: number | null;
    staffLimit: number | null;
    featuredPlacements: number;
    source: "plan" | "starter" | "legacy";
    planName: string | null;
  };
  usage: { listings: number; activeListings: number; staff: number };
}

function pendingExpiry(now: Date): Date {
  return new Date(now.getTime() + ORDER_PENDING_TTL_HOURS * 3_600_000);
}

async function uniqueOrderNumber(tx: Prisma.TransactionClient): Promise<string> {
  const year = new Date().getUTCFullYear();
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const candidate = `ORD-${year}-${randomBytes(3).toString("hex").toUpperCase()}`;
    const exists = await tx.subscriptionOrder.findUnique({ where: { number: candidate }, select: { id: true } });
    if (!exists) return candidate;
  }
  return `ORD-${year}-${Date.now().toString(36).toUpperCase()}`;
}

async function nextInvoiceNumber(tx: Prisma.TransactionClient, now: Date): Promise<string> {
  const prefix = `INV-${now.getUTCFullYear()}-`;
  const count = await tx.subscriptionInvoice.count({ where: { number: { startsWith: prefix } } });
  for (let offset = 1; offset <= 25; offset += 1) {
    const candidate = `${prefix}${String(count + offset).padStart(6, "0")}`;
    const exists = await tx.subscriptionInvoice.findUnique({ where: { number: candidate }, select: { id: true } });
    if (!exists) return candidate;
  }
  return `${prefix}${Date.now().toString(36).toUpperCase()}`;
}

function periodLabelFor(months: number, start: Date): string {
  if (months <= 0) return "Free plan — no expiry";
  const end = addMonths(start, months);
  return `${formatDay(start)} – ${formatDay(end)} (${months === 1 ? "1 month" : `${months} months`})`;
}

/* ───────────────────────────── Plan context ───────────────────────────── */

export async function getPlanContext(operatorId: string): Promise<PlanContext> {
  const [plans, rawSub, listings, activeListings, staff, profile] = await Promise.all([
    getPlans(),
    db.subscription.findUnique({ where: { operatorId } }),
    db.libraryItem.count({ where: { operatorId } }),
    db.libraryItem.count({ where: { operatorId, active: true } }),
    db.user.count({ where: { operatorId } }),
    db.partnerProfile.findUnique({ where: { operatorId }, select: { onboardingCompletedAt: true, category: true } }),
  ]);

  let sub = rawSub;
  const eff = effectiveStatus(rawSub);
  if (rawSub && eff.expired) {
    sub = await db.subscription.update({ where: { operatorId }, data: { status: "EXPIRED" } });
  }

  const planFor = (id: string) => plans.find((p) => p.id === id) ?? null;
  const subPlan = sub ? planFor(sub.planId) : null;
  const subscription: SubscriptionRecord | null =
    sub && subPlan ? Object.assign({}, sub, { plan: subPlan }) : null;

  let resolved: ResolvedPlan | null = null;
  let source: PlanContext["limits"]["source"] = "legacy";
  let planName: string | null = null;
  let plan: PlanView | null = null;

  if (subscription && isUsable(eff.status)) {
    resolved = resolvePlan(subscription.plan, subscription.category);
    plan = subscription.plan;
    source = "plan";
    planName = subscription.plan.name;
  } else if (subscription) {
    // Expired / cancelled / suspended — reduce to Starter limits for subscribed workspaces.
    const starter = plans.find((p) => p.free) ?? planFor("starter");
    if (starter) {
      resolved = resolvePlan(starter, subscription.category);
      plan = starter;
      source = "starter";
      planName = starter.name;
    }
  } else if (profile?.onboardingCompletedAt) {
    // Onboarded workspaces whose first order isn't paid yet stay on Starter allowances
    // (only pre-subscription workspaces without an onboarding profile keep legacy access).
    const starter = plans.find((p) => p.free) ?? planFor("starter");
    if (starter) {
      resolved = resolvePlan(starter, isProviderCategory(profile.category) ? profile.category : "tour_operator");
      plan = starter;
      source = "starter";
      planName = starter.name;
    }
  }

  return {
    subscription,
    effective: { status: eff.status, daysLeft: eff.daysLeft },
    plan,
    resolved,
    limits: {
      listingLimit: resolved ? resolved.listingLimit : null,
      staffLimit: resolved ? resolved.staffLimit : null,
      featuredPlacements: resolved ? resolved.featuredPlacements : 0,
      source,
      planName,
    },
    usage: { listings, activeListings, staff },
  };
}

/* ───────────────────────────── Limit gates ───────────────────────────── */

export type LimitCheck = { ok: true } | { ok: false; error: string };

function limitMessage(ctx: PlanContext, noun: "service listing" | "staff account", limit: number): string {
  const plural = `${noun}${limit === 1 ? "" : "s"}`;
  if (ctx.limits.source === "starter" && ctx.subscription) {
    return `Your subscription has ended, so your workspace is limited to ${limit} ${plural}. Renew or choose a plan under Subscription to add more.`;
  }
  return `You've reached the ${limit} ${plural} included in your ${ctx.limits.planName ?? "current"} plan. Upgrade your plan under Subscription to add more.`;
}

export async function checkListingAllowance(operatorId: string, mode: "create" | "activate"): Promise<LimitCheck> {
  const ctx = await getPlanContext(operatorId);
  const limit = ctx.limits.listingLimit;
  if (limit === null) return { ok: true };
  const used = mode === "create" ? ctx.usage.listings : ctx.usage.activeListings;
  if (used < limit) return { ok: true };
  if (mode === "activate" && ctx.usage.listings < limit) return { ok: true };
  const suffix =
    mode === "activate" ? " Hide or remove another published listing first, or upgrade for more." : "";
  return { ok: false, error: `${limitMessage(ctx, "service listing", limit)}${suffix}` };
}

export async function checkStaffAllowance(operatorId: string): Promise<LimitCheck> {
  const ctx = await getPlanContext(operatorId);
  const limit = ctx.limits.staffLimit;
  if (limit === null) return { ok: true };
  if (ctx.usage.staff < limit) return { ok: true };
  return { ok: false, error: limitMessage(ctx, "staff account", limit) };
}

/* ───────────────────────────── Pricing preview ───────────────────────────── */

export interface PricingPreview {
  resolved: ResolvedPlan;
  quote: PlanQuote | null;
  taxRatePct: number;
  taxLabel: string;
  taxCents: number;
  totalCents: number;
  discountedSubtotalCents: number;
  discountLabel: string | null;
}

export function previewPricing(plan: PlanView, category: string, cycle: BillingCycle): PricingPreview {
  const tax = getTaxConfig();
  const resolved = resolvePlan(plan, category);
  const quote = planQuote(resolved, cycle);
  const totals = quote
    ? computeOrderTotals({
        subtotalCents: quote.listSubtotalCents,
        discountCents: quote.discountCents,
        taxRatePct: tax.ratePct,
      })
    : { discountedSubtotalCents: 0, taxCents: 0, totalCents: 0 };
  return {
    resolved,
    quote,
    taxRatePct: tax.ratePct,
    taxLabel: tax.label,
    taxCents: totals.taxCents,
    totalCents: totals.totalCents,
    discountedSubtotalCents: totals.discountedSubtotalCents,
    discountLabel: quote?.discountLabel ?? null,
  };
}

/* ───────────────────────────── Order creation ───────────────────────────── */

export type CreateOrderResult = { ok: true; orderId: string; free: boolean } | { ok: false; error: string };

export interface BillingInput {
  billingName: string;
  billingEmail: string;
  billingPhone: string | null;
  billingCompany: string | null;
  billingAddress: string | null;
  billingCountry: string | null;
  billingTaxId: string | null;
}

export async function createOrder(input: {
  operatorId: string;
  planId: string;
  category: string;
  billingCycle: string;
  kind?: "new" | "renewal" | "change";
  actor?: string;
  termsAccepted?: boolean;
}): Promise<CreateOrderResult> {
  if (!isProviderCategory(input.category)) return { ok: false, error: "Choose a valid provider category." };
  if (!isBillingCycle(input.billingCycle)) return { ok: false, error: "Choose a valid billing period." };
  const plans = await getPlans();
  const plan = plans.find((p) => p.id === input.planId);
  if (!plan) return { ok: false, error: "That plan is no longer available." };
  if (plan.customPricing) return { ok: false, error: "Enterprise plans are tailored with our team — contact us for a proposal." };

  const resolved = resolvePlan(plan, input.category);
  const quote = planQuote(resolved, input.billingCycle);
  if (!quote) return { ok: false, error: "Pricing for this plan is not configured yet." };
  if (plan.free || quote.subtotalCents === 0) {
    return activateFreePlan({ operatorId: input.operatorId, category: input.category, kind: input.kind, billing: null, actor: input.actor });
  }

  const tax = getTaxConfig();
  const totals = computeOrderTotals({
    subtotalCents: quote.listSubtotalCents,
    discountCents: quote.discountCents,
    taxRatePct: tax.ratePct,
  });
  const now = new Date();
  const kind = input.kind ?? "new";

  const order = await db.$transaction(async (tx) => {
    // Only one open order per workspace: supersede any earlier unpaid order.
    const pending = await tx.subscriptionOrder.findMany({
      where: { operatorId: input.operatorId, status: "PENDING_PAYMENT" },
    });
    for (const stale of pending) {
      const events = [
        ...parseOrderEvents(stale.eventsJson),
        { at: now.toISOString(), type: "CANCELLED", message: "Superseded by a newer order.", actor: input.actor },
      ];
      await tx.subscriptionOrder.update({
        where: { id: stale.id },
        data: { status: "CANCELLED", cancelledAt: now, eventsJson: JSON.stringify(events) },
      });
      await tx.subscriptionInvoice.updateMany({
        where: { orderId: stale.id, status: "ISSUED" },
        data: { status: "VOID" },
      });
    }

    const number = await uniqueOrderNumber(tx);
    const invoiceNumber = await nextInvoiceNumber(tx, now);
    const initialEvents: OrderEvent[] = [
      {
        at: now.toISOString(),
        type: "CREATED",
        message: `Order created — ${plan.name} (${input.billingCycle} billing, ${categoryLabel(input.category)}).`,
        actor: input.actor,
      },
    ];

    const created = await tx.subscriptionOrder.create({
      data: {
        number,
        operatorId: input.operatorId,
        planId: plan.id,
        planName: plan.name,
        category: input.category,
        billingCycle: input.billingCycle,
        kind,
        status: "PENDING_PAYMENT",
        currency: plan.currency,
        subtotalCents: quote.listSubtotalCents,
        discountCents: quote.discountCents,
        discountLabel: quote.discountLabel,
        taxLabel: tax.ratePct > 0 ? tax.label : null,
        taxRatePct: tax.ratePct,
        taxCents: totals.taxCents,
        totalCents: totals.totalCents,
        periodMonths: quote.months,
        termsAcceptedAt: input.termsAccepted ? now : null,
        eventsJson: JSON.stringify(initialEvents),
        expiresAt: pendingExpiry(now),
      },
    });

    await tx.subscriptionInvoice.create({
      data: {
        number: invoiceNumber,
        operatorId: input.operatorId,
        orderId: created.id,
        status: "ISSUED",
        planName: plan.name,
        category: input.category,
        billingCycle: input.billingCycle,
        periodLabel: periodLabelFor(quote.months, now),
        currency: plan.currency,
        subtotalCents: quote.listSubtotalCents,
        discountCents: quote.discountCents,
        discountLabel: quote.discountLabel,
        taxLabel: tax.ratePct > 0 ? tax.label : null,
        taxRatePct: tax.ratePct,
        taxCents: totals.taxCents,
        totalCents: totals.totalCents,
        issuedAt: now,
      },
    });
    return created;
  });

  await logAudit({
    operatorId: input.operatorId,
    action: "subscription.order.created",
    entity: "SubscriptionOrder",
    entityId: order.id,
    detail: { number: order.number, planId: order.planId, cycle: order.billingCycle, totalCents: order.totalCents },
  });

  return { ok: true, orderId: order.id, free: false };
}

export async function activateFreePlan(input: {
  operatorId: string;
  category: string;
  kind?: "new" | "renewal" | "change";
  billing?: BillingInput | null;
  actor?: string;
}): Promise<CreateOrderResult> {
  const plans = await getPlans();
  const plan = plans.find((p) => p.free);
  if (!plan) return { ok: false, error: "The free plan is not available right now." };
  const category = isProviderCategory(input.category) ? input.category : "tour_operator";
  const now = new Date();

  const order = await db.$transaction(async (tx) => {
    // Free orders replace any open paid order.
    const pending = await tx.subscriptionOrder.findMany({
      where: { operatorId: input.operatorId, status: "PENDING_PAYMENT" },
    });
    for (const stale of pending) {
      const events = [
        ...parseOrderEvents(stale.eventsJson),
        { at: now.toISOString(), type: "CANCELLED", message: "Superseded by the free plan activation.", actor: input.actor },
      ];
      await tx.subscriptionOrder.update({
        where: { id: stale.id },
        data: { status: "CANCELLED", cancelledAt: now, eventsJson: JSON.stringify(events) },
      });
      await tx.subscriptionInvoice.updateMany({ where: { orderId: stale.id, status: "ISSUED" }, data: { status: "VOID" } });
    }

    const operator = await tx.operator.findUnique({ where: { id: input.operatorId } });
    const number = await uniqueOrderNumber(tx);
    const invoiceNumber = await nextInvoiceNumber(tx, now);
    const events: OrderEvent[] = [
      { at: now.toISOString(), type: "CREATED", message: `Free plan activation — ${plan.name} (${categoryLabel(category)}).`, actor: input.actor },
      { at: now.toISOString(), type: "PAID", message: "No payment required — free plan activated.", actor: input.actor },
    ];
    const billing: BillingInput = input.billing ?? {
      billingName: operator?.name ?? "",
      billingEmail: operator?.email ?? "",
      billingPhone: operator?.phone ?? null,
      billingCompany: operator?.name ?? null,
      billingAddress: operator?.address ?? null,
      billingCountry: "Tanzania",
      billingTaxId: null,
    };

    const created = await tx.subscriptionOrder.create({
      data: {
        number,
        operatorId: input.operatorId,
        planId: plan.id,
        planName: plan.name,
        category,
        billingCycle: "free",
        kind: input.kind ?? "new",
        status: "PAID",
        currency: plan.currency,
        subtotalCents: 0,
        discountCents: 0,
        taxRatePct: 0,
        taxCents: 0,
        totalCents: 0,
        periodMonths: 0,
        paymentMethod: "free",
        ...billing,
        termsAcceptedAt: now,
        paidAt: now,
        eventsJson: JSON.stringify(events),
        expiresAt: null,
      },
    });

    await tx.subscriptionInvoice.create({
      data: {
        number: invoiceNumber,
        operatorId: input.operatorId,
        orderId: created.id,
        status: "PAID",
        planName: plan.name,
        category,
        billingCycle: "free",
        periodLabel: periodLabelFor(0, now),
        currency: plan.currency,
        subtotalCents: 0,
        discountCents: 0,
        taxRatePct: 0,
        taxCents: 0,
        totalCents: 0,
        billingName: billing.billingName,
        billingEmail: billing.billingEmail,
        billingCompany: billing.billingCompany,
        billingAddress: billing.billingAddress,
        billingCountry: billing.billingCountry,
        billingTaxId: billing.billingTaxId,
        paymentMethod: "free",
        issuedAt: now,
        paidAt: now,
      },
    });

    await applyPaidEntitlement(tx, created, now);
    return created;
  });

  await notify({
    operatorId: input.operatorId,
    type: "subscription.paid",
    title: "Free plan activated",
    body: `${plan.name} — ${categoryLabel(category)}.`,
    entityType: "Subscription",
    entityId: input.operatorId,
    dedupeKey: `paid-${order.id}`,
  });
  await logAudit({
    operatorId: input.operatorId,
    action: "subscription.order.paid",
    entity: "SubscriptionOrder",
    entityId: order.id,
    detail: { number: order.number, method: "free", actor: input.actor },
  });
  return { ok: true, orderId: order.id, free: true };
}

/* ───────────────────────────── Activation ───────────────────────────── */

type OrderForActivation = Pick<
  SubscriptionOrder,
  "operatorId" | "planId" | "planName" | "category" | "billingCycle" | "kind" | "periodMonths" | "totalCents"
>;

async function applyPaidEntitlement(
  tx: Prisma.TransactionClient,
  order: OrderForActivation,
  now: Date,
): Promise<Subscription> {
  const existing = await tx.subscription.findUnique({ where: { operatorId: order.operatorId } });
  const months = order.billingCycle === "free" ? 0 : order.periodMonths;

  if (!existing || existing.status !== "ACTIVE") {
    const data = {
      planId: order.planId,
      category: order.category,
      billingCycle: order.billingCycle,
      status: "ACTIVE",
      currentPeriodStart: now,
      currentPeriodEnd: months > 0 ? addMonths(now, months) : null,
      cancelAtPeriodEnd: false,
      cancelledAt: null,
      suspendedAt: null,
      suspensionReason: null,
    };
    return existing
      ? tx.subscription.update({ where: { operatorId: order.operatorId }, data })
      : tx.subscription.create({ data: { operatorId: order.operatorId, ...data } });
  }

  const samePlan =
    existing.planId === order.planId &&
    existing.category === order.category &&
    existing.billingCycle === order.billingCycle;
  const extend = order.kind === "renewal" || samePlan;
  const currentEnd = existing.currentPeriodEnd;
  const stillActive = Boolean(currentEnd && currentEnd.getTime() > now.getTime());

  if (extend) {
    const base = stillActive && currentEnd ? currentEnd : now;
    const newEnd = months > 0 ? addMonths(base, months) : null;
    return tx.subscription.update({
      where: { operatorId: order.operatorId },
      data: {
        status: "ACTIVE",
        currentPeriodStart: stillActive ? existing.currentPeriodStart : now,
        currentPeriodEnd: newEnd,
        cancelAtPeriodEnd: false,
        cancelledAt: null,
        suspendedAt: null,
        suspensionReason: null,
      },
    });
  }

  // Different plan, category or billing cycle → a fresh period starts now.
  return tx.subscription.update({
    where: { operatorId: order.operatorId },
    data: {
      planId: order.planId,
      category: order.category,
      billingCycle: order.billingCycle,
      status: "ACTIVE",
      currentPeriodStart: now,
      currentPeriodEnd: months > 0 ? addMonths(now, months) : null,
      cancelAtPeriodEnd: false,
      cancelledAt: null,
      suspendedAt: null,
      suspensionReason: null,
    },
  });
}

/**
 * Mark an order as paid and activate / extend / switch the subscription.
 * Only call after server-side verification (admin confirmation or Stripe API).
 */
export async function markOrderPaid(
  orderId: string,
  opts: { method?: string; reference?: string | null; actor?: string; note?: string },
): Promise<{ ok: true; alreadyPaid: boolean } | { ok: false; error: string }> {
  const now = new Date();
  const result = await db.$transaction(async (tx) => {
    const order = await tx.subscriptionOrder.findUnique({ where: { id: orderId }, include: { invoice: true } });
    if (!order) return { ok: false as const, error: "Order not found." };
    if (order.status === "PAID") return { ok: true as const, alreadyPaid: true, order };

    const events: OrderEvent[] = [
      ...parseOrderEvents(order.eventsJson),
      {
        at: now.toISOString(),
        type: "PAID",
        message:
          opts.note ??
          `Payment confirmed${opts.method ? ` (${PAYMENT_METHOD_LABELS[opts.method] ?? opts.method})` : ""}.`,
        actor: opts.actor,
      },
    ];
    const method = opts.method ?? order.paymentMethod ?? "admin";
    const reference = opts.reference ?? order.paymentReference;
    const updated = await tx.subscriptionOrder.update({
      where: { id: orderId },
      data: {
        status: "PAID",
        paidAt: now,
        failedAt: null,
        failureReason: null,
        paymentMethod: method,
        paymentReference: reference,
        eventsJson: JSON.stringify(events),
      },
    });

    const invoiceBilling = {
      billingName: updated.billingName,
      billingEmail: updated.billingEmail,
      billingCompany: updated.billingCompany,
      billingAddress: updated.billingAddress,
      billingCountry: updated.billingCountry,
      billingTaxId: updated.billingTaxId,
      paymentMethod: method,
      paymentRef: reference,
      paidAt: now,
      status: "PAID",
    };
    if (order.invoice) {
      await tx.subscriptionInvoice.update({ where: { id: order.invoice.id }, data: invoiceBilling });
    } else {
      const operator = await tx.operator.findUnique({ where: { id: updated.operatorId } });
      await tx.subscriptionInvoice.create({
        data: {
          number: await nextInvoiceNumber(tx, now),
          operatorId: updated.operatorId,
          orderId: updated.id,
          planName: updated.planName,
          category: updated.category,
          billingCycle: updated.billingCycle,
          periodLabel: periodLabelFor(updated.periodMonths, updated.paidAt ?? now),
          currency: updated.currency,
          subtotalCents: updated.subtotalCents,
          discountCents: updated.discountCents,
          discountLabel: updated.discountLabel,
          taxLabel: updated.taxLabel,
          taxRatePct: updated.taxRatePct,
          taxCents: updated.taxCents,
          totalCents: updated.totalCents,
          ...invoiceBilling,
          billingName: updated.billingName ?? operator?.name ?? null,
          billingEmail: updated.billingEmail ?? operator?.email ?? null,
        },
      });
    }

    await applyPaidEntitlement(tx, updated, now);
    return { ok: true as const, alreadyPaid: false, order: updated };
  });

  if (result.ok && !result.alreadyPaid && result.order) {
    const order = result.order;
    await notify({
      operatorId: order.operatorId,
      type: "subscription.paid",
      title: order.kind === "renewal" ? "Subscription renewed" : order.billingCycle === "free" ? "Free plan activated" : "Subscription activated",
      body: `${order.planName} · ${order.billingCycle === "free" ? "Free plan" : order.billingCycle === "annual" ? "Annual billing" : "Monthly billing"} — payment confirmed.`,
      entityType: "Subscription",
      entityId: order.operatorId,
      dedupeKey: `paid-${order.id}`,
    });
    await logAudit({
      operatorId: order.operatorId,
      action: "subscription.order.paid",
      entity: "SubscriptionOrder",
      entityId: order.id,
      detail: { number: order.number, method: opts.method ?? order.paymentMethod, actor: opts.actor },
    });
  }

  return result.ok ? { ok: true, alreadyPaid: result.alreadyPaid } : { ok: false, error: result.error };
}

/* ───────────────────────────── Order lifecycle ───────────────────────────── */

export async function reconcileOrderExpiry<T extends OrderWithInvoice>(order: T, now = new Date()): Promise<T> {
  if (order.status !== "PENDING_PAYMENT" || !order.expiresAt || order.expiresAt.getTime() > now.getTime()) return order;
  const events: OrderEvent[] = [
    ...parseOrderEvents(order.eventsJson),
    { at: now.toISOString(), type: "EXPIRED", message: "Checkout expired before payment was completed." },
  ];
  const updated = await db.subscriptionOrder.update({
    where: { id: order.id },
    data: { status: "EXPIRED", eventsJson: JSON.stringify(events) },
    include: { invoice: true },
  });
  if (order.invoice?.status === "ISSUED") {
    await db.subscriptionInvoice.update({ where: { id: order.invoice.id }, data: { status: "VOID" } });
  }
  return updated as T;
}

export async function getOrderForOperator(orderId: string, operatorId: string): Promise<OrderWithInvoice | null> {
  const order = await db.subscriptionOrder.findFirst({
    where: { id: orderId, operatorId },
    include: { invoice: true },
  });
  if (!order) return null;
  return reconcileOrderExpiry(order);
}

export async function listOrdersForOperator(operatorId: string): Promise<OrderWithInvoice[]> {
  return db.subscriptionOrder.findMany({
    where: { operatorId },
    orderBy: { createdAt: "desc" },
    include: { invoice: true },
  });
}

export async function saveOrderBilling(orderId: string, billing: BillingInput): Promise<void> {
  const now = new Date();
  await db.$transaction([
    db.subscriptionOrder.update({
      where: { id: orderId },
      data: { ...billing, termsAcceptedAt: now },
    }),
    db.subscriptionInvoice.updateMany({
      where: { orderId, status: { in: ["ISSUED", "PAID"] } },
      data: {
        billingName: billing.billingName,
        billingEmail: billing.billingEmail,
        billingCompany: billing.billingCompany,
        billingAddress: billing.billingAddress,
        billingCountry: billing.billingCountry,
        billingTaxId: billing.billingTaxId,
      },
    }),
  ]);
}

export async function markOrderAwaitingVerification(orderId: string, actor?: string): Promise<void> {
  const now = new Date();
  const order = await db.subscriptionOrder.findUniqueOrThrow({ where: { id: orderId } });
  const events = [...parseOrderEvents(order.eventsJson), {
    at: now.toISOString(),
    type: "AWAITING_VERIFICATION",
    message: "Bank transfer selected — awaiting payment and verification by our team.",
    actor,
  }];
  await db.subscriptionOrder.update({
    where: { id: orderId },
    data: {
      status: "AWAITING_VERIFICATION",
      paymentMethod: "bank_transfer",
      providerRef: null,
      failureReason: null,
      failedAt: null,
      expiresAt: addDays(now, ORDER_AWAITING_TTL_DAYS),
      eventsJson: JSON.stringify(events),
    },
  });
}

export async function attachStripeSession(orderId: string, sessionId: string, actor?: string): Promise<void> {
  const now = new Date();
  const order = await db.subscriptionOrder.findUniqueOrThrow({ where: { id: orderId } });
  const events = [...parseOrderEvents(order.eventsJson), {
    at: now.toISOString(),
    type: "CHECKOUT_STARTED",
    message: "Secure card checkout started.",
    actor,
  }];
  await db.subscriptionOrder.update({
    where: { id: orderId },
    data: {
      status: "PENDING_PAYMENT",
      paymentMethod: "stripe",
      providerRef: sessionId,
      failureReason: null,
      failedAt: null,
      eventsJson: JSON.stringify(events),
      expiresAt: pendingExpiry(now),
    },
  });
}

export async function markOrderFailed(orderId: string, reason: string, actor?: string): Promise<void> {
  const now = new Date();
  const order = await db.subscriptionOrder.findUnique({ where: { id: orderId } });
  if (!order || order.status === "PAID") return;
  const events = [
    ...parseOrderEvents(order.eventsJson),
    { at: now.toISOString(), type: "FAILED", message: reason, actor },
  ];
  await db.subscriptionOrder.update({
    where: { id: orderId },
    data: { status: "FAILED", failedAt: now, failureReason: reason, eventsJson: JSON.stringify(events) },
  });
}

export async function reopenOrder(orderId: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const now = new Date();
  const order = await db.subscriptionOrder.findUnique({ where: { id: orderId }, include: { invoice: true } });
  if (!order) return { ok: false, error: "Order not found." };
  if (order.status === "PAID") return { ok: false, error: "This order is already paid." };
  if (order.status === "AWAITING_VERIFICATION") {
    return { ok: false, error: "This order is awaiting payment verification and can’t be restarted." };
  }
  if (order.status === "PENDING_PAYMENT") return { ok: true };
  const events = [
    ...parseOrderEvents(order.eventsJson),
    { at: now.toISOString(), type: "REOPENED", message: "Checkout reopened." },
  ];
  await db.subscriptionOrder.update({
    where: { id: orderId },
    data: {
      status: "PENDING_PAYMENT",
      cancelledAt: null,
      failedAt: null,
      failureReason: null,
      providerRef: null,
      expiresAt: pendingExpiry(now),
      eventsJson: JSON.stringify(events),
    },
  });
  if (order.invoice && order.invoice.status === "VOID") {
    await db.subscriptionInvoice.update({ where: { id: order.invoice.id }, data: { status: "ISSUED" } });
  }
  return { ok: true };
}

export async function cancelOrder(orderId: string, actor?: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const now = new Date();
  const order = await db.subscriptionOrder.findUnique({ where: { id: orderId }, include: { invoice: true } });
  if (!order) return { ok: false, error: "Order not found." };
  if (order.status === "PAID") return { ok: false, error: "Paid orders can’t be cancelled." };
  if (order.status === "CANCELLED") return { ok: true };
  const events = [
    ...parseOrderEvents(order.eventsJson),
    { at: now.toISOString(), type: "CANCELLED", message: "Order cancelled by the partner.", actor },
  ];
  await db.subscriptionOrder.update({
    where: { id: orderId },
    data: { status: "CANCELLED", cancelledAt: now, eventsJson: JSON.stringify(events) },
  });
  if (order.invoice && order.invoice.status === "ISSUED") {
    await db.subscriptionInvoice.update({ where: { id: order.invoice.id }, data: { status: "VOID" } });
  }
  return { ok: true };
}

export async function submitBankReference(
  orderId: string,
  reference: string,
  actor?: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const now = new Date();
  const order = await db.subscriptionOrder.findUnique({ where: { id: orderId } });
  if (!order) return { ok: false, error: "Order not found." };
  if (order.status !== "AWAITING_VERIFICATION") {
    return { ok: false, error: "This order is not awaiting a bank transfer." };
  }
  const events = [
    ...parseOrderEvents(order.eventsJson),
    {
      at: now.toISOString(),
      type: "REFERENCE_SUBMITTED",
      message: `Partner submitted transfer reference: ${reference}`,
      actor,
    },
  ];
  await db.subscriptionOrder.update({
    where: { id: orderId },
    data: { paymentReference: reference.slice(0, 140), eventsJson: JSON.stringify(events) },
  });
  return { ok: true };
}

/* ───────────────────────────── Subscription management ───────────────────────────── */

export async function cancelSubscriptionAtPeriodEnd(
  operatorId: string,
  actor?: string,
): Promise<{ ok: true; immediate: boolean } | { ok: false; error: string }> {
  const sub = await db.subscription.findUnique({ where: { operatorId } });
  if (!sub) return { ok: false, error: "You don’t have an active subscription to cancel." };
  const eff = effectiveStatus(sub);
  if (!isUsable(eff.status)) return { ok: false, error: "You don’t have an active subscription to cancel." };
  if (sub.cancelAtPeriodEnd) return { ok: true, immediate: sub.currentPeriodEnd === null };

  const now = new Date();
  if (sub.currentPeriodEnd === null) {
    await db.subscription.update({
      where: { operatorId },
      data: { status: "CANCELLED", cancelAtPeriodEnd: true, cancelledAt: now },
    });
    await logAudit({
      operatorId,
      action: "subscription.cancelled",
      entity: "Subscription",
      entityId: sub.id,
      detail: { immediate: true, actor },
    });
    return { ok: true, immediate: true };
  }
  await db.subscription.update({
    where: { operatorId },
    data: { cancelAtPeriodEnd: true, cancelledAt: now },
  });
  await logAudit({
    operatorId,
    action: "subscription.cancelled",
    entity: "Subscription",
    entityId: sub.id,
    detail: { immediate: false, periodEnd: sub.currentPeriodEnd.toISOString(), actor },
  });
  return { ok: true, immediate: false };
}

export async function resumeSubscription(operatorId: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const sub = await db.subscription.findUnique({ where: { operatorId } });
  if (!sub || sub.status !== "ACTIVE" || !sub.cancelAtPeriodEnd) {
    return { ok: false, error: "Your subscription isn’t set to cancel." };
  }
  const eff = effectiveStatus(sub);
  if (eff.expired) return { ok: false, error: "Your plan has already ended — choose a plan to reactivate." };
  await db.subscription.update({
    where: { operatorId },
    data: { cancelAtPeriodEnd: false, cancelledAt: null },
  });
  return { ok: true };
}

export async function suspendSubscription(
  operatorId: string,
  reason: string,
  actor?: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const sub = await db.subscription.findUnique({ where: { operatorId } });
  if (!sub) return { ok: false, error: "This workspace has no subscription." };
  await db.subscription.update({
    where: { operatorId },
    data: { status: "SUSPENDED", suspendedAt: new Date(), suspensionReason: reason.slice(0, 300) },
  });
  await notify({
    operatorId,
    type: "subscription.suspended",
    title: "Subscription suspended",
    body: reason.slice(0, 300),
    entityType: "Subscription",
    entityId: operatorId,
    dedupeKey: `suspended-${Date.now()}`,
  });
  await logAudit({
    operatorId,
    action: "subscription.suspended",
    entity: "Subscription",
    entityId: sub.id,
    detail: { reason, actor },
  });
  return { ok: true };
}

export async function restoreSubscription(
  operatorId: string,
  actor?: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const sub = await db.subscription.findUnique({ where: { operatorId } });
  if (!sub) return { ok: false, error: "This workspace has no subscription." };
  const expired = Boolean(sub.currentPeriodEnd && sub.currentPeriodEnd.getTime() <= Date.now());
  await db.subscription.update({
    where: { operatorId },
    data: {
      status: expired ? "EXPIRED" : "ACTIVE",
      suspendedAt: null,
      suspensionReason: null,
    },
  });
  await logAudit({
    operatorId,
    action: "subscription.restored",
    entity: "Subscription",
    entityId: sub.id,
    detail: { expired, actor },
  });
  return { ok: true };
}

/* ───────────────────────────── Admin queries ───────────────────────────── */

export async function listAllOrders(status?: string) {
  return db.subscriptionOrder.findMany({
    where: status ? { status } : undefined,
    orderBy: { createdAt: "desc" },
    take: 120,
    include: {
      invoice: true,
      operator: { select: { id: true, name: true, email: true } },
      plan: { select: { name: true } },
    },
  });
}

export async function listAllSubscriptions() {
  return db.subscription.findMany({
    orderBy: { updatedAt: "desc" },
    take: 120,
    include: {
      operator: { select: { id: true, name: true, email: true } },
      plan: { select: { id: true, name: true, sortOrder: true } },
    },
  });
}
