/**
 * Default Help & Training Center guides. Every instruction here refers to
 * screens and labels that exist in this application today. Functionality that
 * is not built yet is called out explicitly as planned / not yet supported.
 */
import { guideSlugify, type HelpGuideBody, type HelpGuideFaq, type HelpGuideSection } from "./catalog";

export const ALL_PLANS = ["starter", "professional", "business_growth", "enterprise"];
export const PAID_PLANS = ["professional", "business_growth", "enterprise"];

interface SectionInput {
  p?: string[];
  steps?: [string, string?][];
  checklist?: string[];
  example?: { title?: string; lines: string[] };
  trouble?: [string, string][];
  note?: string;
}

function sec(heading: string, input: SectionInput = {}): HelpGuideSection {
  return {
    id: guideSlugify(heading),
    heading,
    paragraphs: input.p ?? [],
    steps: (input.steps ?? []).map(([title, detail]) => ({ title, detail: detail ?? "" })),
    checklist: input.checklist ?? [],
    example: input.example
      ? { title: input.example.title ?? "Example from the interface", lines: input.example.lines }
      : null,
    troubleshooting: (input.trouble ?? []).map(([problem, fix]) => ({ problem, fix })),
    note: input.note ?? null,
  };
}

function faq(question: string, answer: string): HelpGuideFaq {
  return { question, answer };
}

function body(
  sections: HelpGuideSection[],
  faqs: HelpGuideFaq[],
  relatedSlugs: string[],
  supportNote: string | null = null,
): HelpGuideBody {
  return { sections, faqs, relatedSlugs, supportNote };
}

export interface HelpGuideSeed {
  slug: string;
  title: string;
  category: string;
  summary: string;
  language: string;
  access: "FREE" | "PLANS";
  planIds: string[];
  featured: boolean;
  sortOrder: number;
  videoUrl: string | null;
  videoTitle: string | null;
  body: HelpGuideBody;
}

export const DEFAULT_HELP_GUIDES: HelpGuideSeed[] = [
  /* ───────────────────────── Getting started ───────────────────────── */
  {
    slug: "create-your-account-and-sign-in",
    title: "Create your account and sign in",
    category: "getting-started",
    summary: "Open a partner workspace through the onboarding wizard and sign back in whenever you return.",
    language: "English",
    access: "FREE",
    planIds: ALL_PLANS,
    featured: true,
    sortOrder: 1,
    videoUrl: null,
    videoTitle: null,
    body: body(
      [
        sec("Open a partner workspace", {
          p: [
            "Every partner workspace starts at the onboarding page. The page walks you through seven steps: Account, Category, Business profile, Verification, Preview, Plan and Review.",
            "The Create an operator account link on the sign-in page takes you to the same place. There is no separate registration form.",
          ],
          steps: [
            ["Go to the onboarding page", "Select Become a Partner from the public site, or open /onboarding directly."],
            ["Complete Step 1 · Create your account", "Enter Your full name, Business or trading name, Work email, a Password of at least 8 characters and, optionally, Phone."],
            ["Continue to Step 2 · Your category", "Choose the category that best describes your business, such as Tour operators, Guides, Photographers, Vehicle providers, Accommodation providers or Experience organizers. Verification documents and category plan features depend on this choice."],
            ["Finish the remaining steps", "Add your business profile, upload verification documents, preview your public profile, choose a plan and review your order."],
          ],
          example: {
            title: "Step 1 fields",
            lines: [
              "Your full name — e.g. Amina Kessy",
              "Business or trading name — e.g. Serengeti Trails Co.",
              "Work email — e.g. you@company.co.tz",
              "Phone (optional) — e.g. +255 …",
              "Password — at least 8 characters",
            ],
          },
          note: "Creating the account happens on Step 1; the rest of the wizard can be resumed later because your progress is saved against your account.",
        }),
        sec("Sign in and sign out", {
          steps: [
            ["Open the sign-in page", "Go to /login and enter your Email and Password."],
            ["Select Sign in", "You land on your dashboard. If you are already signed in, opening /login takes you straight to the dashboard."],
            ["Sign out from the sidebar", "Use Sign out at the bottom of the workspace sidebar, or in the Menu panel on mobile."],
          ],
          checklist: [
            "Use the work email you registered with.",
            "A demo workspace is shown on the local sign-in page for evaluation only — do not use it for live client data.",
            "Sessions last seven days; after that, sign in again.",
          ],
          trouble: [
            ["The page keeps returning me to sign in", "Your session has expired. Sign in again; if it persists, check that cookies are enabled for this site."],
            ["I forgot my password", "Self-service password reset is not yet available. Contact the support team using the contact details on the Help & Training Center."],
          ],
        }),
      ],
      [
        faq("Do I need a credit card to create an account?", "No. The Starter plan is free and requires no card. Paid plans are prepaid and only activate after the payment is verified on the server."),
        faq("Can I add teammates later?", "Yes. Teammates are added from the Team page inside your workspace. The Starter plan includes only the owner account."),
      ],
      ["complete-onboarding-and-verification", "itinerary-create-your-first-itinerary", "subscription-billing-and-verification"],
    ),
  },
  {
    slug: "complete-onboarding-and-verification",
    title: "Complete onboarding, verification and choose a plan",
    category: "getting-started",
    summary: "What happens in steps 2 to 7 of onboarding: category, profile, documents, preview, plan and order review.",
    language: "English",
    access: "FREE",
    planIds: ALL_PLANS,
    featured: false,
    sortOrder: 2,
    videoUrl: null,
    videoTitle: null,
    body: body(
      [
        sec("Steps 2 to 4 — category, profile and documents", {
          p: [
            "Your provider category shapes both the verification documents your business must supply and the category-specific features listed for each plan.",
          ],
          steps: [
            ["Step 2 · Your category", "Pick the option that matches your business. You can revisit this if your business changes."],
            ["Step 3 · Business profile", "Describe your business for travellers: headline, bio, regions you operate in and the languages you work in."],
            ["Step 4 · Verification", "Upload the documents requested for your category. Each upload accepts PDF, JPG or PNG up to 5 MB."],
          ],
          example: {
            title: "Documents requested for Tour operators",
            lines: [
              "Tour operator licence or business registration — required",
              "TIN certificate — required",
              "Additional supporting document — optional",
            ],
          },
        }),
        sec("Steps 5 to 7 — preview, plan and order review", {
          steps: [
            ["Step 5 · Public profile preview", "Check how travellers will see your company, including your cover image and contact details."],
            ["Step 6 · Choose your plan", "Compare Starter, Professional, Business Growth and Enterprise. Choose Monthly or Annual billing. Category-specific prices are shown where a plan has a different rate for your category."],
            ["Step 7 · Review your order", "Confirm the plan, provider category, billing period and totals. Free plans skip payment entirely."],
          ],
          checklist: [
            "Card payment is offered only when Stripe is configured for this deployment.",
            "Bank transfer is offered only when bank transfer details are configured for this deployment.",
            "A paid plan activates only after the platform verifies the payment — never from a browser message.",
          ],
          note: "Subscriptions are prepaid for the period you choose and do not renew automatically. You can always see the current state on the Subscription page.",
        }),
        sec("After onboarding", {
          p: [
            "Your verification documents, profile and subscription are managed inside the workspace under Subscription and Settings. If verification needs attention, the Subscription page and admin review flag it without blocking your workspace.",
          ],
          checklist: [
            "Track verification status under Subscription → Business verification.",
            "Reorder or upgrade your plan from Subscription → Plans.",
            "Keep your company details and branding current under Settings.",
          ],
          trouble: [
            ["A document upload is rejected", "Check the file type (PDF, JPG or PNG) and that the file is 5 MB or smaller."],
            ["My plan is not active yet", "Bank transfers activate after the payment is verified by our team. Card payments activate automatically once Stripe confirms the payment."],
          ],
        }),
      ],
      [
        faq("Where do I upload more verification documents later?", "Open Subscription → Business verification (the page includes the document list for your category)."),
        faq("Can I change my provider category?", "Choose your category carefully in onboarding; if you need to change it later, contact support so your verification documents and plan can be reviewed."),
      ],
      ["create-your-account-and-sign-in", "subscription-billing-and-verification", "company-profile-branding-and-defaults"],
    ),
  },

  /* ──────────────────────── Safari Itinerary Builder ──────────────────────── */
  {
    slug: "itinerary-create-your-first-itinerary",
    title: "Create a new itinerary in three steps",
    category: "itinerary-builder",
    summary: "Use the creation wizard to capture the trip, travellers, dates and preferences — day cards are generated automatically.",
    language: "English",
    access: "FREE",
    planIds: ALL_PLANS,
    featured: true,
    sortOrder: 1,
    videoUrl: null,
    videoTitle: null,
    body: body(
      [
        sec("Before you start", {
          checklist: [
            "You know the arrival and departure dates — the number of day cards comes from these dates.",
            "You have the client's name and, optionally, their email and phone.",
            "You have chosen the currency you will quote in.",
          ],
        }),
        sec("Walk through the wizard", {
          steps: [
            ["Open the wizard", "Select Create itinerary in the sidebar, or the Create itinerary button on the Itineraries page."],
            ["Step 1 — Trip & client", "Enter an Itinerary title (required, at least two characters). Choose an Existing client or leave the selection as New client and fill in New client name, Client email and Client phone."],
            ["Step 2 — Travellers & dates", "Set Adults, Children and, if there are children, Children's ages (one age per child, comma-separated, 0–17). Choose Arrival date and Departure date — the duration panel shows days and nights. Set Destination country and optional Regions & destinations."],
            ["Step 3 — Preferences", "Choose Travel style, Preferred language and Currency. Optionally add a Hero photograph URL (https://…) for the proposal cover and Internal notes which are never shown to clients."],
            ["Select Create itinerary", "The itinerary is saved with an auto-generated reference such as SAF-2026-XXXXX, and day cards are generated for each date between arrival and departure."],
          ],
          example: {
            title: "What the wizard shows for a 4-day trip",
            lines: [
              "Arrival date 12 Jul 2026 · Departure date 15 Jul 2026",
              "Duration panel: 4 days · 3 nights",
              "Wizard note: Trip duration: 4 days · 3 nights. Day cards will be created for each date.",
            ],
          },
          note: "Continue validates the current step before moving on. If a field needs attention, the step stays open and the field is highlighted with a message.",
        }),
        sec("Check the result", {
          p: [
            "After creation you land on the itinerary workspace with the Overview tab open. The header shows the reference, status badge, travel dates, duration, travellers, client and a Selling total based on your current pricing.",
          ],
          checklist: [
            "The header buttons Preview proposal, Download PDF and Proposal are available on every tab.",
            "A Review before issue panel lists anything that still needs attention, such as untitled days, missing dates or the absence of cost items.",
            "Nothing is sent to the client yet — the itinerary starts as a draft.",
          ],
          trouble: [
            ["Day cards do not match my dates", "Edit the dates on the Overview tab and add or remove day cards on the Days tab. The Review before issue panel warns when the number of day cards does not match the trip dates."],
            ["I cannot continue from a step", "The wizard lists the missing or invalid fields in that step. Correct them and select Continue again."],
          ],
        }),
      ],
      [
        faq("Is a package reference typed manually?", "No. A reference in the form SAF-YYYY-XXXXX is generated automatically when the itinerary is saved."),
        faq("Can I start from an existing trip instead of a blank itinerary?", "Yes. Open Templates, save a proven itinerary as a template, then use Start an itinerary from that template with a new Trip title and Start date."),
      ],
      ["itinerary-build-day-cards-and-activities", "templates-and-repeat-trips", "itinerary-overview-route-terms-and-clients"],
    ),
  },
  {
    slug: "itinerary-build-day-cards-and-activities",
    title: "Build day cards: activities, meals, accommodation and notes",
    category: "itinerary-builder",
    summary: "Use the Days tab to add days, edit every day field, attach activities and copy days between itineraries.",
    language: "English",
    access: "PLANS",
    planIds: ALL_PLANS,
    featured: false,
    sortOrder: 2,
    videoUrl: null,
    videoTitle: null,
    body: body(
      [
        sec("Open the Days tab", {
          p: [
            "Open the itinerary and select Days in the tab bar. Each day is a card showing the day number, title, date, destination, accommodation and included meals. Day 1 is open by default; select Edit or the card header to expand any day.",
          ],
          steps: [
            ["Add a day", "Select + Add day (or + Add another day at the bottom). A new day card is added with the next day number."],
            ["Move, duplicate or delete", "Use the ↑ and ↓ buttons to reorder, Duplicate to copy a day with its activities, and Delete to remove a day — days after it are renumbered."],
            ["Edit the day", "Expand the card, complete the fields and select Save day."],
          ],
        }),
        sec("Fields on a day card", {
          p: ["The expanded day form covers routing, timings, meals, logistics and client-facing content."],
          checklist: [
            "Day title, Destination and Route (for example Arusha → Tarangire, via Makuyuni gate).",
            "Daily description shown to the client.",
            "Start time, End time and Meal plan (free text such as Full board).",
            "Accommodation, Room type and Vehicle.",
            "Guide / tour leader, Driving distance (km) and Driving duration (min).",
            "Park visits, Optional activities and Images (one URL per line).",
            "Included services, Excluded services and Traveller notes.",
            "Meals included checkboxes: Breakfast, Lunch, Dinner and Packed lunch.",
          ],
          note: "Meals ticked here appear in the day summary line and in exported documents. Leave fields empty where they do not apply — for example, the last day usually has no accommodation.",
        }),
        sec("Add activities and experiences", {
          steps: [
            ["Add a custom activity", "In Activities & experiences enter Activity name (required), Category, Time, Minutes, Price in the itinerary currency, Location, Notes and an Optional checkbox, then select Add activity."],
            ["Add from your library", "Choose a saved item under Add from your library and select Add from library. The item's name, category, duration, price and notes are copied onto the day."],
            ["Remove an activity", "Select Remove beside the activity in the list."],
          ],
          example: {
            title: "Activity row",
            lines: [
              "Balloon safari · Optional",
              "06:00 · 60 min · Serengeti",
              "USD 599.00",
            ],
          },
        }),
        sec("Copy a day from another itinerary", {
          p: [
            "At the bottom of the Days tab, Copy a day from another itinerary lists day cards from your other itineraries as “Itinerary title · Day N — Day title”. Choose one and select Copy to end to append it to the current trip.",
          ],
          trouble: [
            ["The day summary shows untitled day", "Add a Day title and select Save day; the Review before issue panel also flags days without a title."],
            ["Activities from the library have no price", "Library items only copy a price when one was set on the item. Edit the activity or update the library item's Suggested price."],
            ["Day count differs from trip duration", "Adjust day cards or change the trip dates on the Overview tab. A warning appears in Review before issue until they match."],
          ],
        }),
      ],
      [
        faq("Does duplicating a day copy its activities?", "Yes. Duplicate day copies the day's fields and its activities."),
        faq("Can I reorder days after adding them?", "Yes. Use ↑ and ↓ on each day card; day numbers are recalculated in the new order."),
      ],
      ["itinerary-create-your-first-itinerary", "itinerary-overview-route-terms-and-clients", "library-reusable-items-and-supplier-contacts"],
    ),
  },
  {
    slug: "itinerary-overview-route-terms-and-clients",
    title: "Overview, Route and Inclusions & policies tabs",
    category: "itinerary-builder",
    summary: "Keep trip information current, plan driving legs on the Route tab and set client-facing inclusions, exclusions and policies.",
    language: "English",
    access: "PLANS",
    planIds: ALL_PLANS,
    featured: false,
    sortOrder: 3,
    videoUrl: null,
    videoTitle: null,
    body: body(
      [
        sec("Overview tab — trip information", {
          p: [
            "The Overview tab holds the itinerary's core details: Itinerary title, client (Saved client, New client name and Client email), Adults, Children, Children's ages, Arrival date, Departure date, Destination country, Regions & destinations, Travel style, Language, Currency, Hero image URL, Introduction (client-facing) and Internal notes (never shown to clients).",
            "At the bottom of the Overview tab, Delete this itinerary permanently removes the itinerary with its days, pricing, proposals, bookings and documents. The control asks you to confirm and shows the reference — this cannot be undone.",
          ],
          note: "Clients and new client contacts can also be managed from the Clients page. A client you create from an itinerary is added to your client book.",
        }),
        sec("Route tab — driving legs", {
          p: [
            "The Route tab turns each leg into a card: previous destination → this day's destination, with distance and duration chips.",
          ],
          steps: [
            ["Fill the leg", "For each day enter Destination, Distance (km), Drive time (minutes) and Route notes, then select Save route."],
            ["Open the leg in Google Maps", "Select Open this leg in Google Maps ↗ to search the leg in a new tab."],
            ["Use the embedded map when configured", "If the deployment has a GOOGLE_MAPS_API_KEY configured, the embedded route map is shown above the planner. Otherwise the page tells you the key is not configured and the manual planner remains fully usable."],
          ],
        }),
        sec("Inclusions & policies tab", {
          p: [
            "This tab holds the client-facing terms that appear in proposals and PDFs. Fields: What's included and What's excluded (one item per line), Accommodation & meal plan, Transport arrangements, Park fees, Booking conditions, Payment schedule, Cancellation & refund policy, Child policy, Luggage guidance, Clothing & equipment, Health & travel preparation, Important travel notes and Emergency contact.",
          ],
          checklist: [
            "Be specific in What's included — one service per line reads best in the PDF.",
            "Payment schedule should match the Deposit % you configure on the Pricing tab.",
            "Standard terms text in Settings fills proposals with your house wording; edit here per trip when needed.",
          ],
          trouble: [
            ["Changes to the Overview are not reflected in an issued proposal", "Issued proposal versions are frozen snapshots. Make the change and issue a new proposal version from the Proposal tab."],
            ["The map is missing on the Route tab", "Embedded maps require GOOGLE_MAPS_API_KEY on the server. The manual distance, duration and Google Maps link still work without it."],
          ],
        }),
      ],
      [
        faq("Can I keep internal notes hidden from clients?", "Yes. Internal notes on the Overview tab are never shown to clients or included in the client-facing proposal."),
        faq("Does deleting an itinerary also delete its bookings?", "Yes. Deleting an itinerary removes its days, pricing, proposals, bookings and documents permanently."),
      ],
      ["itinerary-create-your-first-itinerary", "itinerary-build-day-cards-and-activities", "preview-and-download-pdf-documents"],
    ),
  },

  /* ───────────────────────── Pricing & Quotation ───────────────────────── */
  {
    slug: "pricing-costs-markup-taxes-and-fees",
    title: "Pricing: cost items, markup, taxes, discounts and fees",
    category: "pricing-quotation",
    summary: "Build a quote from supplier costs, apply markup and fees, set taxes and deposits, and use overrides only with a recorded reason.",
    language: "English",
    access: "PLANS",
    planIds: ALL_PLANS,
    featured: true,
    sortOrder: 1,
    videoUrl: null,
    videoTitle: null,
    body: body(
      [
        sec("Add cost items", {
          p: [
            "Open the itinerary's Pricing tab. Cost items are the building blocks of the quote — each has a Label, Category, Basis, Unit price, optional Quantity, Nights and Days, Notes and an Optional flag.",
          ],
          steps: [
            ["Add a cost item", "Complete Label (required, for example “Seronera lodge — 3 nights”), Category, Basis, Unit price (required), Quantity, Nights, Days, Notes (Supplier, reference or assumptions) and Optional, then select Add cost item."],
            ["Edit or remove", "Use Edit on a row in the Cost breakdown to change it, or remove it from the editor."],
          ],
          example: {
            title: "Cost item fields",
            lines: [
              "Label * — e.g. Seronera lodge — 3 nights",
              "Category — Accommodation, Park & conservation fees, Vehicle & fuel, Guide fees, Meals, Activities & excursions, Airport transfers, Flights & transport, Supplier costs, Insurance, Fees & levies, Other",
              "Basis — per person, per adult, per child, per room night, per vehicle day, per group, per activity, per trip or custom",
              "Unit price * · Quantity · Nights · Days",
              "Notes — Supplier, reference or assumptions",
              "Optional — excluded from the base total when ticked",
            ],
          },
        }),
        sec("Pricing rules", {
          p: [
            "The Pricing rules card controls how cost becomes selling price. The page states the model clearly: Selling = cost × (1 + markup), and margin is derived. No tax rate is assumed — you set your own or leave it at zero.",
          ],
          checklist: [
            "Markup % — applied to cost.",
            "Discount type (Percentage or Fixed amount) and Discount — applied to selling price.",
            "Tax rate % and the Prices include tax checkbox.",
            "Deposit % — used for deposit amounts on proposals and bookings.",
            "Percentage fee, Fixed fee, Per-person fee, Single supplement and Single travellers.",
            "Authorized price override — Override total and Reason *. The override replaces the pre-tax selling price; a reason is mandatory and recorded in the audit trail.",
          ],
          note: "Setting defaults (default markup %, default deposit % and tax rate) live in Settings; each itinerary can override them on its Pricing tab.",
        }),
        sec("Read the result", {
          p: [
            "As you edit, the quote summary updates: Cost breakdown, Selling price, Gross profit, Margin, Tax & rounding and the deposit figure. Cost items marked Optional are shown separately from the base total.",
          ],
          trouble: [
            ["The selling price is zero", "Add at least one cost item with a unit price. The Review before issue panel warns when there are no cost items."],
            ["An override will not save", "Provide a Reason * — overrides without a recorded reason are rejected and flagged in proposal checks."],
            ["The deposit looks wrong", "Deposit % is set per itinerary on the Pricing tab and defaults from Settings → Default deposit %."],
          ],
        }),
      ],
      [
        faq("What does the Optional checkbox do on a cost item?", "Optional items are tracked separately and are not part of the base selling total."),
        faq("Are costs and margins visible to clients?", "No. Clients never see costs, margins or internal notes — only the selling amounts in proposals and PDFs."),
      ],
      ["pricing-check-quotes-margins-deposits-and-currency", "preview-and-download-pdf-documents", "issue-proposals-and-secure-share-links"],
    ),
  },
  {
    slug: "pricing-check-quotes-margins-deposits-and-currency",
    title: "Check margins, deposits and currency before issuing",
    category: "pricing-quotation",
    summary: "Validate the numbers behind a quote — currency, margin, tax rounding, deposit and override rules — before a proposal is frozen.",
    language: "English",
    access: "PLANS",
    planIds: ALL_PLANS,
    featured: false,
    sortOrder: 2,
    videoUrl: null,
    videoTitle: null,
    body: body(
      [
        sec("Currency", {
          p: [
            "The itinerary Currency is chosen on the Overview tab and accepts USD, EUR, GBP, TZS, KES, ZAR, UGX and RWF. Currency symbols and decimals follow the code — for example TZS, KES, UGX and RWF have zero decimals.",
            "Each library item can carry its own suggested currency, but amounts added to an itinerary are quoted in the itinerary currency. The header chip “Selling …” and the Pricing tab always show the itinerary currency.",
          ],
          checklist: [
            "Confirm the itinerary currency matches the currency you will invoice the client in.",
            "Check the deposit figure in the same currency.",
            "Dashboard quoted revenue is grouped by currency; the primary currency is your company currency from Settings.",
          ],
        }),
        sec("Margin and selling price checks", {
          p: [
            "On the Pricing tab, review Cost breakdown, Selling price, Gross profit, Margin and Tax & rounding after every meaningful change. A quick sanity check: selling should equal cost plus your markup, less any discount, plus fees and tax according to your tax settings.",
          ],
          steps: [
            ["Check the cost base", "Every non-optional cost item should contribute to the cost total; confirm quantities, nights and days on group and per-room bases."],
            ["Check markup and discount", "Confirm Markup %, Discount type and Discount. Discount is applied to the selling price."],
            ["Check tax", "Confirm Tax rate % and whether Prices include tax is ticked — leaving the rate at zero means no tax is added."],
            ["Check fees and single supplement", "Percentage fee, Fixed fee, Per-person fee, Single supplement and Single travellers each affect the total."],
            ["Check the deposit", "Confirm Deposit % produces the deposit amount you expect on the proposal."],
            ["Review any override", "An Override total must carry a Reason *; the reason is stored in the audit trail."],
          ],
          trouble: [
            ["Margin looks lower than expected", "Check for a discount, fixed or per-person fee, or optional items dragging down margin."],
            ["Tax total is lower than expected", "Prices include tax means the rate is treated as already inside the price rather than added on top."],
            ["A quote differs from what I issued earlier", "Issued proposals are frozen snapshots. Later cost changes do not alter an issued version — issue a new version to quote the new price."],
          ],
        }),
      ],
      [
        faq("Which currencies can I quote in?", "USD, EUR, GBP, TZS, KES, ZAR, UGX and RWF are supported per itinerary."),
        faq("Can I override the final price?", "Yes, with an Authorized price override and a mandatory reason. The reason is recorded in the audit trail and proposal checks require it."),
      ],
      ["pricing-costs-markup-taxes-and-fees", "issue-proposals-and-secure-share-links", "preview-and-download-pdf-documents"],
    ),
  },

  /* ───────────────────── Suppliers, Library & Templates ───────────────────── */
  {
    slug: "library-reusable-items-and-supplier-contacts",
    title: "Save lodges, activities and vehicles in your Library",
    category: "suppliers-library",
    summary: "Build a reusable catalogue of destinations, accommodation, activities, vehicles, guides and experiences with supplier contacts and rates.",
    language: "English",
    access: "PLANS",
    planIds: ALL_PLANS,
    featured: false,
    sortOrder: 1,
    videoUrl: null,
    videoTitle: null,
    body: body(
      [
        sec("Add an item to your Library", {
          p: [
            "The Library page lists both public marketplace items curated by the platform and your own private items. Select + Add a library item to create your own.",
          ],
          steps: [
            ["Open Library", "Select Library in the sidebar."],
            ["Fill the item", "Enter Name * and choose Category (Destination, Accommodation, Activity, Vehicle, Guide or Experience). Add Location, Description, Image URL, Duration (minutes), Suggested price and Currency."],
            ["Record the supplier", "Fill Supplier and Supplier contact so anyone on the team knows who provides the service and how to reach them."],
            ["Add inclusions and notes", "Use Included services and Operational notes for meal plans, park fees, pickup times or booking conditions, then select Add to library."],
          ],
          example: {
            title: "Library item fields",
            lines: [
              "Name * — e.g. Seronera Tented Camp",
              "Category — Accommodation",
              "Suggested price — USD 320.00 · Currency — USD",
              "Supplier — e.g. Seronera Tented Camp Reservations",
              "Supplier contact — e.g. reservations@… / +255 …",
              "Included services — Room and meals as per contracted meal plan.",
            ],
          },
        }),
        sec("Keep items active and reuse them", {
          checklist: [
            "Each item has an Active toggle. Inactive items stay saved but are hidden from day-card selection.",
            "Public library items (curated by the platform) are read-only; your own items can be edited or removed.",
            "On a day card in the Days tab, use Add from your library to copy an item onto the day — name, category, duration, price and notes are copied.",
            "Suggested prices copy onto the activity, so keep rates current in the Library.",
          ],
        }),
        sec("Plan allowance for listings", {
          p: [
            "Your plan limits how many active library items you can publish. The Library page shows how many listings are used against your allowance.",
          ],
          example: {
            title: "Listing allowances by plan",
            lines: [
              "Starter — 3 service listings",
              "Professional — 15 service listings",
              "Business Growth — 50 service listings",
              "Enterprise — unlimited listings (as set on your Enterprise agreement)",
            ],
          },
          trouble: [
            ["You've reached the … plan limit", "Your plan's listing allowance is in use. Hide or remove another published listing first, or compare plans under Subscription → Plans."],
            ["An item does not appear in Add from your library", "Check that the item is Active. Only active items are offered on day cards."],
            ["A public item cannot be edited", "Public items are shared across the marketplace and are read-only. Create your own item to customise rate or notes."],
          ],
        }),
      ],
      [
        faq("Is the Library the same as Supplier Management?", "It covers supplier contacts and rates per item. A standalone supplier directory with its own records is not yet available — see “Supplier records: what is available today”."),
        faq("Which plans include more library items?", "Starter includes 3, Professional 15, Business Growth 50 and Enterprise unlimited listings as configured on the plan."),
      ],
      ["supplier-records-what-is-available-today", "itinerary-build-day-cards-and-activities", "templates-and-repeat-trips"],
    ),
  },
  {
    slug: "supplier-records-what-is-available-today",
    title: "Supplier records: what is available today",
    category: "suppliers-library",
    summary: "How supplier contacts and rates are stored today, and which parts of a dedicated Supplier Management module are planned but not yet available.",
    language: "English",
    access: "FREE",
    planIds: ALL_PLANS,
    featured: false,
    sortOrder: 2,
    videoUrl: null,
    videoTitle: null,
    body: body(
      [
        sec("What is available today", {
          p: [
            "Supplier information is currently captured in two places that exist in the product: your Library items and your cost items.",
          ],
          checklist: [
            "Library → Add a library item: fields Supplier and Supplier contact store who provides a lodge, activity, vehicle, guide or experience, alongside Suggested price, Currency, Included services and Operational notes. Reuse the item on day cards via Add from your library.",
            "Pricing tab → cost items: choose Category “Supplier costs” (or the specific cost category) and record the supplier or reference in Notes (“Supplier, reference or assumptions”).",
            "Template snapshots and copy-day carry these details into repeat trips.",
          ],
        }),
        sec("What is not yet available", {
          p: [
            "A dedicated Supplier Management module — standalone supplier records (lodges, hotels, camps, guides, vehicle providers) with their own contact directory, negotiated rate cards, versioned rates and cross-itinerary rate reuse independent of a library item — is planned but not yet supported in this application.",
            "There is no Suppliers page, no supplier import and no supplier portal today. Do not expect a menu item for it.",
          ],
          note: "When the Supplier Management module is released, this guide will be updated with the new screens and this notice removed.",
        }),
        sec("Recommended workaround today", {
          steps: [
            ["Create one library item per service", "Use Library → + Add a library item with the correct Category and fill Supplier, Supplier contact, Suggested price, Currency and Included services."],
            ["Record negotiated terms in Operational notes", "For example “2026 contract rate, valid Jan–Mar; free cancellation 30 days prior.”"],
            ["Use cost items for supplier-specific costs", "On each itinerary's Pricing tab use Notes to reference the quote or contract the cost came from."],
          ],
          trouble: [
            ["I need a central list of suppliers across all trips", "Use the Library filtered by category; supplier names and contacts are stored on each item. A separate supplier directory is not yet available."],
            ["A supplier changes contact details", "Update the library item in Library; future day cards will copy the new contact."],
          ],
        }),
      ],
      [
        faq("Can I track deposit deadlines per supplier?", "Not as a dedicated field today. Record them in the library item's Operational notes or the cost item Notes."),
        faq("Will my current supplier details carry over?", "Supplier contacts live on library items today; keep them filled in so they are available when richer supplier records are introduced."),
      ],
      ["library-reusable-items-and-supplier-contacts", "pricing-costs-markup-taxes-and-fees", "templates-and-repeat-trips"],
    ),
  },
  {
    slug: "templates-and-repeat-trips",
    title: "Templates and repeat trips",
    category: "suppliers-library",
    summary: "Save a proven itinerary as a template and start new trips from it — inheriting days, activities, costs, pricing rules and policies.",
    language: "English",
    access: "PLANS",
    planIds: ALL_PLANS,
    featured: false,
    sortOrder: 3,
    videoUrl: null,
    videoTitle: null,
    body: body(
      [
        sec("Save an itinerary as a template", {
          steps: [
            ["Open Templates", "Select Templates in the sidebar."],
            ["Choose the source itinerary", "Under Save an itinerary as a template pick the itinerary from the Itinerary list — the list shows title and reference."],
            ["Name the template", "Enter a Template name and an optional Description, then save."],
          ],
          p: [
            "A template captures a snapshot of the itinerary: days, activities, costs, pricing rules and policies. It is independent of the original itinerary from that point on.",
          ],
        }),
        sec("Start a new trip from a template", {
          steps: [
            ["Find the template", "Templates are shown as cards with the number of days, destinations and when it was saved."],
            ["Start an itinerary", "In the template's Start an itinerary form enter the Trip title and the new Start date, then confirm."],
            ["Review the new itinerary", "The new trip inherits the template's days and rules and gets its own reference. Adjust dates, travellers, prices and day content for the client."],
          ],
          checklist: [
            "Templates are private to your workspace.",
            "Template cards can be deleted when no longer needed — existing itineraries created from them are not affected.",
            "Check dates and pricing after creating from a template, because supplier rates change between seasons.",
          ],
          trouble: [
            ["The Itinerary list is empty in Save a template", "Create and build an itinerary first — only your existing itineraries can be saved as templates."],
            ["The new trip dates look wrong", "Start date drives the trip schedule; edit the trip dates on the Overview tab afterwards."],
          ],
        }),
      ],
      [
        faq("Does editing a template change itineraries already created from it?", "No. Starting an itinerary creates a new independent copy; later changes to either one do not affect the other."),
        faq("How many templates can I save?", "Templates are saved per workspace; the Templates page has no separate template allowance."),
      ],
      ["itinerary-create-your-first-itinerary", "library-reusable-items-and-supplier-contacts", "pricing-costs-markup-taxes-and-fees"],
    ),
  },

  /* ─────────────────────── Proposals & PDF Export ─────────────────────── */
  {
    slug: "preview-and-download-pdf-documents",
    title: "Preview a proposal and download PDF documents",
    category: "proposals-pdf",
    summary: "Use Preview proposal and Download PDF to see exactly what clients receive, and know which document types need a booking.",
    language: "English",
    access: "PLANS",
    planIds: ALL_PLANS,
    featured: false,
    sortOrder: 1,
    videoUrl: null,
    videoTitle: null,
    body: body(
      [
        sec("Preview before you send", {
          steps: [
            ["Open the itinerary", "From Itineraries, select the trip."],
            ["Select Preview proposal", "The preview opens in a new tab and renders the client-facing proposal from the itinerary's current data, branded with your company profile."],
            ["Review content", "Check days, inclusions and exclusions, pricing, terms and your hero image. Return to the builder to fix anything."],
          ],
          note: "Clients never see costs, margins or Internal notes. Cost items marked Optional are handled separately from the base total.",
        }),
        sec("Download PDF documents", {
          p: [
            "The Download PDF button in the itinerary header requests /api/pdf/itinerary/{itineraryId}, which renders the itinerary document as a PDF using the itinerary currency and your company branding. You must be signed in to download workspace PDFs.",
          ],
          steps: [
            ["Select Download PDF", "The PDF opens in a new tab and can be saved or printed from your browser or PDF viewer."],
            ["Choose other document types", "The PDF engine supports itinerary, quotation, summary, confirmation and invoice documents. Confirmation and invoice require a booking record on the itinerary."],
          ],
          example: {
            title: "Document types",
            lines: [
              "itinerary — day-by-day programme and inclusions",
              "quotation — priced quote for the client",
              "summary — condensed trip overview",
              "confirmation — requires a booking",
              "invoice — requires a booking (cancelled bookings cannot be invoiced)",
            ],
          },
        }),
        sec("Keep previews accurate", {
          checklist: [
            "Set the Hero image URL and Introduction on the Overview tab for a polished cover and opening.",
            "Complete Inclusions & policies so PDFs carry your terms.",
            "Add cost items so pricing documents are complete — the Review before issue panel warns when cost items are missing.",
            "Issued proposals are frozen snapshots; the preview tab reflects current itinerary data, so issue a new version after changes.",
          ],
          trouble: [
            ["A document will not generate", "If the response says a booking is required, create or accept a booking first from the Proposal tab or Bookings."],
            ["The PDF shows old figures", "The PDF is generated from live itinerary data. If you changed costs after issuing a proposal, the issued version stays frozen — issue the next version from the Proposal tab."],
          ],
        }),
      ],
      [
        faq("Can clients download the PDF themselves?", "The Download PDF button belongs to the signed-in workspace. Clients receive the proposal through a secure share link (see Issue proposals and secure share links)."),
        faq("Which PDF types can be generated?", "Itinerary, quotation, summary, confirmation and invoice. Confirmation and invoice need a booking record."),
      ],
      ["issue-proposals-and-secure-share-links", "itinerary-overview-route-terms-and-clients", "client-responses-and-booking-workflow"],
    ),
  },
  {
    slug: "issue-proposals-and-secure-share-links",
    title: "Issue proposals and create secure client share links",
    category: "proposals-pdf",
    summary: "Freeze a priced proposal version, create an expiring share link for the client and revoke links when needed.",
    language: "English",
    access: "PLANS",
    planIds: ALL_PLANS,
    featured: true,
    sortOrder: 2,
    videoUrl: null,
    videoTitle: null,
    body: body(
      [
        sec("Issue a proposal version", {
          p: [
            "Open the itinerary's Proposal tab. The Issue proposal card explains that issuing freezes a pricing snapshot for that version — later supplier changes will not silently alter an issued quote.",
          ],
          steps: [
            ["Resolve any listed issues", "Items under Review or the issues list on the Proposal tab must be cleared first — for example set arrival and departure dates, add at least one day, add cost items, or record an override reason."],
            ["Select Issue proposal", "The button reads Issue proposal v1, then Issue proposal v2, v3 and so on. A new version is recorded under Versions with version number, issue date, selling total and status."],
            ["Check the Versions table", "Previous versions are kept with their status so you have a full history."],
          ],
          example: {
            title: "Proposal versions table",
            lines: ["Version · Issued · Selling · Status", "v1 · 16 Dec 2026 · USD 4,850.00 · Issued"],
          },
        }),
        sec("Create a secure client link", {
          p: [
            "After a proposal is issued, the Create a secure client link form appears with the latest version selected.",
          ],
          steps: [
            ["Choose an expiry", "Expires offers In 7 days, In 14 days, In 30 days or No expiry."],
            ["Create the link", "Select the gold create button. The link is listed under Secure share links with version, created date, expiry, status and last opened time."],
            ["Send the link to your client", "The link opens the proposal on the public client page /p/{token}. Links belong to the proposal version they were created for."],
            ["Revoke when needed", "Select Revoke beside an active link to disable it immediately."],
          ],
          note: "Share links are stored hashed and are only valid while the proposal is Issued and the link has not expired or been revoked. Create a fresh link after issuing a newer version.",
        }),
        sec("Watch client activity", {
          p: [
            "The Client activity card on the Proposal tab lists client responses with the client name, feedback message and version. Share links show Last opened so you can tell whether the client has viewed the proposal.",
          ],
          trouble: [
            ["The share link page says the link is unavailable", "The link may have expired, been revoked, or a newer version was issued (older links stop working once superseded). Issue a fresh link for the latest version."],
            ["Issue proposal is disabled", "Clear the listed issues first — dates, at least one day, cost items and any override reason."],
          ],
        }),
      ],
      [
        faq("Can a client see older versions of the proposal?", "Share links belong to a specific version. When a newer version is issued, create a fresh link for it."),
        faq("Do share links expire automatically?", "Only if you choose an expiry window (7, 14 or 30 days). You can also revoke a link at any time."),
      ],
      ["preview-and-download-pdf-documents", "client-responses-and-booking-workflow", "pricing-check-quotes-margins-deposits-and-currency"],
    ),
  },
  {
    slug: "client-responses-and-booking-workflow",
    title: "Client responses and the proposal-to-booking workflow",
    category: "proposals-pdf",
    summary: "What happens when a client accepts, declines or requests changes, and how those choices become a booking.",
    language: "English",
    access: "PLANS",
    planIds: ALL_PLANS,
    featured: false,
    sortOrder: 3,
    videoUrl: null,
    videoTitle: null,
    body: body(
      [
        sec("How clients respond", {
          p: [
            "On a secure share link the client can act only while the proposal is Issued. Their response is recorded in Client activity on the Proposal tab and updates the proposal and itinerary status.",
          ],
          checklist: [
            "Accept — the proposal moves to Accepted. Depending on your workflow settings, a booking is created or the itinerary waits for you to create one.",
            "Request changes — the proposal moves to Changes requested. Revise the itinerary and pricing, then issue the next proposal version.",
            "Decline — the proposal moves to Declined and the itinerary can be returned to draft if you want to rework it.",
          ],
          note: "Status labels you will see across the app include Draft, Ready for review, Issued, Changes requested, Accepted, Declined, Booking pending, Confirmed, Completed and Cancelled.",
        }),
        sec("Workflow settings that control bookings", {
          p: ["Open Settings → Proposal & booking workflow to control three behaviours per workspace:"],
          checklist: [
            "Acceptance creates a booking — when ticked, a client acceptance creates the booking record automatically.",
            "Require recorded deposit before confirming — when ticked, a booking cannot be confirmed until at least the deposit amount is recorded as paid.",
            "Proposal validity (days) — shown to clients as the review window for issued proposals.",
          ],
        }),
        sec("Create or open the booking", {
          steps: [
            ["From the Proposal tab", "When the itinerary is Accepted or Booking pending and no booking exists yet, the Secure share links header shows Create booking record. Select it to create the booking."],
            ["Open the booking", "Once a booking exists the button becomes Open booking, linking to the booking ledger in Bookings."],
            ["Record the deposit", "On the booking page use Record a payment and mark payments as paid; see Bookings, payments and deposits."],
          ],
          trouble: [
            ["The client says they cannot respond", "Responses are only accepted while the proposal is Issued and the share link is active. Issue a fresh link for the latest version if needed."],
            ["I cannot confirm the booking", "If Require recorded deposit before confirming is ticked, record at least the deposit amount as paid first."],
            ["Acceptance did not create a booking", "If Acceptance creates a booking is off, create it yourself with Create booking record on the Proposal tab."],
          ],
        }),
      ],
      [
        faq("Does requesting changes create a new proposal automatically?", "No. You revise the itinerary and issue the next version yourself from the Proposal tab."),
        faq("Where is the deposit requirement configured?", "In Settings → Proposal & booking workflow, and individually per booking when confirming."),
      ],
      ["issue-proposals-and-secure-share-links", "bookings-payments-and-deposits", "preview-and-download-pdf-documents"],
    ),
  },

  /* ───────────────────── Dashboard & Business Settings ───────────────────── */
  {
    slug: "company-profile-branding-and-defaults",
    title: "Company profile, branding and commercial defaults",
    category: "workspace-settings",
    summary: "Update your company identity, logo and brand colour, currency, markup, deposit, tax defaults, workflow options and integration status.",
    language: "English",
    access: "PLANS",
    planIds: ALL_PLANS,
    featured: false,
    sortOrder: 1,
    videoUrl: null,
    videoTitle: null,
    body: body(
      [
        sec("Edit the company profile & defaults", {
          p: [
            "Open Settings in the sidebar. The Company profile & defaults card controls how your business appears on proposals and PDFs and the default numbers used for new itineraries.",
          ],
          checklist: [
            "Company name *, Email, Phone, Website, Logo URL and Address.",
            "Brand colour — used across proposal branding.",
            "Currency — your workspace currency; new itineraries default to it.",
            "Default markup % and Default deposit % — applied to new itineraries; each itinerary can override them on its Pricing tab.",
            "Tax rate % — your default tax rate.",
            "Standard terms text — house wording used in proposals.",
          ],
          steps: [
            ["Update the fields", "Edit the values you want to change."],
            ["Save", "Submit the form and confirm the success message. New proposals and PDFs pick up the changes immediately."],
          ],
        }),
        sec("Proposal & booking workflow", {
          p: [
            "The Proposal & booking workflow card holds Acceptance creates a booking, Require recorded deposit before confirming and Proposal validity (days). Proposal validity is shown to clients as the review window for issued proposals.",
          ],
        }),
        sec("Integrations", {
          p: [
            "The Integrations card shows which server-side integrations are configured for this deployment: Google Maps (embedded route maps), email delivery (SMTP) and Stripe payments. Values themselves are never shown in the browser — only whether each is configured.",
          ],
          note: "Changing integrations requires server environment configuration and is managed by the platform team, not from this form.",
          trouble: [
            ["My logo does not appear on a proposal", "Use a full https:// URL in Logo URL and save; check the URL loads in a browser."],
            ["Changing the default markup did not change an existing itinerary", "Defaults apply to new itineraries. Set the Markup on each existing itinerary's Pricing tab."],
          ],
        }),
      ],
      [
        faq("Where do I change my currency?", "In Settings → Company profile & defaults. Each itinerary can still choose its own currency on the Overview tab."),
        faq("Can I see integration secrets here?", "No. Only configured / not configured status is shown; secrets stay on the server."),
      ],
      ["subscription-billing-and-verification", "dashboard-figures-and-analytics", "team-and-staff-accounts"],
    ),
  },
  {
    slug: "team-and-staff-accounts",
    title: "Team and staff accounts",
    category: "workspace-settings",
    summary: "Give teammates their own sign-in to your workspace and understand how staff seats count toward your plan.",
    language: "English",
    access: "PLANS",
    planIds: PAID_PLANS,
    featured: true,
    sortOrder: 2,
    videoUrl: null,
    videoTitle: null,
    body: body(
      [
        sec("Staff seats by plan", {
          p: [
            "Every person with a sign-in to your workspace counts toward your plan's staff allowance. The Team page shows Staff allowance, used seats and your current plan.",
          ],
          example: {
            title: "Staff accounts by plan",
            lines: [
              "Starter — 1 staff account (the owner). Team accounts are not included.",
              "Professional — 3 staff accounts",
              "Business Growth — 10 staff accounts",
              "Enterprise — unlimited staff accounts (as set on your Enterprise agreement)",
            ],
          },
          note: "On Starter the Team page shows that all staff seats are in use and adding teammates requires a plan with more seats (Subscription → Plans).",
        }),
        sec("Add a team member", {
          steps: [
            ["Open Team", "Select Team in the sidebar."],
            ["Complete Add a team member", "Enter Full name, Work email and a Temporary password of at least 8 characters."],
            ["Select Add staff account", "The person appears under People with access. Share the temporary password securely — they use it to sign in at /login."],
          ],
          checklist: [
            "Staff accounts belong to your workspace; they are not separate companies.",
            "You can remove a staff member at any time from People with access.",
            "The owner account cannot be removed from the Team page.",
          ],
        }),
        sec("Remove a team member", {
          steps: [
            ["Find the person", "Locate them under People with access."],
            ["Select the remove icon", "Confirm the removal. Their access to the workspace ends immediately."],
          ],
          trouble: [
            ["All staff seats are in use", "Your plan's staff allowance is full. Remove a teammate or upgrade your plan under Subscription → Plans."],
            ["A teammate cannot sign in", "Check they are using the exact Work email and the password you set, at /login."],
            ["I need to change a teammate's password", "Self-service password change for staff is not yet available — contact support for help."],
          ],
        }),
      ],
      [
        faq("Does the owner count as a staff account?", "Yes. Starter's single staff account is the owner, so Team accounts are available on Professional, Business Growth and Enterprise."),
        faq("Can two people share one login?", "Technically yes, but staff accounts exist so each person has their own sign-in and can be removed individually."),
      ],
      ["company-profile-branding-and-defaults", "subscription-billing-and-verification", "create-your-account-and-sign-in"],
    ),
  },
  {
    slug: "subscription-billing-and-verification",
    title: "Manage your subscription, invoices and verification",
    category: "workspace-settings",
    summary: "Understand your current plan, allowances, billing history, receipts, verification documents and how payments activate a plan.",
    language: "English",
    access: "FREE",
    planIds: ALL_PLANS,
    featured: false,
    sortOrder: 3,
    videoUrl: null,
    videoTitle: null,
    body: body(
      [
        sec("The Subscription page", {
          p: [
            "Open Subscription in the sidebar. The page shows Current plan, Billing, Category, Plan price, Usage & allowances, Trust & verification, Quick links and Billing history.",
          ],
          checklist: [
            "Current plan — plan name, status badge (Active, Expiring soon, Cancels at period end, Expired, Suspended, Cancelled) and period end.",
            "Usage & allowances — service listings, staff accounts, featured placements and analytics level for your plan.",
            "Trust & verification — Business verification status and a link to manage documents.",
            "Billing history — orders and invoices, with a Receipt PDF link once an invoice is paid.",
          ],
        }),
        sec("Plans, payments and activation", {
          steps: [
            ["Compare plans", "Open Subscription → Plans to compare Starter, Professional, Business Growth and Enterprise, including category-specific pricing and limits."],
            ["Choose a billing cycle", "Monthly or Annual terms are shown where configured for your category."],
            ["Pay using an available method", "Only payment methods configured for this deployment are offered: Card payment (Stripe Checkout) when Stripe is configured, and Bank transfer when bank details are configured."],
            ["Wait for server-side confirmation", "Card payments activate automatically once Stripe confirms the payment. Bank transfers activate only after our team verifies the payment against the order reference."],
          ],
          example: {
            title: "Order statuses you may see",
            lines: [
              "Awaiting payment · Verification in progress · Paid · Payment failed · Cancelled · Expired",
            ],
          },
          note: "A plan is never activated by a browser message or a manually supplied status — every activation passes through server-side verification. Subscriptions are prepaid for the chosen period and do not renew automatically.",
        }),
        sec("Cancel, resume and verification", {
          checklist: [
            "Cancel via the plan card: the subscription shows Cancels at period end and remains usable until the period ends.",
            "Resume a cancelling subscription before the period ends to keep it active.",
            "Expired or cancelled subscriptions fall back to Starter allowances instead of locking your workspace.",
            "Business verification documents are managed at Subscription → Business verification, with required documents determined by your provider category (PDF, JPG or PNG up to 5 MB).",
          ],
          trouble: [
            ["My bank transfer is still not active", "Bank transfers are activated when the team verifies the payment. Keep your order reference as the payment reference and check the order status."],
            ["No card option is shown", "Card payment appears only when Stripe is configured for this deployment. Use the other listed method or contact support."],
            ["A receipt is not available", "Receipts are generated once the invoice is Paid."],
          ],
        }),
      ],
      [
        faq("Do subscriptions renew automatically?", "No. Subscriptions are prepaid for the period chosen and do not renew automatically."),
        faq("What happens when my subscription expires?", "The workspace falls back to Starter allowances (3 listings, 1 staff account) and premium Help & Training guides that require your plan become unavailable until you renew."),
      ],
      ["complete-onboarding-and-verification", "company-profile-branding-and-defaults", "team-and-staff-accounts"],
    ),
  },
  {
    slug: "dashboard-figures-and-analytics",
    title: "Understand your dashboard figures",
    category: "workspace-settings",
    summary: "What each figure on the dashboard means, how it is calculated from live workspace data, and which reporting features are not yet available.",
    language: "English",
    access: "PLANS",
    planIds: ALL_PLANS,
    featured: false,
    sortOrder: 4,
    videoUrl: null,
    videoTitle: null,
    body: body(
      [
        sec("What the dashboard shows", {
          p: [
            "The dashboard reads every figure live from your workspace — nothing is pre-filled with sample statistics. When there are no itineraries yet, an empty state points you to Create your first itinerary.",
          ],
          checklist: [
            "Total itineraries and Draft itineraries (hint: Not yet issued to clients).",
            "Proposals sent — itineraries with issued proposals.",
            "Client-approved — latest proposal version accepted.",
            "Confirmed bookings — bookings with status Confirmed or Completed.",
            "Quoted revenue — latest issued proposals totalled in your primary currency; quotes in other currencies are listed alongside (hint: Plus quotes in …).",
            "Pending payments — DUE payments on active bookings, with the hint Payments due on bookings.",
            "Booking conversion — Confirmed bookings ÷ itineraries with issued proposals, shown as a percentage.",
            "Recently edited, Upcoming departures and Payment reminders panels, plus the quick actions Create itinerary, Create quotation, Manage clients and Manage templates.",
          ],
          note: "Because figures are live, they change as soon as you issue proposals, receive client responses or record payments.",
        }),
        sec("Analytics levels and reporting", {
          p: [
            "Plans describe an analytics level — Workspace overview (Starter), Standard analytics (Professional), Advanced analytics (Business Growth) and Custom reporting (Enterprise).",
            "Today the workspace analytics screen is the Dashboard described above. Dedicated reporting screens, custom report builders and scheduled report exports are not yet available in this application.",
          ],
        }),
        sec("Keep your figures accurate", {
          steps: [
            ["Issue proposals", "Quoted revenue counts the latest proposal version on each itinerary when that version is Issued, Changes requested or Accepted."],
            ["Keep itineraries on real dates", "Upcoming departures lists itineraries starting today or later whose status is Issued, Changes requested, Accepted, Booking pending or Confirmed."],
            ["Record payments on bookings", "Pending payments and Payment reminders come from DUE payments on Pending or Confirmed bookings."],
          ],
          trouble: [
            ["A trip is missing from Upcoming departures", "Check its start date is today or later and its status is Issued, Changes requested, Accepted, Booking pending or Confirmed."],
            ["Quoted revenue does not include a currency", "Quoted revenue is totalled in your primary currency (from Settings); quotes in other currencies are listed in the hint beside the figure."],
          ],
        }),
      ],
      [
        faq("Can I export a report from the dashboard?", "Not yet. Dedicated reporting and exports are not built; PDF documents for individual itineraries, quotations, confirmations and invoices are available from each itinerary."),
        faq("Why is my quoted revenue split by currency?", "Totals are never converted between currencies automatically; each currency is summed separately."),
      ],
      ["company-profile-branding-and-defaults", "bookings-payments-and-deposits", "issue-proposals-and-secure-share-links"],
    ),
  },

  /* ───────────────────────── Bookings & Payments ───────────────────────── */
  {
    slug: "bookings-payments-and-deposits",
    title: "Bookings, payments and deposits",
    category: "bookings-payments",
    summary: "Track bookings from acceptance to completion and keep a clean payment ledger of deposits, instalments and balances.",
    language: "English",
    access: "PLANS",
    planIds: ALL_PLANS,
    featured: false,
    sortOrder: 1,
    videoUrl: null,
    videoTitle: null,
    body: body(
      [
        sec("Find and open a booking", {
          p: [
            "Select Bookings in the sidebar to see bookings created from accepted proposals. Filter by status (Pending, Confirmed, Completed, Cancelled) or search by itinerary title, reference or client name.",
            "If a client acceptance did not create a booking automatically, open the itinerary's Proposal tab and select Create booking record when the itinerary is Accepted or Booking pending.",
          ],
        }),
        sec("Record payments in the ledger", {
          steps: [
            ["Open the booking", "Select a booking from the list to open its detail page."],
            ["Record a payment", "In Record a payment enter Amount *, Method, Due date, Reference (Bank ref / receipt no.) and Notes (Deposit, balance, instalment…) and save."],
            ["Mark a payment as paid", "In the Payment ledger use the action beside a DUE payment to mark it paid. The Paid and Balance figures update."],
            ["Remove a mistake", "Use the delete action beside a ledger entry to remove an incorrect record."],
          ],
          example: {
            title: "Payment ledger columns",
            lines: ["Amount · Method · Status · Due / paid · Reference · Actions"],
          },
          note: "The top of the booking shows Trip total, Paid, Balance and Deposit so you always know how much has been collected.",
        }),
        sec("Confirm, complete or cancel a booking", {
          checklist: [
            "Confirm — if Require recorded deposit before confirming is ticked in Settings → Proposal & booking workflow, the booking can be confirmed only once at least the deposit amount is recorded as paid.",
            "Complete — mark the trip complete once the traveller has returned; records remain available for reference.",
            "Cancel — provides a Cancellation reason field (required) and the cancellation reason is shown on the booking.",
            "Trip details — travellers, departure, return, currency, created and confirmed dates are listed below the ledger.",
          ],
          trouble: [
            ["The confirm button says a deposit is needed", "Record a payment for at least the deposit amount and mark it paid, or adjust the workflow setting in Settings."],
            ["The balance is not zero after the final payment", "Check the ledger for payments still in DUE status and mark them paid."],
            ["I need a confirmation or invoice PDF", "Open the itinerary and use Download PDF for the confirmation or invoice document type — a booking must exist first."],
          ],
        }),
      ],
      [
        faq("Where does the deposit amount come from?", "From the itinerary's Deposit % on the Pricing tab, captured on the booking when it is created."),
        faq("Can I record a payment before it clears?", "Yes — record it as due, then mark it paid when the funds arrive."),
      ],
      ["client-responses-and-booking-workflow", "dashboard-figures-and-analytics", "preview-and-download-pdf-documents"],
    ),
  },
];

/** A guide seed must never contain a null FAQ — strip placeholders defensively. */
for (const guide of DEFAULT_HELP_GUIDES) {
  guide.body.faqs = guide.body.faqs.filter(
    (entry): entry is HelpGuideFaq => Boolean(entry && entry.question && entry.answer),
  );
}
