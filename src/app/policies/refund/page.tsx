import type { Metadata } from "next";
import Link from "next/link";
import { PublicShell } from "@/components/public/public-shell";
import { LegalPage } from "@/components/public/legal-page";

export const metadata: Metadata = {
  title: "Refund Policy · Things To Do and Safaris Marketplace",
  description: "When and how refunds are issued for partner subscription payments on Things To Do and Safaris Marketplace.",
};

export default function RefundPage() {
  return (
    <PublicShell>
      <LegalPage
        eyebrow="Legal"
        title="Refund Policy"
        intro="Subscriptions on Things To Do and Safaris Marketplace are prepaid for the billing period you choose and do not renew automatically. This policy explains when refunds apply."
        sections={[
          {
            heading: "Free plan",
            paragraphs: ["The Starter plan is free, so no payment or refund arises."],
          },
          {
            heading: "Paid plans",
            bullets: [
              "Because plans are prepaid and do not renew automatically, there is no recurring charge to cancel. Cancelling simply stops the plan at the end of the period you have already paid for.",
              "Request a refund within 14 days of payment if you have not used plan-specific benefits beyond the free plan’s allowances, and we will review your request in good faith.",
              "When you change plans, a new billing period starts when the new order is confirmed. Unused time on the previous plan is not refunded or credited, unless required by applicable law. If you are considering a downgrade, you may prefer to let the current period run to its end.",
            ],
          },
          {
            heading: "Duplicate or incorrect charges",
            paragraphs: [
              "If you believe you were charged twice, charged the wrong amount, or did not authorise a payment, contact us with your order number and we will investigate promptly. Confirmed errors are refunded in full.",
            ],
          },
          {
            heading: "Payment failed or interrupted",
            paragraphs: [
              "If a payment fails or checkout is interrupted, no plan is activated and no refund is needed — you can reopen the order and try again. A plan is only activated after payment has been verified.",
            ],
          },
          {
            heading: "Suspension by us",
            paragraphs: [
              "If we suspend a paid workspace for reasons other than a breach of our Terms of Service, or if we discontinue a plan you have paid for, we will refund the unused portion of your prepaid period pro rata.",
            ],
          },
          {
            heading: "How refunds are paid",
            paragraphs: [
              "Approved refunds are returned through the original payment method where possible — card refunds through Stripe, or bank transfer for transfers received. Processing time depends on your bank or card issuer.",
            ],
          },
          {
            heading: "How to request a refund",
            paragraphs: [
              "Contact our team with your order number (it starts with ORD-) and the reason for your request. We reply to refund requests by email.",
            ],
          },
        ]}
      >
        <div className="card flex flex-wrap items-center justify-between gap-3 p-5">
          <p className="text-sm text-charcoal/80">Need help with an order or invoice?</p>
          <div className="flex flex-wrap gap-2">
            <Link href="/policies/terms" className="btn-outline btn-sm">
              Terms of service
            </Link>
            <Link href="/contact" className="btn-primary btn-sm">
              Contact our team
            </Link>
          </div>
        </div>
      </LegalPage>
    </PublicShell>
  );
}
