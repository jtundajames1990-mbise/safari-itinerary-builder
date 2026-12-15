import type { Metadata } from "next";
import Link from "next/link";
import { PublicShell } from "@/components/public/public-shell";
import { LegalPage } from "@/components/public/legal-page";
import { PROVIDER_CATEGORIES, VERIFICATION_DOCUMENTS, type ProviderCategoryId } from "@/lib/subscription/catalog";

export const metadata: Metadata = {
  title: "Verification Policy · Things To Do and Safaris Marketplace",
  description: "Which documents tourism professionals submit for verification, how reviews work, and how your documents are protected.",
};

export default function VerificationPolicyPage() {
  const categorySections = PROVIDER_CATEGORIES.map((category) => {
    const docs = VERIFICATION_DOCUMENTS[category.id as ProviderCategoryId];
    const required = docs.filter((doc) => doc.required).map((doc) => doc.label);
    const optional = docs.filter((doc) => !doc.required).map((doc) => doc.label);
    return {
      heading: `${category.singular}s`,
      paragraphs: [category.blurb],
      bullets: [
        `Required: ${required.join("; ")}${required.length === 1 ? "." : "."}`,
        ...(optional.length > 0 ? [`Optional: ${optional.join("; ")}.`] : []),
      ],
    };
  });

  return (
    <PublicShell>
      <LegalPage
        eyebrow="Trust & safety"
        title="Verification Policy"
        intro="Verification keeps the marketplace trusted for travellers and partners alike. Here is what we ask for, how the review works and how your documents are handled."
        sections={[
          {
            heading: "Why we verify",
            paragraphs: [
              "Travellers are making real plans and real payments. Verification confirms that a partner can provide the documents expected for their category in Tanzania. It is a document check — it does not replace your licences, permits or legal duties, and it is not an endorsement or guarantee of your services.",
            ],
          },
          {
            heading: "How the review works",
            bullets: [
              "You submit documents during onboarding or later from your subscription dashboard. Your status shows as “Not submitted” until the first upload.",
              "Once submitted, your status becomes “Under review”. Platform administrators review the documents against the requirements for your category.",
              "If everything is in order, your status becomes “Verified”. If something is missing, unclear or expired, your status becomes “Needs attention” with a short note explaining what to fix, and you can upload corrected documents.",
              "You can track the current status at any time in your workspace. We review submissions as quickly as we can.",
            ],
          },
          ...categorySections,
          {
            heading: "Privacy and access",
            paragraphs: [
              "Verification documents are stored privately. They are never displayed on your public profile. Files can be accessed only by authorised users of your workspace and by platform administrators who review submissions, and they are handled in line with our Privacy Policy.",
            ],
          },
          {
            heading: "Keeping documents current",
            paragraphs: [
              "Please upload renewed documents when a licence or registration expires. If a document on file becomes invalid, we may ask you to resubmit it, and where a feature visibly depends on verified status it may be paused until the review is complete.",
            ],
          },
        ]}
      >
        <div className="card flex flex-wrap items-center justify-between gap-3 p-5">
          <p className="text-sm text-charcoal/80">Ready to submit your documents?</p>
          <div className="flex flex-wrap gap-2">
            <Link href="/policies/privacy" className="btn-outline btn-sm">
              Privacy policy
            </Link>
            <Link href="/onboarding" className="btn-primary btn-sm">
              Start partner registration
            </Link>
          </div>
        </div>
      </LegalPage>
    </PublicShell>
  );
}
