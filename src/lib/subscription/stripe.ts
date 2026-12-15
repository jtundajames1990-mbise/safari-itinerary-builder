/**
 * Minimal Stripe Checkout integration over the REST API (no SDK dependency).
 * Only used when STRIPE_SECRET_KEY is configured. Payments are always verified
 * server-to-server by retrieving the Checkout Session — never by trusting the
 * browser redirect.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import type { StripeConfig } from "./config";

const STRIPE_API = "https://api.stripe.com/v1";

export class StripeIntegrationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StripeIntegrationError";
  }
}

export interface StripeSession {
  id: string;
  status: "open" | "complete" | "expired" | string;
  payment_status: "paid" | "unpaid" | "no_payment_required" | string;
  amount_total: number | null;
  currency: string | null;
  payment_intent: string | null;
  metadata: Record<string, string>;
}

function paymentIntentId(value: unknown): string | null {
  if (typeof value === "string") return value;
  if (value && typeof value === "object" && "id" in value && typeof (value as { id: unknown }).id === "string") {
    return (value as { id: string }).id;
  }
  return null;
}

async function stripeRequest(
  cfg: StripeConfig,
  method: "GET" | "POST",
  path: string,
  body?: URLSearchParams,
): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(`${STRIPE_API}${path}`, {
      method,
      headers: {
        authorization: `Bearer ${cfg.secretKey}`,
        ...(body ? { "content-type": "application/x-www-form-urlencoded" } : {}),
      },
      body: body ? body.toString() : undefined,
      signal: AbortSignal.timeout(15_000),
      cache: "no-store",
    });
  } catch (error) {
    console.error("[stripe] network error", error);
    throw new StripeIntegrationError("The payment provider could not be reached. Please try again.");
  }
  const payload = (await response.json().catch(() => null)) as
    | { error?: { message?: string }; [key: string]: unknown }
    | null;
  if (!response.ok) {
    const message = payload?.error?.message ?? `Payment provider error (${response.status}).`;
    console.error("[stripe] api error", response.status, message);
    throw new StripeIntegrationError(message);
  }
  return payload;
}

export async function createStripeCheckoutSession(
  cfg: StripeConfig,
  params: {
    orderId: string;
    orderNumber: string;
    planName: string;
    cycleLabel: string;
    amountCents: number;
    currency: string;
    customerEmail: string;
    successUrl: string;
    cancelUrl: string;
  },
): Promise<{ id: string; url: string }> {
  const body = new URLSearchParams();
  body.set("mode", "payment");
  body.set("success_url", `${params.successUrl}?session_id={CHECKOUT_SESSION_ID}`);
  body.set("cancel_url", params.cancelUrl);
  body.set("customer_email", params.customerEmail);
  body.set("client_reference_id", params.orderNumber);
  body.set("line_items[0][quantity]", "1");
  body.set("line_items[0][price_data][currency]", params.currency.toLowerCase());
  body.set("line_items[0][price_data][unit_amount]", String(params.amountCents));
  body.set("line_items[0][price_data][product_data][name]", `Things To Do and Safaris — ${params.planName}`);
  body.set("line_items[0][price_data][product_data][description]", `${params.cycleLabel} subscription · Order ${params.orderNumber}`);
  body.set("metadata[orderId]", params.orderId);
  body.set("metadata[orderNumber]", params.orderNumber);
  body.set("payment_intent_data[metadata][orderId]", params.orderId);

  const payload = (await stripeRequest(cfg, "POST", "/checkout/sessions", body)) as {
    id?: string;
    url?: string;
  };
  if (!payload?.id || !payload?.url) {
    throw new StripeIntegrationError("The payment provider returned an unexpected response.");
  }
  return { id: payload.id, url: payload.url };
}

export async function retrieveStripeCheckoutSession(cfg: StripeConfig, sessionId: string): Promise<StripeSession> {
  const payload = (await stripeRequest(cfg, "GET", `/checkout/sessions/${encodeURIComponent(sessionId)}`)) as Record<
    string,
    unknown
  >;
  return {
    id: String(payload.id ?? ""),
    status: String(payload.status ?? ""),
    payment_status: String(payload.payment_status ?? ""),
    amount_total: typeof payload.amount_total === "number" ? payload.amount_total : null,
    currency: typeof payload.currency === "string" ? payload.currency : null,
    payment_intent: paymentIntentId(payload.payment_intent),
    metadata: (payload.metadata as Record<string, string>) ?? {},
  };
}

/** Verify a `Stripe-Signature` header (`t=…,v1=…`) against the raw request body. */
export function verifyStripeSignature(
  payload: string,
  header: string | null,
  secret: string,
  toleranceSec = 300,
  nowSec = Math.floor(Date.now() / 1000),
): boolean {
  if (!header || !secret) return false;
  const parts = header.split(",").map((part) => part.trim());
  const timestamp = parts.find((part) => part.startsWith("t="))?.slice(2);
  const signatures = parts.filter((part) => part.startsWith("v1=")).map((part) => part.slice(3));
  if (!timestamp || signatures.length === 0) return false;
  const ts = Number(timestamp);
  if (!Number.isFinite(ts) || Math.abs(nowSec - ts) > toleranceSec) return false;
  const expected = createHmac("sha256", secret).update(`${timestamp}.${payload}`, "utf8").digest("hex");
  const expectedBuf = Buffer.from(expected, "utf8");
  return signatures.some((sig) => {
    const candidate = Buffer.from(sig, "utf8");
    return candidate.length === expectedBuf.length && timingSafeEqual(candidate, expectedBuf);
  });
}

export interface StripeWebhookEvent {
  id?: string;
  type?: string;
  data?: { object?: Record<string, unknown> };
}

export function parseStripeEvent(payload: string): StripeWebhookEvent | null {
  try {
    return JSON.parse(payload) as StripeWebhookEvent;
  } catch {
    return null;
  }
}
