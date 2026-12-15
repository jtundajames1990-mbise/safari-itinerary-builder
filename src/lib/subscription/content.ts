/**
 * Marketing copy shared by the public pricing page, help centre and contact
 * pages. Client-safe (no server imports). Keep facts honest: no invented
 * statistics, testimonials or provider counts.
 */

export interface FaqEntry {
  id: string;
  question: string;
  answer: string;
}

export interface FaqContext {
  card: boolean;
  bank: boolean;
  contactEmail: string | null;
}

/** The eight pricing FAQ questions, in the canonical order. */
export function pricingFaq(ctx: FaqContext): FaqEntry[] {
  const paymentAnswer = ctx.card && ctx.bank
    ? "Card payments are processed securely by Stripe Checkout. Bank transfers are also accepted — transfer to the account shown at checkout, quote your order reference, and our team verifies the payment before your plan activates. Every order is prepaid for the period you choose; there is no automatic renewal."
    : ctx.card
      ? "Card payments are processed securely by Stripe Checkout. Every order is prepaid for the period you choose; there is no automatic renewal."
      : ctx.bank
        ? "Bank transfer is the available payment method. Transfer the total to the account shown at checkout, quote your order reference, and our team verifies the payment before your plan activates. Every order is prepaid for the period you choose; there is no automatic renewal."
        : `Online payment is not switched on for this environment yet. You can start on the free Starter plan now${
            ctx.contactEmail ? `, or contact ${ctx.contactEmail} to arrange payment for a paid plan.` : " or contact our team to arrange payment for a paid plan."
          }`;

  return [
    {
      id: "registration",
      question: "How does registration work?",
      answer:
        "Create your professional account, choose your provider category and build your business profile. Where your category requires it, you upload verification documents. You then preview your public profile, select a plan and review your order summary before anything is charged. After checkout your account is ready and you can publish eligible services.",
    },
    {
      id: "free-plan",
      question: "Can I start with the free plan?",
      answer:
        "Yes. The Starter plan is free with no card required. It includes up to 3 service listings, 1 staff account (the owner), your public provider profile, the enquiry inbox and the day-by-day itinerary planner. You can move to a paid plan at any time.",
    },
    {
      id: "expiry",
      question: "What happens when my subscription expires?",
      answer:
        "Paid plans are prepaid for the period you choose, and there is no automatic renewal. When a period ends without a renewal, your workspace moves to the Starter allowance — up to 3 service listings, 1 staff account and no featured placements. Itineraries, clients, bookings and documents remain in your workspace, and you can renew at any time to restore your plan.",
    },
    {
      id: "upgrade-downgrade",
      question: "Can I upgrade or downgrade?",
      answer:
        "Yes. Choose a different plan from your subscription dashboard. Paid plan changes are made through a new order: once its payment is confirmed, the new plan and a fresh billing period start. Moving to the free Starter plan takes effect immediately. If you are considering a downgrade, you may prefer to wait until your current period ends.",
    },
    {
      id: "bookings",
      question: "Does payment guarantee bookings?",
      answer:
        "No. A subscription gives you the tools and visibility to present your business and manage enquiries — it does not guarantee bookings, enquiries or revenue. Results depend on your services, your profile and how travellers respond.",
    },
    {
      id: "verification",
      question: "What documents are required for verification?",
      answer:
        "Requirements depend on your category. Tour operators submit a business or tour operator licence and TIN certificate. Guides submit a guide licence and national ID or passport. Photographers submit business registration or a professional certificate. Vehicle providers submit vehicle registration and insurance. Accommodation providers submit an establishment licence and business registration. Experience organisers submit business registration and, where applicable, activity permits. Our team reviews documents and you can track the status from your dashboard.",
    },
    {
      id: "cancel",
      question: "What happens to my listings if I cancel?",
      answer:
        "Nothing is deleted. If you cancel a paid plan, it stays active until the end of the period you have already paid for. After that your workspace moves to the Starter allowance of up to 3 service listings and 1 staff account, and publishing new services beyond that allowance is paused until you renew or choose another plan. You keep full access to your data.",
    },
    {
      id: "payments",
      question: "Which payment methods are supported?",
      answer: paymentAnswer,
    },
  ];
}

export const HOW_IT_WORKS_STEPS = [
  {
    title: "Create your professional account",
    body: "Set up your login and business details in a few short steps. It takes only a few minutes.",
  },
  {
    title: "Complete your business profile",
    body: "Choose your category, write a headline and bio, and add your location so travellers understand what you offer.",
  },
  {
    title: "Submit verification documents where required",
    body: "Upload licences or registrations for your category. Our team reviews them and keeps you updated on the status.",
  },
  {
    title: "Choose a subscription",
    body: "Start free, pick a monthly or annual plan, or speak with us about an Enterprise arrangement. Review the order summary before paying.",
  },
  {
    title: "Publish eligible services and manage enquiries",
    body: "Add listings within your plan, build itineraries and quotations, and respond to traveller enquiries from one workspace.",
  },
];

export const VALUE_PILLARS = [
  {
    title: "Professional profiles",
    body: "Present your business with a clear profile travellers and partners can trust — category, location, languages and story.",
  },
  {
    title: "Service discovery",
    body: "Publish eligible services so travellers can find what you offer, with limits and featured placements that match your plan.",
  },
  {
    title: "Booking enquiries",
    body: "Receive and answer traveller enquiries in one inbox, instead of losing them across messaging apps and email threads.",
  },
  {
    title: "Itinerary tools",
    body: "Build day-by-day journeys, price them with margin and tax rules, and export branded PDF proposals.",
  },
  {
    title: "Business management",
    body: "Keep clients, bookings, quotations and documents organised — with team accounts as your operation grows.",
  },
];

export const TRUST_POINTS = [
  "Start free — upgrade only when you need more reach",
  "Prepaid monthly or annual billing — no automatic renewal",
  "Plan limits and entitlements shown up front, before you pay",
];

export const ENTERPRISE_OUTCOMES = [
  "Unlimited service listings and staff accounts",
  "Featured placements tailored to your portfolio",
  "Dedicated account manager",
  "Guided onboarding and data migration",
  "Custom commercial terms and reporting",
];
