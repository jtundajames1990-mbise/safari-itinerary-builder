import type { Metadata } from "next";
import { getSession } from "@/lib/auth";
import { getPlans } from "@/lib/subscription/plans";
import { getContactConfig, getPaymentMethods, getTaxConfig } from "@/lib/subscription/config";
import { isBillingCycle, isProviderCategory } from "@/lib/subscription/catalog";
import { pricingFaq } from "@/lib/subscription/content";
import { PublicShell } from "@/components/public/public-shell";
import { PricingExperience } from "@/components/public/pricing-experience";

export const metadata: Metadata = {
  title: "Pricing · Things To Do and Safaris Marketplace",
  description:
    "Partner plans for tourism professionals on Things To Do and Safaris Marketplace — from a free Starter plan to Professional, Business Growth and Enterprise. Clear listing, staff and featured-placement allowances.",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function PricingPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const cycleParam = typeof sp.billing === "string" ? sp.billing : "";
  const categoryParam = typeof sp.category === "string" ? sp.category : "";

  const [plans, session] = await Promise.all([getPlans(), getSession()]);
  const paymentMethods = getPaymentMethods();
  const tax = getTaxConfig();
  const contact = getContactConfig();
  const faq = pricingFaq({
    card: paymentMethods.some((m) => m.id === "stripe"),
    bank: paymentMethods.some((m) => m.id === "bank_transfer"),
    contactEmail: contact.email,
  });

  return (
    <PublicShell signedIn={Boolean(session)}>
      <PricingExperience
        plans={plans}
        defaultCycle={isBillingCycle(cycleParam) ? cycleParam : "monthly"}
        defaultCategory={isProviderCategory(categoryParam) ? categoryParam : "tour_operator"}
        tax={tax}
        paymentMethods={paymentMethods}
        contact={contact}
        faq={faq}
        signedIn={Boolean(session)}
      />
    </PublicShell>
  );
}
