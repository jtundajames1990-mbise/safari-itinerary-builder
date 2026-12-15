import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getStripeConfig } from "@/lib/subscription/config";
import { markOrderFailed, markOrderPaid } from "@/lib/subscription/service";
import { parseStripeEvent, verifyStripeSignature } from "@/lib/subscription/stripe";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function json(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, { status });
}

function stringField(obj: Record<string, unknown>, key: string): string | null {
  const value = obj[key];
  if (typeof value === "string") return value;
  if (value && typeof value === "object" && "id" in value && typeof (value as { id: unknown }).id === "string") {
    return (value as { id: string }).id;
  }
  return null;
}

export async function POST(request: Request) {
  const cfg = getStripeConfig();
  if (!cfg || !cfg.webhookSecret) {
    return json({ ok: false, error: "Stripe webhook is not configured." }, 503);
  }

  const payload = await request.text();
  const signature = request.headers.get("stripe-signature");
  if (!verifyStripeSignature(payload, signature, cfg.webhookSecret)) {
    return json({ ok: false, error: "Invalid signature." }, 400);
  }

  const event = parseStripeEvent(payload);
  if (!event || !event.type) return json({ ok: false, error: "Invalid event payload." }, 400);

  const object = event.data?.object ?? {};
  const orderId = typeof object.metadata === "object" && object.metadata !== null
    ? (object.metadata as Record<string, unknown>).orderId
    : null;

  try {
    if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
      const paymentStatus = stringField(object, "payment_status");
      if (paymentStatus !== "paid" && paymentStatus !== "no_payment_required") {
        return json({ ok: true, received: true, ignored: "unpaid" });
      }
      if (typeof orderId !== "string" || !orderId) {
        return json({ ok: true, received: true, ignored: "missing-order" });
      }
      const order = await db.subscriptionOrder.findUnique({ where: { id: orderId } });
      if (!order) return json({ ok: true, received: true, ignored: "unknown-order" });
      if (order.status === "PAID") return json({ ok: true, received: true, idempotent: true });

      const amountTotal = typeof object.amount_total === "number" ? object.amount_total : null;
      const currency = (stringField(object, "currency") ?? "").toLowerCase();
      if (amountTotal !== order.totalCents || currency !== order.currency.toLowerCase()) {
        console.error("[stripe-webhook] amount/currency mismatch", {
          orderId: order.id,
          expected: { amount: order.totalCents, currency: order.currency },
          received: { amount: amountTotal, currency },
        });
        return json({ ok: true, received: true, ignored: "mismatch" });
      }

      const result = await markOrderPaid(order.id, {
        method: "stripe",
        reference: stringField(object, "payment_intent") ?? stringField(object, "id"),
        actor: "stripe-webhook",
        note: "Payment confirmed via Stripe webhook.",
      });
      if (!result.ok) {
        console.error("[stripe-webhook] activation failed", result.error);
        return json({ ok: false, error: result.error }, 500);
      }
      return json({ ok: true, received: true });
    }

    if (event.type === "checkout.session.async_payment_failed") {
      if (typeof orderId === "string" && orderId) {
        await markOrderFailed(orderId, "The card payment was declined or failed at the payment provider.", "stripe-webhook");
      }
      return json({ ok: true, received: true });
    }

    if (event.type === "checkout.session.expired") {
      if (typeof orderId === "string" && orderId) {
        const order = await db.subscriptionOrder.findUnique({ where: { id: orderId } });
        const sessionId = stringField(object, "id");
        if (order && order.status === "PENDING_PAYMENT" && (!order.providerRef || order.providerRef === sessionId)) {
          await markOrderFailed(order.id, "The card payment session expired before payment was completed.", "stripe-webhook");
        }
      }
      return json({ ok: true, received: true });
    }

    return json({ ok: true, received: true, ignored: "unhandled-event" });
  } catch (error) {
    console.error("[stripe-webhook] failed", error);
    return json({ ok: false, error: "Webhook processing failed." }, 500);
  }
}
