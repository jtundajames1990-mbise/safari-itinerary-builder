/**
 * Canonical subscription catalog. This module is client-safe (no server imports).
 * The database `Plan` / `PlanCategory` tables are seeded from these values and are
 * the runtime source of truth for prices and entitlements; the pricing helpers in
 * `./pricing` are the only place where quotes are calculated.
 */

export const PROVIDER_CATEGORIES = [
  {
    id: "tour_operator",
    label: "Tour operators",
    singular: "Tour operator",
    blurb: "Safari companies and destination managers designing and selling multi-day journeys.",
  },
  {
    id: "guide",
    label: "Guides",
    singular: "Guide",
    blurb: "Licensed driver-guides and walking guides offering their expertise to travellers.",
  },
  {
    id: "photographer",
    label: "Photographers",
    singular: "Photographer",
    blurb: "Wildlife, landscape and travel photographers offering shoots and photo expeditions.",
  },
  {
    id: "vehicle_provider",
    label: "Vehicle providers",
    singular: "Vehicle provider",
    blurb: "4x4 hire, transfer and overland operators with dependable fleets and drivers.",
  },
  {
    id: "accommodation_provider",
    label: "Accommodation providers",
    singular: "Accommodation provider",
    blurb: "Lodges, tented camps, hotels and retreats hosting travellers across Tanzania.",
  },
  {
    id: "experience_organizer",
    label: "Experience organizers",
    singular: "Experience organizer",
    blurb: "Balloon flights, cultural visits, diving, day trips and curated experiences.",
  },
] as const;

export type ProviderCategoryId = (typeof PROVIDER_CATEGORIES)[number]["id"];

export const PROVIDER_CATEGORY_IDS = PROVIDER_CATEGORIES.map((c) => c.id) as ProviderCategoryId[];

export function isProviderCategory(value: unknown): value is ProviderCategoryId {
  return typeof value === "string" && (PROVIDER_CATEGORY_IDS as string[]).includes(value);
}

export function categoryMeta(id: string | null | undefined) {
  return PROVIDER_CATEGORIES.find((c) => c.id === id) ?? null;
}

export function categoryLabel(id: string | null | undefined): string {
  return categoryMeta(id)?.singular ?? "Tourism provider";
}

export const BILLING_CYCLES = [
  { id: "monthly", label: "Monthly", short: "mo" },
  { id: "annual", label: "Annual", short: "yr" },
] as const;

export type BillingCycle = (typeof BILLING_CYCLES)[number]["id"];

export function isBillingCycle(value: unknown): value is BillingCycle {
  return value === "monthly" || value === "annual";
}

export function cycleMonths(cycle: BillingCycle): number {
  return cycle === "annual" ? 12 : 1;
}

export const ANALYTICS_LABELS: Record<string, string> = {
  basic: "Workspace overview",
  standard: "Standard analytics",
  advanced: "Advanced analytics",
  custom: "Custom reporting",
};

export const SUPPORT_LABELS: Record<string, string> = {
  community: "Help centre & contact form",
  email: "Email support",
  priority: "Priority email & phone support",
  dedicated: "Dedicated account manager",
};

export interface PlanSeed {
  id: string;
  name: string;
  tagline: string;
  description: string;
  audience: string;
  currency: string;
  monthlyPriceCents: number | null;
  annualPriceCents: number | null;
  free: boolean;
  customPricing: boolean;
  recommended: boolean;
  sortOrder: number;
  listingLimit: number | null;
  staffLimit: number | null;
  featuredPlacements: number;
  analyticsLevel: string;
  supportLevel: string;
  entitlements: Record<string, boolean>;
  features: string[];
  categoryFeatures: Record<ProviderCategoryId, string[]>;
  excluded: string[];
  /** Category-specific price overrides (only the categories that differ from the base). */
  categoryPrices: Partial<Record<ProviderCategoryId, { monthlyPriceCents: number; annualPriceCents: number }>>;
}

const CATEGORY_TOOLS = {
  tour_operator: {
    core: ["Day-by-day safari itinerary planner", "Client proposals with secure approval links"],
    pro: ["Margin-aware trip pricing and quotations", "Booking ledger with deposit tracking"],
    growth: ["Reusable trip templates for repeat departures"],
  },
  guide: {
    core: ["Guide profile with languages and specialities", "Direct booking enquiries from travellers"],
    pro: ["Quotations for private guiding days", "Itinerary planner for custom guiding routes"],
    growth: ["Featured placement in guide discovery"],
  },
  photographer: {
    core: ["Portfolio-style photographer profile", "Enquiries for shoots and photo expeditions"],
    pro: ["Quotations for shoot packages and day rates", "Multi-day itinerary planning for expeditions"],
    growth: ["Featured placement in photographer discovery"],
  },
  vehicle_provider: {
    core: ["Vehicle listings with capacity and amenities", "Enquiries for hire, transfers and overland trips"],
    pro: ["Quotations for multi-day vehicle hire", "Itinerary planning for overland routes"],
    growth: ["Featured placement for your fleet"],
  },
  accommodation_provider: {
    core: ["Property listings with room and amenity details", "Enquiries for stays and group bookings"],
    pro: ["Quotations for group and long-stay rates", "Itinerary planning for stay packages"],
    growth: ["Featured placement for your property"],
  },
  experience_organizer: {
    core: ["Experience listings with duration and inclusions", "Enquiries for day and private experiences"],
    pro: ["Quotations for private and group departures", "Itinerary planning to bundle experiences"],
    growth: ["Featured placement in experience discovery"],
  },
} as const satisfies Record<ProviderCategoryId, { core: string[]; pro: string[]; growth: string[] }>;

function categoryFeatures(
  tier: "basic" | "core" | "pro" | "growth",
): Record<ProviderCategoryId, string[]> {
  const ids = PROVIDER_CATEGORY_IDS;
  const out = {} as Record<ProviderCategoryId, string[]>;
  for (const id of ids) {
    const tools = CATEGORY_TOOLS[id];
    if (tier === "basic") out[id] = [tools.core[0]];
    else if (tier === "core") out[id] = [...tools.core];
    else if (tier === "pro") out[id] = [...tools.core, ...tools.pro];
    else out[id] = [...tools.core, ...tools.pro, ...tools.growth];
  }
  return out;
}

/**
 * Default plan catalogue. Prices are in minor units (US cents).
 * Labels and limits here are the configured defaults; operators of the platform
 * can change prices in the `Plan` / `PlanCategory` tables without code changes.
 */
export const PLAN_SEEDS: PlanSeed[] = [
  {
    id: "starter",
    name: "Starter",
    tagline: "For new and part-time providers",
    description:
      "Everything you need to establish a professional presence, test the marketplace and respond to your first enquiries — free, with no card required.",
    audience: "New & occasional providers",
    currency: "USD",
    monthlyPriceCents: 0,
    annualPriceCents: 0,
    free: true,
    customPricing: false,
    recommended: false,
    sortOrder: 1,
    listingLimit: 3,
    staffLimit: 1,
    featuredPlacements: 0,
    analyticsLevel: "basic",
    supportLevel: "community",
    entitlements: {},
    features: [
      "Public provider profile with contact details",
      "Booking enquiry inbox",
      "Up to 3 service listings",
      "1 staff account (the owner)",
      "Day-by-day itinerary planner",
      "Quotations & branded PDF proposals",
    ],
    categoryFeatures: categoryFeatures("basic"),
    excluded: ["Featured placements", "Team accounts", "Advanced analytics", "Email & phone support"],
    categoryPrices: {},
  },
  {
    id: "professional",
    name: "Professional",
    tagline: "For growing independent businesses",
    description:
      "A complete toolkit for independent providers who want more visibility, faster quotes and room for a small team.",
    audience: "Growing independent businesses",
    currency: "USD",
    monthlyPriceCents: 2900,
    annualPriceCents: 29000,
    free: false,
    customPricing: false,
    recommended: false,
    sortOrder: 2,
    listingLimit: 15,
    staffLimit: 3,
    featuredPlacements: 2,
    analyticsLevel: "standard",
    supportLevel: "email",
    entitlements: {},
    features: [
      "Everything in Starter, plus:",
      "Up to 15 service listings",
      "3 staff accounts",
      "2 featured placements",
      "Standard workspace analytics",
      "Email support",
    ],
    categoryFeatures: categoryFeatures("pro"),
    excluded: ["More than 2 featured placements", "Priority phone support", "Dedicated account manager"],
    categoryPrices: {
      guide: { monthlyPriceCents: 1900, annualPriceCents: 19000 },
      photographer: { monthlyPriceCents: 1900, annualPriceCents: 19000 },
      experience_organizer: { monthlyPriceCents: 2500, annualPriceCents: 25000 },
      accommodation_provider: { monthlyPriceCents: 3900, annualPriceCents: 39000 },
    },
  },
  {
    id: "business_growth",
    name: "Business Growth",
    tagline: "For established operators ready to scale",
    description:
      "More listings, more seats and premium visibility for established businesses handling a steady flow of travellers.",
    audience: "Established tourism businesses",
    currency: "USD",
    monthlyPriceCents: 7900,
    annualPriceCents: 79000,
    free: false,
    customPricing: false,
    recommended: true,
    sortOrder: 3,
    listingLimit: 50,
    staffLimit: 10,
    featuredPlacements: 8,
    analyticsLevel: "advanced",
    supportLevel: "priority",
    entitlements: {},
    features: [
      "Everything in Professional, plus:",
      "Up to 50 service listings",
      "10 staff accounts",
      "8 featured placements",
      "Advanced analytics",
      "Priority email & phone support",
    ],
    categoryFeatures: categoryFeatures("growth"),
    excluded: ["Unlimited listings & seats (Enterprise)", "Dedicated account manager"],
    categoryPrices: {
      guide: { monthlyPriceCents: 4900, annualPriceCents: 49000 },
      photographer: { monthlyPriceCents: 4900, annualPriceCents: 49000 },
      experience_organizer: { monthlyPriceCents: 6900, annualPriceCents: 69000 },
      accommodation_provider: { monthlyPriceCents: 9900, annualPriceCents: 99000 },
    },
  },
  {
    id: "enterprise",
    name: "Enterprise",
    tagline: "For multi-team operators and groups",
    description:
      "Tailored commercial terms, unlimited listings and a dedicated contact for larger operators, groups and multi-property businesses.",
    audience: "Large operators & groups",
    currency: "USD",
    monthlyPriceCents: null,
    annualPriceCents: null,
    free: false,
    customPricing: true,
    recommended: false,
    sortOrder: 4,
    listingLimit: null,
    staffLimit: null,
    featuredPlacements: 0,
    analyticsLevel: "custom",
    supportLevel: "dedicated",
    entitlements: { onboardingAssistance: true, featuredTailored: true },
    features: [
      "Everything in Business Growth, plus:",
      "Unlimited service listings",
      "Unlimited staff accounts",
      "Featured placements tailored to your portfolio",
      "Dedicated account manager",
      "Guided onboarding & data migration",
    ],
    categoryFeatures: categoryFeatures("growth"),
    excluded: [],
    categoryPrices: {},
  },
];

/** Extra Enterprise-only entitlements shown in the comparison table. */
export const ENTERPRISE_ENTITLEMENT_ROWS = [
  { key: "onboardingAssistance", label: "Guided onboarding & migration" },
] as const;

/** Documents requested on the verification step, by provider category. */
export const VERIFICATION_DOCUMENTS: Record<
  ProviderCategoryId,
  { type: string; label: string; required: boolean; hint?: string }[]
> = {
  tour_operator: [
    { type: "business_licence", label: "Tour operator licence or business registration", required: true, hint: "Current licence or certificate of company registration." },
    { type: "tin_certificate", label: "TIN certificate", required: true, hint: "Taxpayer Identification Number certificate for the business." },
    { type: "other", label: "Additional supporting document", required: false },
  ],
  guide: [
    { type: "guide_licence", label: "Guide licence or certificate", required: true, hint: "Licence issued by the relevant tourism authority." },
    { type: "identity", label: "National ID or passport", required: true, hint: "Photo page only. Stored privately." },
    { type: "other", label: "Additional supporting document", required: false },
  ],
  photographer: [
    { type: "business_registration", label: "Business registration or professional certificate", required: true },
    { type: "other", label: "Portfolio or membership proof", required: false },
  ],
  vehicle_provider: [
    { type: "vehicle_registration", label: "Vehicle registration", required: true },
    { type: "vehicle_insurance", label: "Valid vehicle insurance", required: true },
    { type: "business_registration", label: "Business registration", required: false },
  ],
  accommodation_provider: [
    { type: "establishment_licence", label: "Establishment licence", required: true, hint: "Tourism establishment licence for the property." },
    { type: "business_registration", label: "Business registration", required: true },
    { type: "tin_certificate", label: "TIN certificate", required: false },
  ],
  experience_organizer: [
    { type: "business_registration", label: "Business registration", required: true },
    { type: "business_licence", label: "Activity licence or permit", required: false, hint: "For example aviation, marine or park permits where applicable." },
  ],
};

export function documentLabel(type: string): string {
  for (const list of Object.values(VERIFICATION_DOCUMENTS)) {
    const match = list.find((doc) => doc.type === type);
    if (match) return match.label;
  }
  return type.replace(/_/g, " ");
}

export const VERIFICATION_STATUS_LABELS: Record<string, string> = {
  NOT_SUBMITTED: "Not submitted",
  PENDING: "Under review",
  VERIFIED: "Verified",
  REJECTED: "Needs attention",
};

export const ORDER_STATUS_LABELS: Record<string, string> = {
  PENDING_PAYMENT: "Awaiting payment",
  AWAITING_VERIFICATION: "Verification in progress",
  PAID: "Paid",
  FAILED: "Payment failed",
  CANCELLED: "Cancelled",
  EXPIRED: "Expired",
};

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  stripe: "Card payment (Stripe Checkout)",
  bank_transfer: "Bank transfer",
  free: "Free plan",
  admin: "Verified by our team",
};

export const SUBSCRIPTION_STATUS_LABELS: Record<string, string> = {
  ACTIVE: "Active",
  EXPIRING: "Expiring soon",
  CANCELLING: "Cancels at period end",
  EXPIRED: "Expired",
  SUSPENDED: "Suspended",
  CANCELLED: "Cancelled",
  NONE: "No plan selected",
};

export const ONBOARDING_STEPS = [
  { id: "account", label: "Account" },
  { id: "category", label: "Category" },
  { id: "profile", label: "Business profile" },
  { id: "verification", label: "Verification" },
  { id: "preview", label: "Preview" },
  { id: "plan", label: "Plan" },
  { id: "review", label: "Review" },
] as const;

export type OnboardingStepId = (typeof ONBOARDING_STEPS)[number]["id"];

export const COUNTRIES = [
  "Tanzania",
  "Kenya",
  "Uganda",
  "Rwanda",
  "Burundi",
  "South Africa",
  "Zambia",
  "Zimbabwe",
  "Botswana",
  "Namibia",
  "United Kingdom",
  "United States",
  "Canada",
  "Germany",
  "France",
  "Italy",
  "Spain",
  "Netherlands",
  "Switzerland",
  "United Arab Emirates",
  "India",
  "China",
  "Australia",
  "Other",
];

export const SIGNUP_LANGUAGES = [
  "English",
  "Swahili",
  "French",
  "German",
  "Spanish",
  "Italian",
  "Portuguese",
  "Chinese",
  "Arabic",
];
