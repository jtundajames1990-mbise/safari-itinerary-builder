import type { Metadata } from "next";
import Link from "next/link";
import { PublicShell } from "@/components/public/public-shell";
import { LegalPage } from "@/components/public/legal-page";

export const metadata: Metadata = {
  title: "Privacy Policy · Things To Do and Safaris Marketplace",
  description: "How Things To Do and Safaris Marketplace collects, uses and protects partner data, including verification documents and billing records.",
};

export default function PrivacyPage() {
  return (
    <PublicShell>
      <LegalPage
        eyebrow="Legal"
        title="Privacy Policy"
        intro="This policy explains what information we collect from tourism professionals who use the marketplace, why we collect it, and how it is protected."
        sections={[
          {
            heading: "Information we collect",
            bullets: [
              "Account details: your name, email address, phone number and password (stored as a secure hash).",
              "Business profile: trading name, category, headline, bio, town, region, languages, website and uploaded logo or cover images.",
              "Verification documents: licences, registrations, identity pages and similar documents you choose to upload.",
              "Billing and order records: billing contact, country, tax identifier, order amounts, payment method, payment references and invoices.",
              "Usage data needed to operate the service, such as listings, staff accounts and enquiry records.",
            ],
          },
          {
            heading: "How we use information",
            bullets: [
              "To create and operate your workspace, show your public profile and handle booking enquiries.",
              "To verify your business where your category requires it and to review submitted documents.",
              "To process orders, issue invoices and maintain accurate billing records.",
              "To provide support and respond to messages you send us.",
              "To keep the marketplace secure, prevent misuse and meet legal obligations.",
            ],
          },
          {
            heading: "Payment processing",
            paragraphs: [
              "Card payments are handled by Stripe on its hosted checkout page. We receive confirmation and limited transaction details (such as the payment reference and amount) — we never store full card numbers.",
              "Bank transfer details are provided for you to pay your bank; our team matches incoming transfers to orders using the reference you quote.",
            ],
          },
          {
            heading: "Verification documents and access",
            paragraphs: [
              "Verification documents are stored privately and are not shown on your public profile. Uploaded files are served only to authorised users of your workspace and to platform administrators who review verification submissions.",
            ],
          },
          {
            heading: "Sharing",
            paragraphs: [
              "We do not sell personal data. We share it only with service providers that help us run the marketplace (for example hosting and payment processing), where required by law, or with your direction. Your public profile and published services are visible to travellers.",
            ],
          },
          {
            heading: "Retention and security",
            paragraphs: [
              "We keep account, profile and billing records for as long as your workspace exists and as long as needed to meet legal, tax or accounting requirements. We apply access controls and industry-standard safeguards, though no online service can guarantee absolute security.",
            ],
          },
          {
            heading: "Cookies",
            paragraphs: [
              "We use an essential, httpOnly session cookie to keep you signed in. We do not use advertising trackers.",
            ],
          },
          {
            heading: "Your choices",
            paragraphs: [
              "You can review and update your account and profile information from your workspace, and you can contact us to request access to, correction of, or deletion of your personal information. Some records, such as paid invoices, may need to be retained where the law requires it.",
            ],
          },
        ]}
      >
        <div className="card flex flex-wrap items-center justify-between gap-3 p-5">
          <p className="text-sm text-charcoal/80">Questions about your data? Our team is happy to help.</p>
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
