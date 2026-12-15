import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getContactConfig, getStripeConfig } from "@/lib/subscription/config";
import { getOrderForOperator, markOrderFailed, markOrderPaid } from "@/lib/subscription/service";
import { retrieveStripeCheckoutSession } from "@/lib/subscription/stripe";
import { formatCents } from "@/lib/subscription/pricing";
import { PublicShell } from "@/components/public/public-shell";
import { ClockIcon, ShieldIcon } from "@/components/public/icons";

export const metadata: Metadata = {
  title: "Verifying payment · Things To Do and Safaris",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function StripeReturnPage({
  params,
  searchParams,
}: {
  params: Promise<{ orderId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { orderId } = await params;
  const sp = await searchParams;
  const sessionId = typeof sp.session_id === "string" && sp.session_id.trim() ? sp.session_id.trim() : null;

  const session = await getSession();
  if (!session) redirect("/login");

  const order = await getOrderForOperator(orderId, session.operatorId);
  if (!order) notFound();
  if (order.status === "PAID") redirect(`/checkout/${orderId}/confirmation`);
  if (!sessionId) redirect(`/checkout/${orderId}`);

  const cfg = getStripeConfig();
  let outcome: "pending" | "config" = "pending";
  let pendingReason: string | null = null;

  if (!cfg) {
    outcome = "config";
  } else {
    try {
      const stripeSession = await retrieveStripeCheckoutSession(cfg, sessionId);
      const orderMatches = stripeSession.metadata?.orderId === order.id;
      const amountMatches = stripeSession.amount_total === order.totalCents;
      const currencyMatches = (stripeSession.currency ?? "").toLowerCase() === order.currency.toLowerCase();

      if (!orderMatches || !amountMatches || !currencyMatches) {
        console.error("[checkout:return] session mismatch", {
          orderId: order.id,
          sessionId,
          orderMatches,
          amountMatches,
          currencyMatches,
        });
        await markOrderFailed(
          order.id,
          "The payment confirmation did not match this order. Nothing was activated — contact support with your order reference if funds were taken.",
          "stripe",
        );
        redirect(`/checkout/${orderId}`);
      }

      if (stripeSession.payment_status === "paid" || stripeSession.payment_status === "no_payment_required") {
        const result = await markOrderPaid(order.id, {
          method: "stripe",
          reference: stripeSession.payment_intent ?? stripeSession.id,
          actor: "stripe",
          note: "Payment confirmed by Stripe Checkout (server-verified).",
        });
        if (result.ok) {
          redirect(`/checkout/${orderId}/confirmation`);
        }
        pendingReason = result.error ?? null;
      } else if (stripeSession.status === "expired") {
        await markOrderFailed(order.id, "The card payment session expired before payment was completed.", "stripe");
        redirect(`/checkout/${orderId}`);
      } else {
        pendingReason = "Stripe has not confirmed the payment yet. If you completed payment, confirmation usually arrives within a moment.";
      }
    } catch (error) {
      const digest = typeof error === "object" && error !== null && "digest" in error ? String((error as { digest: unknown }).digest) : "";
      if (digest.startsWith("NEXT_REDIRECT")) throw error;
      console.error("[checkout:return] verification failed", error);
      pendingReason = "We couldn’t reach the payment provider to verify this payment just now. Nothing has been activated yet — check again shortly.";
    }
  }

  const contact = getContactConfig();

  return (
    <PublicShell signedIn hideCta>
      <div className="mx-auto max-w-3xl px-5 py-12 sm:px-8 md:py-16">
        <div className="rounded-2xl border border-[#C79A45]/40 bg-gold-pale/40 p-6 md:p-8">
          <div className="flex items-start gap-4">
            <span className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-white text-[#8A6A2F]">
              <ClockIcon className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="eyebrow-ink">Payment verification</p>
              <h1 className="mt-2 font-display text-3xl leading-tight text-charcoal">
                {outcome === "config" ? "Card payment isn’t available right now" : "Waiting for payment confirmation"}
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-charcoal/80">
                {outcome === "config"
                  ? "Your order is saved, but card payment is not configured in this environment. Nothing has been charged. Contact our team to arrange payment."
                  : pendingReason ??
                    "We’re checking your payment with the payment provider. Your plan will appear on your dashboard as soon as payment is confirmed."}
              </p>
              <div className="mt-4 rounded-xl bg-white/70 px-4 py-3 text-xs leading-relaxed text-charcoal/80">
                <p>
                  <span className="font-semibold text-charcoal">Order:</span> {order.number} · {order.planName} ·{" "}
                  {formatCents(order.totalCents, order.currency)}
                </p>
                <p className="mt-1">
                  Your plan is never activated from this page alone — only after the payment is verified with the
                  provider.
                </p>
              </div>
              <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                <Link href={`/checkout/${orderId}/return?session_id=${encodeURIComponent(sessionId)}`} className="btn-primary">
                  Check again
                </Link>
                <Link href="/subscription" className="btn-outline">
                  Go to subscription dashboard
                </Link>
                {contact.email ? (
                  <a
                    href={`mailto:${contact.email}?subject=${encodeURIComponent(`Payment check — order ${order.number}`)}`}
                    className="btn-ghost"
                  >
                    Email our team
                  </a>
                ) : (
                  <Link href="/contact" className="btn-ghost">
                    Contact our team
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
        <p className="mt-5 flex items-center justify-center gap-2 text-center text-xs text-muted">
          <ShieldIcon className="h-3.5 w-3.5 flex-none text-forest" />
          Need to update your order?{" "}
          <Link href={`/checkout/${orderId}`} className="link-quiet">
            Return to order {order.number}
          </Link>
        </p>
      </div>
    </PublicShell>
  );
}
