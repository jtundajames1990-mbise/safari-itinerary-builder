import type { Metadata } from "next";
import Link from "next/link";
import { PublicShell } from "@/components/public/public-shell";
import { LegalPage } from "@/components/public/legal-page";

export const metadata: Metadata = {
  title: "Terms of Service · Things To Do and Safaris Marketplace",
  description: "The terms that apply when you create a partner account and subscribe to a plan on Things To Do and Safaris Marketplace.",
};

export default function TermsPage() {
  return (
    <PublicShell>
      <LegalPage
        eyebrow="Legal"
        title="Terms of Service"
        intro="These terms govern your use of Things To Do and Safaris Marketplace as a tourism professional, including partner accounts, profiles, listings and paid subscriptions."
        sections={[
          {
            heading: "About the marketplace",
            paragraphs: [
              "Things To Do and Safaris Marketplace provides a workspace for tourism professionals — including tour operators, guides, photographers, vehicle providers, accommodation providers and experience organisers — to present their business, publish eligible services, manage booking enquiries and prepare itineraries, quotations and proposals.",
            ],
          },
          {
            heading: "Accounts and eligibility",
            paragraphs: [
              "You must provide accurate and complete information when creating your account and keep it up to date. You are responsible for activity under your account and for keeping your sign-in credentials secure.",
              "Where your category requires verification, we may ask you to submit supporting documents before or after your profile becomes visible. Verification confirms the documents you provided; it does not replace any licence, permit or legal obligation you have under applicable law.",
            ],
          },
          {
            heading: "Subscriptions and billing",
            bullets: [
              "Plans, prices, listing limits, staff limits and featured-placement allowances are those shown on the pricing page and at checkout at the time you place an order.",
              "Paid plans are prepaid for the billing period you choose — one month or twelve months. Subscriptions do not renew automatically.",
              "The order summary shows the amount, any discount and any configured taxes before you pay. Taxes are calculated at checkout where configured.",
              "A paid plan is activated only after the payment has been verified by our systems or team. If payment is made by bank transfer, activation happens after our team confirms receipt of the funds.",
              "The free Starter plan requires no payment and does not expire.",
            ],
          },
          {
            heading: "Plan changes, cancellation and expiry",
            bullets: [
              "Changing to another paid plan is made through a new order. Once its payment is confirmed, the new plan and a fresh billing period begin.",
              "Moving to the free Starter plan takes effect immediately.",
              "You can cancel a paid plan so that it ends at the close of the period you have already paid for. It stays usable until that date.",
              "When a plan ends, your workspace moves to the Starter allowance — up to 3 service listings, 1 staff account and no featured placements. Your data (itineraries, clients, bookings, documents and stored listings) is retained, and publishing new services beyond that allowance is paused until you renew or choose another plan.",
            ],
          },
          {
            heading: "Listings, content and acceptable use",
            paragraphs: [
              "You are responsible for the services you publish and the enquiries you answer. Listings must describe services you are authorised to provide, with accurate details and prices.",
            ],
            bullets: [
              "Do not publish unlawful, misleading, fraudulent or infringing content, or another operator’s services without authority.",
              "Do not attempt to bypass plan limits, interfere with the platform, or access other partners’ data.",
              "We may suspend or remove content, or suspend a workspace, where these terms are breached or where required to protect the marketplace and travellers.",
            ],
          },
          {
            heading: "Payments and refunds",
            paragraphs: [
              "Card payments are processed by our payment provider; we do not store full card details. Bank transfers are received into the account shown at checkout.",
              "Refunds are governed by our Refund Policy, which forms part of these terms.",
            ],
          },
          {
            heading: "No guarantee of bookings or revenue",
            paragraphs: [
              "A subscription provides tools and visibility. It does not guarantee bookings, enquiries, ranking, revenue or any particular business outcome, and no statement on this website should be read as a promise of results.",
            ],
          },
          {
            heading: "Availability and liability",
            paragraphs: [
              "We work to keep the marketplace available and reliable but it is provided on an “as is” and “as available” basis to the extent permitted by law. We are not liable for indirect or consequential loss, or for loss of profit or business opportunity, arising from use of the marketplace.",
            ],
          },
          {
            heading: "Changes and governing law",
            paragraphs: [
              "We may update these terms from time to time; material changes will be reflected by the “last updated” date above. These terms are governed by the laws of the United Republic of Tanzania.",
            ],
          },
        ]}
      >
        <div className="card flex flex-wrap items-center justify-between gap-3 p-5">
          <p className="text-sm text-charcoal/80">Related: our Refund Policy, Privacy Policy and Verification Policy.</p>
          <div className="flex flex-wrap gap-2">
            <Link href="/policies/refund" className="btn-outline btn-sm">
              Refund policy
            </Link>
            <Link href="/policies/privacy" className="btn-outline btn-sm">
              Privacy policy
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
