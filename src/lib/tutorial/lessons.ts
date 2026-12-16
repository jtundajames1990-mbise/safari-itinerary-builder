/**
 * The 45 default lessons for the Tutorials & Learning Center.
 *
 * Every step below was written against the routes, tabs and button labels that
 * actually exist in this application. Where the product does not have the
 * capability yet (a dedicated duplicate-itinerary button, pickup/drop-off
 * fields, a layout builder) the lesson says so plainly and teaches the supported
 * route instead — no invented screens, no placeholder videos.
 */
import type { TutorialCategoryId, TutorialLevelId } from "./catalog";

export interface LessonSeed {
  slug: string;
  title: string;
  summary: string;
  category: TutorialCategoryId;
  level: TutorialLevelId;
  minutes: number;
  featured?: boolean;
  /** [in-app path, button-style label] for the "open the feature" link. */
  app?: [string, string];
  objectives: string[];
  steps: [string, string][];
  checklist: string[];
  tips?: string[];
  mistakes?: [string, string][];
  related?: string[];
}

export const LESSON_SEQUENCE_STEP = 10;

export const TUTORIAL_LESSONS: LessonSeed[] = [
  /* ─────────────────────── A. Getting started ─────────────────────── */
  {
    slug: "introduction-to-the-safari-itinerary-builder",
    title: "Introduction to the Safari Itinerary Builder",
    summary:
      "What the platform does end to end: build a trip day by day, price it properly, present a branded proposal and track the booking.",
    category: "getting-started",
    level: "BEGINNER",
    minutes: 7,
    featured: true,
    app: ["/dashboard", "Open your dashboard"],
    objectives: [
      "Explain the four stages of a trip in the platform: build, price, present, book.",
      "Know which page in the sidebar handles each stage.",
      "Decide the first three lessons to finish before your first live quote.",
    ],
    steps: [
      [
        "Start from the dashboard",
        "Your dashboard shows itineraries, proposals sent, client-approved trips, confirmed bookings, quoted revenue and pending payments in one grid.",
      ],
      [
        "Build the trip",
        "Itineraries is the working page: days, activities, accommodation, transport, meals and notes live on the day cards.",
      ],
      [
        "Price and present",
        "The Pricing tab of an itinerary holds cost items and pricing rules; the Proposal tab turns the trip into a client document.",
      ],
      [
        "Book and follow up",
        "Once a client accepts, create the booking record from the itinerary and record deposits and balances in Bookings.",
      ],
      [
        "Learn more when needed",
        "Help & Training Center holds written guides for every area, and Tutorials holds the short videos.",
      ],
    ],
    checklist: [
      "I can reach Itineraries, Clients, Library, Templates, Bookings, Subscription, Team and Settings.",
      "I know the difference between an itinerary, a proposal and a booking.",
      "I know where to find a written guide if I get stuck.",
    ],
    tips: [
      "Work one trip all the way through as a test before you quote a real client.",
      "Prices, dates and inclusions in the platform are the record — keep your notes here, not in a spreadsheet.",
    ],
    mistakes: [
      [
        "Jumping straight to PDF export",
        "A PDF is generated from the itinerary data, so anything missing in the days or pricing will be missing in the document too.",
      ],
      [
        "Skipping the settings defaults",
        "Without your default markup, tax and deposit percentages set in Settings, you retype them on every trip.",
      ],
    ],
    related: [
      "how-to-log-in-and-find-your-way",
      "understanding-the-dashboard-and-menus",
      "create-your-first-safari-itinerary",
    ],
  },
  {
    slug: "how-to-log-in-and-find-your-way",
    title: "How to log in and navigate the dashboard",
    summary: "Signing in, reaching the right workspace and using the sidebar to move between the eight working areas.",
    category: "getting-started",
    level: "BEGINNER",
    minutes: 5,
    app: ["/login", "Go to the sign-in page"],
    objectives: [
      "Sign in to your workspace and sign out safely on a shared computer.",
      "Use the sidebar to move between itineraries, clients, bookings and settings.",
      "Start a new itinerary from the highlighted button.",
    ],
    steps: [
      ["Open the sign-in page", "Enter the email address on your operator account and your password, then press Sign in."],
      [
        "Land on the dashboard",
        "You arrive at the partner dashboard, which opens with your key figures and recently edited itineraries.",
      ],
      [
        "Use the sidebar",
        "Dashboard, Itineraries, Clients, Library, Templates, Bookings, Subscription, Team, Settings and Help & Training Center are all one click away.",
      ],
      [
        "Create your first record",
        "Press Create itinerary (also repeated as a quick action on the dashboard) to open the three-step trip brief.",
      ],
      [
        "Sign out",
        "Use Sign out at the bottom of the sidebar when you finish on a shared machine.",
      ],
    ],
    checklist: [
      "I can sign in without help.",
      "I can name the page that holds my client list.",
      "I sign out on shared computers.",
    ],
    tips: [
      "Sessions last seven days, so you are not asked for a password on every visit on your own device.",
      "If you are responsible for more than one brand, remember each operator account has its own data.",
    ],
    mistakes: [
      [
        "Losing your place mid-edit",
        "Saving happens when you press the save button on a form — leaving the page before that discards unsaved fields.",
      ],
      [
        "Using the wrong workspace",
        "If a colleague built the trip, you need an account in the same operator workspace to see it.",
      ],
    ],
    related: ["understanding-the-dashboard-and-menus", "configure-your-company-profile"],
  },
  {
    slug: "understanding-the-dashboard-and-menus",
    title: "Understanding the main dashboard and menus",
    summary: "Read the figures that matter, use quick actions and understand what each sidebar menu actually contains.",
    category: "getting-started",
    level: "BEGINNER",
    minutes: 6,
    app: ["/dashboard", "Open the dashboard"],
    objectives: [
      "Interpret the eight dashboard figures and the three panels below them.",
      "Choose the right menu for clients, reusable services, templates and payments.",
      "Use the four quick actions to start common jobs.",
    ],
    steps: [
      [
        "Read the figures",
        "Total itineraries, Draft itineraries, Proposals sent, Client-approved, Confirmed bookings, Quoted revenue, Pending payments and Booking conversion.",
      ],
      [
        "Check the panels",
        "Recently edited shows your live work, Upcoming departures shows trips with a near travel date and Payment reminders lists balances to collect.",
      ],
      [
        "Use quick actions",
        "Create itinerary, Create quotation, Manage clients and Manage templates jump straight into the four most common jobs.",
      ],
      [
        "Know the menus",
        "Itineraries holds trips; Clients holds people; Library holds reusable services; Templates holds finished trip skeletons; Bookings holds confirmed travel and payments.",
      ],
      [
        "Keep housekeeping here",
        "Subscription shows your plan and invoices, Team manages staff logins, Settings holds company details and pricing defaults.",
      ],
    ],
    checklist: [
      "I know where to look for a trip I edited last week.",
      "I check Payment reminders at least weekly.",
      "I know which menu shows my plan and invoices.",
    ],
    tips: [
      "Booking conversion tells you whether your quotes are landing — a low number is usually an inclusions or pricing problem, not a design problem.",
      "Filters on the Itineraries page (search, status, sort) are faster than scrolling.",
    ],
    mistakes: [
      [
        "Reading Quoted revenue as confirmed income",
        "It counts proposals; money you can bank appears in Bookings and its payments.",
      ],
      [
        "Judging a figure while work is still open",
        "The dashboard refreshes when you load the page, and the builder only stores changes when you press a save button - save first, then read the numbers.",
      ],
    ],
    related: ["configure-your-company-profile", "create-your-first-safari-itinerary"],
  },
  {
    slug: "configure-your-company-profile",
    title: "How to configure your company profile",
    summary:
      "Set the company name, contacts, currency, default markup, deposit and tax rates and standard terms that appear on your documents.",
    category: "getting-started",
    level: "BEGINNER",
    minutes: 8,
    featured: true,
    app: ["/settings", "Open business settings"],
    objectives: [
      "Complete the business profile form so documents look like your company.",
      "Set pricing defaults once instead of per itinerary.",
      "Confirm proposal validity so quotes expire on your terms.",
    ],
    steps: [
      [
        "Open Settings",
        "The business profile form is the first block: company name (required), email, phone, website, address and currency.",
      ],
      [
        "Set your pricing defaults",
        "Enter default markup %, default deposit %, tax rate % and tick Prices include tax if your published prices are tax-inclusive.",
      ],
      [
        "Add brand colour",
        "Your brand colour is used in document accents, so pick the hex code from your brand kit.",
      ],
      [
        "Write standard terms",
        "The standard terms text appears with your proposals — cover payment schedule, cancellation and what is excluded.",
      ],
      [
        "Save and check the workflow block",
        "Press Save on the profile form, then set Proposal validity (days) in the second form and save it as well.",
      ],
      [
        "Verify with a document",
        "Open any itinerary's Proposal tab and download the PDF to see the details you just set.",
      ],
    ],
    checklist: [
      "Company name, email, phone and currency are correct.",
      "Default markup, deposit and tax rates match my price list.",
      "Standard terms mention payment schedule and cancellation.",
      "Proposal validity reflects how long I hold rates.",
    ],
    tips: [
      "Currency here is the default for new itineraries; you can still change it per trip in the Overview tab.",
      "The Integrations panel on the same page tells you whether Google Maps, email and card payments are configured for your workspace.",
    ],
    mistakes: [
      [
        "Saving only the first form",
        "Business profile and workflow settings are two separate forms, each with its own save button.",
      ],
      [
        "Leaving Prices include tax unticked by mistake",
        "The tax line in your PDF changes meaning — decide once, with your accountant, whether quoted prices are gross or net.",
      ],
    ],
    related: ["update-your-logo-contacts-and-company-details", "set-per-person-and-group-pricing"],
  },
  {
    slug: "update-your-logo-contacts-and-company-details",
    title: "How to update your business logo, contacts and company information",
    summary:
      "Change the logo, contact details and address that appear on itineraries and quotations, including the hosted-image URL your logo needs.",
    category: "getting-started",
    level: "BEGINNER",
    minutes: 6,
    app: ["/settings", "Open business settings"],
    objectives: [
      "Point your logo field at a public image your company controls.",
      "Keep contacts and address consistent with what you print on proposals.",
      "Know which uploads the platform stores itself and which are URLs.",
    ],
    steps: [
      [
        "Open Settings",
        "The Logo URL field sits under the company name, email, phone and website fields.",
      ],
      [
        "Use a public image address",
        "Paste the full https:// address of your logo file. In Settings, branding images are referenced by URL rather than uploaded.",
      ],
      [
        "Upload during onboarding when you need storage",
        "The onboarding and verification flow does accept file uploads for your logo, cover and documents — use it if you do not already host a logo file.",
      ],
      [
        "Update contacts and address",
        "Keep email, phone and address identical to your bank and licensing details; they appear in document headers and footers.",
      ],
      [
        "Save and re-download a PDF",
        "Save the form, then download a proposal PDF to confirm the logo renders. If it does not load, the image URL is not publicly reachable.",
      ],
    ],
    checklist: [
      "Logo URL opens directly in a private browser window (no login wall).",
      "Email, phone, website and address are current.",
      "Branding shows correctly on a freshly downloaded PDF.",
    ],
    tips: [
      "A square or wide logo under about 300 KB renders crisply and keeps PDF files small.",
      "If your image host blocks hotlinking, the logo silently disappears from exports — test with a client's browser, not only yours.",
    ],
    mistakes: [
      [
        "Pasting a Google Drive sharing page",
        "A Drive page link is HTML, not an image; use the direct file link instead.",
      ],
      [
        "Uploading a HEIC from a phone",
        "Convert to PNG, JPG or WebP first so every browser and PDF renderer can display it.",
      ],
    ],
    related: ["configure-your-company-profile", "add-your-company-branding"],
  },

  /* ─────────────────── B. Creating safari itineraries ─────────────────── */
  {
    slug: "create-your-first-safari-itinerary",
    title: "How to create a new safari itinerary",
    summary:
      "Use the three-step trip brief to create an itinerary, then review the day cards the platform generates from your travel dates.",
    category: "creating-itineraries",
    level: "BEGINNER",
    minutes: 9,
    featured: true,
    app: ["/itineraries/new", "Start a new itinerary"],
    objectives: [
      "Complete the trip brief: brief, travellers and style.",
      "Understand what the platform creates automatically once you save.",
      "Find the new itinerary in your list and continue in the builder.",
    ],
    steps: [
      [
        "Press Create itinerary",
        "From the dashboard quick actions or the Itineraries page — both open the trip brief.",
      ],
      [
        "Fill the trip brief",
        "Give the trip a working title, arrival and departure dates and the country or countries you will cover.",
      ],
      [
        "Add travellers",
        "Enter adults and children, plus child ages where you have them; these numbers drive per-person pricing later.",
      ],
      [
        "Choose style",
        "Select travel style (and language where asked) so the day cards and proposal start in the right tone.",
      ],
      [
        "Create the itinerary",
        "Press Create itinerary. The builder opens with one day card per night from your arrival and departure dates.",
      ],
      [
        "Return to it later",
        "Itineraries → search by title, filter by status, sort by Recently edited or Travel date.",
      ],
    ],
    checklist: [
      "Title names the client and trip (e.g. Okafor 8-day Northern Circuit).",
      "Arrival and departure dates are correct — day count depends on them.",
      "Adult and child counts match the enquiry email.",
    ],
    tips: [
      "Change the dates later in the Overview tab; the day list follows the trip length.",
      "Use the client's name in the title so search finds the trip months later.",
    ],
    mistakes: [
      [
        "Departure before arrival",
        "The form rejects it with a validation message: departure date cannot be before arrival.",
      ],
      [
        "Child ages outside 0-17",
        "Ages must be 0-17; put adults as adults even if the child is tall.",
      ],
    ],
    related: ["enter-client-details", "organise-a-multi-day-safari"],
  },
  {
    slug: "enter-client-details",
    title: "How to enter client details",
    summary:
      "Attach an existing client or create a new one from the itinerary, and keep contact records clean for follow-up.",
    category: "creating-itineraries",
    level: "BEGINNER",
    minutes: 6,
    app: ["/clients", "Open the client list"],
    objectives: [
      "Link a trip to a client record so searches and bookings stay connected.",
      "Create a client record from inside an itinerary without losing your place.",
      "Keep email and phone accurate for sharing and follow-up.",
    ],
    steps: [
      [
        "Open the Overview tab",
        "The client block sits beside the trip title and dates in the builder's Overview tab.",
      ],
      [
        "Pick an existing client",
        "Select from the Client field. Everything already stored for that client carries into the trip.",
      ],
      [
        "Or create a new client",
        "Use the New client fields for name, email, adults and children and save the trip details — the record is created with the itinerary.",
      ],
      [
        "Manage the master record",
        "Clients → Add a client holds Name (required), Email, Phone, Country and Notes; search covers name, email or phone.",
      ],
      [
        "Save trip details",
        "Press Save trip details so the link between itinerary and client is stored.",
      ],
    ],
    checklist: [
      "Client is linked, not typed free-text only.",
      "Email address is the one the client actually reads.",
      "Notes capture dietary needs, mobility, passport details or referral source.",
    ],
    tips: [
      "One client record per booking party avoids two contacts with the same phone number.",
      "Client notes are internal — they never appear in the client's proposal PDF.",
    ],
    mistakes: [
      [
        "Duplicate client records",
        "Search by email before adding; a second record splits your history and payment reminders.",
      ],
      [
        "Forgetting to save after typing",
        "The Overview form saves on its own button, separate from day cards.",
      ],
    ],
    related: ["save-and-retrieve-client-itineraries", "create-your-first-safari-itinerary"],
  },
  {
    slug: "choose-destinations-and-national-parks",
    title: "How to choose destinations and national parks",
    summary:
      "Set regions from the built-in destination list, name the parks per day and record park visits so fees are not forgotten.",
    category: "creating-itineraries",
    level: "BEGINNER",
    minutes: 7,
    app: ["/itineraries", "Pick an itinerary"],
    objectives: [
      "Use the suggested regions instead of typing free text inconsistently.",
      "Record which parks each day visits so park fees can be priced.",
      "Keep destination naming consistent between days, route and proposal.",
    ],
    steps: [
      [
        "Add country and regions on Overview",
        "The Regions field suggests entries from the built-in Tanzania and other African destination catalogs as you type.",
      ],
      [
        "Name each day's destination",
        "On each day card, Destination is free text — write the park or area, e.g. Serengeti (Seronera).",
      ],
      [
        "Record park visits",
        "Use the Park visits field on the day to list gates or conservancies entered that day.",
      ],
      [
        "Keep it consistent",
        "The same spelling across days flows into the route view and the client-facing day-by-day text.",
      ],
      [
        "Add reusable services",
        "Library → + Add a library item stores recurring parks, activities or lodges with an image URL so you reuse them.",
      ],
    ],
    checklist: [
      "Every day has a destination or is intentionally a travel day.",
      "Park visits are listed on days that enter a park.",
      "Regions on Overview cover the whole circuit.",
    ],
    tips: [
      "Suggested regions are helpers, not a closed list — a private concession name typed on the day card is fine.",
      "Park fees are usually per person per day, which is the cleanest basis to price them on the Pricing tab.",
    ],
    mistakes: [
      [
        "Assuming a parks database exists",
        "The platform has suggested region names, not a park directory with fees — you enter the fee as a cost item.",
      ],
      [
        "Inconsistent spelling",
        "Serengeti / Serengeti NP / Southern Serengeti across days makes the route map and proposal look careless.",
      ],
    ],
    related: ["add-activities-and-experiences", "calculate-safari-package-costs"],
  },
  {
    slug: "organise-a-multi-day-safari",
    title: "How to organize a multi-day safari",
    summary:
      "Add, reorder, duplicate and delete day cards, and use Copy to end to extend an existing circuit without retyping.",
    category: "creating-itineraries",
    level: "BEGINNER",
    minutes: 8,
    app: ["/itineraries", "Pick an itinerary"],
    objectives: [
      "Build the shape of the trip with the Days tab.",
      "Reorder days safely when an itinerary changes.",
      "Reuse a day or a block of days with Duplicate and Copy to end.",
    ],
    steps: [
      [
        "Open the Days tab",
        "The builder shows one card per day, numbered, with destination, route and daily description.",
      ],
      [
        "Add a day",
        "Press + Add day (or + Add another day at the end of the list) when the trip is longer than the dates suggested.",
      ],
      [
        "Reorder",
        "Use the up and down arrows on a day card to move it; the numbering follows the new order.",
      ],
      [
        "Duplicate a day",
        "Press Duplicate on a day card to clone its content, then edit the copy — ideal for two similar lodge nights.",
      ],
      [
        "Copy to end",
        "Copy to end repeats a day at the close of the trip, which is how most departure days are built.",
      ],
      [
        "Save each day",
        "Press Save day after editing; Delete removes a day that is no longer part of the route.",
      ],
    ],
    checklist: [
      "Day count matches nights between arrival and departure.",
      "Driving hours are realistic between consecutive destinations.",
      "Each day has a title a client would understand.",
    ],
    tips: [
      "Write the driving distance (km) and duration (min) fields while the route is fresh — they feed the route view.",
      "Start/End time on a day card is where you record flight or transfer windows.",
    ],
    mistakes: [
      [
        "Deleting a day that carries cost items",
        "Check the Pricing tab afterwards; costs attached to a removed day need re-entering.",
      ],
      [
        "Editing then navigating away",
        "There is no autosave — an unsaved day card loses its edits.",
      ],
    ],
    related: ["add-activities-and-experiences", "edit-save-and-reuse-itineraries"],
  },
  {
    slug: "add-activities-and-experiences",
    title: "How to add activities and experiences",
    summary:
      "Attach game drives, walks, cultural visits and optional extras to the right day, either typed in or pulled from your library.",
    category: "creating-itineraries",
    level: "BEGINNER",
    minutes: 7,
    app: ["/library", "Open the library"],
    objectives: [
      "Add activities to a day and remove them when plans change.",
      "Reuse standard activities from the Library instead of retyping.",
      "Separate what is included from optional activities in the client's mind.",
    ],
    steps: [
      [
        "Open the day card",
        "Press Edit on the day in the Days tab to expand it.",
      ],
      [
        "Add an activity",
        "Press Add activity and name the experience (e.g. Ngorongoro crater floor drive).",
      ],
      [
        "Add from library",
        "Press Add from library to attach a saved item with its description and image URL already filled in.",
      ],
      [
        "Flag optional extras",
        "Put things the client may add later in the Optional activities field so they are not quoted as included.",
      ],
      [
        "Remove what falls away",
        "Press Remove on the activity line; save the day to store the change.",
      ],
    ],
    checklist: [
      "Every activity is on the correct day.",
      "Optional extras are not in the included list.",
      "Activities that cost money also appear as cost items on the Pricing tab.",
    ],
    tips: [
      "Build a library of the 15-20 activities you sell most; it turns itinerary building into assembly.",
      "Name activities the way clients search for them: hot air balloon, not VGF-04.",
    ],
    mistakes: [
      [
        "Listing an activity with no cost",
        "The client sees it included while you are paying for it — add the cost item in the same sitting.",
      ],
      [
        "Duplicating an activity across days by hand",
        "Duplicate the day instead, then adjust.",
      ],
    ],
    related: ["choose-destinations-and-national-parks", "build-templates-and-library-items-for-reuse"],
  },
  {
    slug: "configure-accommodation-for-each-day",
    title: "How to configure accommodation for each day",
    summary:
      "Record lodge or camp names, room types, meal plans and the meals included, so the stay and the price agree.",
    category: "creating-itineraries",
    level: "INTERMEDIATE",
    minutes: 8,
    app: ["/itineraries", "Pick an itinerary"],
    objectives: [
      "Fill accommodation and room type on every overnight day.",
      "State the meal plan consistently with what you actually pay the property.",
      "Price accommodation on the right basis (room night or per person).",
    ],
    steps: [
      [
        "Edit the overnight day",
        "In the Days tab, open the day where the client sleeps.",
      ],
      [
        "Name the property",
        "Type the lodge or camp in the Accommodation field and the Room type (twin, double, family, tented).",
      ],
      [
        "Set the meal plan",
        "Choose the Meal plan (B&B, half board, full board, all inclusive) and tick the Meals included boxes: breakfast, lunch, dinner, packed lunch.",
      ],
      [
        "Describe the stay",
        "Put the selling detail in the daily description — view, fire pit, private deck — because that is what the client reads.",
      ],
      [
        "Price it",
        "On the Pricing tab, add a cost item per property night with basis per room-night or per person as your rate sheet requires.",
      ],
    ],
    checklist: [
      "Every night has a named property and room type.",
      "Meal plan matches the nights before and after (no accidental double meals).",
      "Accommodation cost items cover all nights.",
    ],
    tips: [
      "Record single supplement percentages here rather than in a note — the Pricing tab has a dedicated single supplement field.",
      "If a property is on request, say so in the day description, not in the client's proposal text.",
    ],
    mistakes: [
      [
        "Room type not matching party size",
        "Two adults plus two children usually needs a family room or two twins; check the traveller counts on Overview.",
      ],
      [
        "Meal plan copied from the rate sheet without checking",
        "Full board in the park includes park dinner; a B&B night outside the park does not.",
      ],
    ],
    related: ["enter-accommodation-and-activity-prices", "add-meals-inclusions-exclusions-and-notes"],
  },
  {
    slug: "add-transport-and-safari-vehicle-information",
    title: "How to add transport and safari vehicle information",
    summary:
      "Describe the vehicle, guide and driving legs for each day, and price vehicle days, flights and transfers as cost items.",
    category: "creating-itineraries",
    level: "INTERMEDIATE",
    minutes: 8,
    app: ["/itineraries", "Pick an itinerary"],
    objectives: [
      "Tell the client what they will ride in and who drives them.",
      "Record driving distance and duration per day.",
      "Price 4x4 use, domestic flights and transfers on the correct bases.",
    ],
    steps: [
      [
        "Fill the Vehicle field",
        "On each day card, describe the vehicle: 4x4 land cruiser with pop-up roof, seating and window promises.",
      ],
      [
        "Name the guide",
        "Use Guide / tour leader for the driver-guide assigned to that day.",
      ],
      [
        "Record the leg",
        "Driving distance (km) and Driving duration (min) plus the Route field describe the transfer between destinations.",
      ],
      [
        "Price vehicle use",
        "On the Pricing tab add a cost item with basis per vehicle-day for the safari vehicle, then flights and airport transfers as TRANSFER or FLIGHT cost categories.",
      ],
      [
        "State arrangements to the client",
        "In the Inclusions & policies tab, complete Transport arrangements so private transfers, shared shuttles and flight baggage are unambiguous.",
      ],
    ],
    checklist: [
      "Vehicle described on days where it matters to the client.",
      "Driving times are stated, not guessed.",
      "Every vehicle day and flight is priced.",
      "Transport arrangements text matches the day cards.",
    ],
    tips: [
      "Guaranteed window promises are contractual — write what you can actually deliver.",
      "If a day has no vehicle (flight day), say so in the day text; silence reads as an omission.",
    ],
    mistakes: [
      [
        "One cost item for the whole drive",
        "Vehicle day rates belong per day so cancellation or extension changes one line, not the whole quote.",
      ],
      [
        "Forgetting airport transfers",
        "They are easy to add as TRANSFER cost items on arrival and departure days.",
      ],
    ],
    related: ["add-pickup-dropoff-and-transfer-details", "enter-accommodation-and-activity-prices"],
  },
  {
    slug: "add-pickup-dropoff-and-transfer-details",
    title: "How to add pickup, drop-off and transfer details",
    summary:
      "Where the itinerary picks up and drops off, what the meeting point is, and how to price it — using the fields the builder provides today.",
    category: "creating-itineraries",
    level: "INTERMEDIATE",
    minutes: 6,
    app: ["/itineraries", "Pick an itinerary"],
    objectives: [
      "Communicate meeting points and times using day title, Start/End time and day description.",
      "Price pickups and drop-offs as TRANSFER cost items.",
      "Use Traveller notes for the practical detail clients ask about.",
    ],
    steps: [
      [
        "Be honest about the tooling",
        "The builder has no dedicated pickup/drop-off fields yet. Use the day card fields below, which do flow into the proposal and PDF.",
      ],
      [
        "Name the pickup in the day title",
        "E.g. Day 1 — Kilimanjaro Airport pickup to Arusha (via gateway meeting point).",
      ],
      [
        "Set the window",
        "Start time and End time on the day card carry the pickup and hand-over times.",
      ],
      [
        "Explain the meeting point",
        "Write it in the daily description and repeat anything critical in Traveller notes (guides, signage, luggage limits).",
      ],
      [
        "Price the movement",
        "Add cost items with category TRANSFER for each private leg, plus FLIGHT where a scheduled or charter flight applies.",
      ],
      [
        "State it in policies",
        "Transport arrangements in the Inclusions & policies tab records whether transfers are private or shared and what is included.",
      ],
    ],
    checklist: [
      "Each arrival and departure day says where the client is met.",
      "Pickup and drop-off legs are priced.",
      "Traveller notes contain the contact-on-arrival detail.",
    ],
    tips: [
      "Put the driver's contact route in Traveller notes rather than the client-facing introduction — you may change the driver.",
      "A dedicated pickup/drop-off form is on the product roadmap; until then this pattern keeps documents consistent.",
    ],
    mistakes: [
      [
        "Only writing pickups in email",
        "Emails get lost; anything contractual belongs on the day card so it appears in the proposal PDF.",
      ],
      [
        "Leaving a private transfer out of the price",
        "An unpriced pickup reads as included; add a TRANSFER cost item or name it under exclusions so the quotation matches the plan.",
      ],
    ],
    related: ["add-transport-and-safari-vehicle-information", "add-meals-inclusions-exclusions-and-notes"],
  },
  {
    slug: "add-meals-inclusions-exclusions-and-notes",
    title: "How to add meals, inclusions, exclusions and important notes",
    summary:
      "Fill the Inclusions & policies tab so nothing about the price is a surprise, from park fees and deposits to child policy and luggage.",
    category: "creating-itineraries",
    level: "BEGINNER",
    minutes: 9,
    featured: true,
    app: ["/itineraries", "Pick an itinerary"],
    objectives: [
      "Complete the included and excluded lists in the client's language.",
      "Record policies: payment schedule, cancellation, child policy, luggage.",
      "Decide what belongs on a day card versus the policy tab.",
    ],
    steps: [
      [
        "Open the Inclusions & policies tab",
        "It sits after Route and Pricing in the builder.",
      ],
      [
        "Write What's included and What's excluded",
        "Be specific: park fees which parks, meals which days, drinks, tips, visa, travel insurance.",
      ],
      [
        "Cover the practical sections",
        "Accommodation & meal plan, Transport arrangements, Park fees, Booking conditions, Payment schedule, Cancellation & refund policy, Child policy, Luggage guidance, Clothing & equipment, Health & travel preparation.",
      ],
      [
        "Use Important travel notes",
        "Put seasonality, altitude, road conditions and vaccination reminders here.",
      ],
      [
        "Add the emergency contact",
        "The Emergency contact field is what a client uses in-country — make it a number someone answers.",
      ],
      [
        "Save the tab",
        "Press Save inclusions & policies; then check the Proposal tab shows the wording you intended.",
      ],
    ],
    checklist: [
      "Visa, international flights, tips and insurance are explicitly included or excluded.",
      "Deposit amount and balance due date are stated.",
      "Cancellation policy matches your terms in Settings.",
      "Child policy states ages and any discount.",
    ],
    tips: [
      "Write exclusions before inclusions — it is the list that prevents disputes.",
      "Reuse the same policy text across trips by saving the trip as a template.",
    ],
    mistakes: [
      [
        "Duplicating day-level meals here",
        "Meal plan belongs on the day; the policy tab is for the overall statement.",
      ],
      [
        "Leaving Emergency contact blank",
        "Clients and their families look for it first when something goes wrong.",
      ],
    ],
    related: ["configure-accommodation-for-each-day", "review-and-verify-a-safari-quotation"],
  },
  {
    slug: "create-a-professional-day-by-day-itinerary",
    title: "How to create a professional day-by-day itinerary",
    summary:
      "Turn the day cards into a document a client can picture: narrative per day, images, clear nights and honest timings.",
    category: "creating-itineraries",
    level: "INTERMEDIATE",
    minutes: 10,
    featured: true,
    app: ["/itineraries", "Pick an itinerary"],
    objectives: [
      "Write a daily description that sells the experience without overpromising.",
      "Attach images to days so the proposal looks produced, not assembled.",
      "Use the client-facing introduction to set expectations before day 1.",
    ],
    steps: [
      [
        "Open the Overview tab",
        "Write the Client-facing introduction — two or three sentences on the shape of the trip.",
      ],
      [
        "Structure every day",
        "Day title, Destination, Route, Daily description and Start/End time; keep the description to 3-5 sentences.",
      ],
      [
        "Add images",
        "In the Images field on the day card, put one image URL per line; only publicly reachable URLs render.",
      ],
      [
        "Keep the rhythm",
        "Morning activity, travel leg, arrival and evening — clients read day by day and lose interest at walls of text.",
      ],
      [
        "Review as a document",
        "Open the Proposal tab and use Preview proposal to read the whole trip end to end.",
      ],
      [
        "Check the export",
        "Download PDF from the Proposal tab and confirm images, day order and nights are right.",
      ],
    ],
    checklist: [
      "Every day reads well out of context.",
      "Nights and days match the dates on Overview.",
      "Images load in a private browser window.",
      "No internal notes appear in the client preview.",
    ],
    tips: [
      "Name the property once in the day text and let the accommodation line carry it, instead of repeating.",
      "A single strong image per day beats four mediocre ones and keeps the PDF light.",
    ],
    mistakes: [
      [
        "Marketing copy without facts",
        "Clients approve on specifics: distances, times, meal plans and room types.",
      ],
      [
        "Different spelling of the same lodge",
        "Pick one spelling and reuse it in days, cost items and policy text.",
      ],
    ],
    related: ["preview-an-itinerary-before-sharing", "download-a-professional-pdf"],
  },
  {
    slug: "edit-save-and-reuse-itineraries",
    title: "How to edit, duplicate, save and manage itineraries",
    summary:
      "Where each save button lives, how to delete a trip, and how to reuse an itinerary for a new client today.",
    category: "creating-itineraries",
    level: "BEGINNER",
    minutes: 8,
    app: ["/itineraries", "Open the itinerary list"],
    objectives: [
      "Know which form saves what — there is no single Save all button.",
      "Reuse a finished trip through Templates while the duplicate-itinerary button is not available yet.",
      "Search, filter and sort your itinerary list confidently.",
    ],
    steps: [
      [
        "Save where you edit",
        "Overview saves with Save trip details, each day with Save day, pricing rules with Save pricing rules and cost rows individually, policy with Save inclusions & policies.",
      ],
      [
        "No autosave",
        "Nothing is stored until you press the relevant save button; a saved indicator or inline message confirms it.",
      ],
      [
        "Reuse the honest way",
        "There is no duplicate-itinerary button yet: open the trip, press Save template, then Templates → Start an itinerary to create the new trip from it.",
      ],
      [
        "Reorder or repeat days",
        "Inside a trip, Duplicate on a day card and Copy to end are available directly.",
      ],
      [
        "Manage the list",
        "Itineraries page: search by title, filter by status, sort by Recently edited, Travel date or Quotation value, then Apply or Reset.",
      ],
      [
        "Delete deliberately",
        "Press Delete itinerary and choose Yes, delete itinerary — or Keep itinerary to back out.",
      ],
    ],
    checklist: [
      "I pressed the save button for every form I touched.",
      "New client trips start from a template, not a copied spreadsheet.",
      "Old drafts are either finished or deleted.",
    ],
    tips: [
      "Name templates by circuit and length (8-day Northern Circuit) so the next operator can use them.",
      "If you need a true one-click duplicate of a trip, note it as feedback — it is not in the product yet.",
    ],
    mistakes: [
      [
        "Editing a day then switching tabs",
        "Tab switches do not save the open form; press Save day first.",
      ],
      [
        "Reusing a template with old dates and prices",
        "Always update dates, traveller counts and cost items before issuing.",
      ],
    ],
    related: ["build-templates-and-library-items-for-reuse", "duplicate-an-itinerary-for-a-new-client"],
  },

  /* ───────────────────── C. Pricing and quotations ───────────────────── */
  {
    slug: "calculate-safari-package-costs",
    title: "How to calculate safari package costs",
    summary:
      "Enter every real cost on the Pricing tab so your margin is a fact, not a feeling — accommodation, activities, staff, park fees and transport.",
    category: "pricing-quotations",
    level: "INTERMEDIATE",
    minutes: 10,
    featured: true,
    app: ["/itineraries", "Pick an itinerary"],
    objectives: [
      "Add cost items with the right basis, unit price and quantity.",
      "Understand how cost items roll up into total cost and margin.",
      "Catch the costs operators most often forget.",
    ],
    steps: [
      [
        "Open the Pricing tab",
        "You will see the Cost breakdown table, pricing rules and a summary panel.",
      ],
      [
        "Add an item",
        "Press Add item, choose a category (accommodation, activities, park fees, transport, staff, and so on), then the basis, unit price and quantity.",
      ],
      [
        "Pick the basis carefully",
        "Bases include per person, per adult, per child, per room-night, per vehicle-day, per group, per activity and per trip.",
      ],
      [
        "Save and edit per row",
        "Each cost row has its own save and delete controls, so you can revise one supplier rate at a time.",
      ],
      [
        "Read the summary",
        "Total cost, Selling price, Gross profit and Margin update with the pricing rules.",
      ],
      [
        "Sanity-check against your rate sheet",
        "Multiply nightly rates by nights and confirm the total cost line agrees before you set any markup.",
      ],
    ],
    checklist: [
      "Every night, activity, park fee day, vehicle day and transfer has a cost item.",
      "Bases reflect how the supplier actually invoices you.",
      "Total cost matches your own spreadsheet check.",
    ],
    tips: [
      "Add contingency as its own cost item so you can see what it contributes.",
      "Costs entered per room-night make single-supplement logic far easier.",
    ],
    mistakes: [
      [
        "Entering a nightly rate as per trip",
        "The quantity then multiplies wrongly and your margin disappears quietly.",
      ],
      [
        "Forgetting guide allowances",
        "Meals, park fees and overnight allowances for staff are real costs — add them while quoting, not after.",
      ],
    ],
    related: ["enter-accommodation-and-activity-prices", "calculate-the-total-package-price"],
  },
  {
    slug: "enter-accommodation-and-activity-prices",
    title: "How to enter accommodation and activity prices",
    summary:
      "Match the supplier rate sheet to the platform's cost bases so nightly room rates and per-person activities price themselves.",
    category: "pricing-quotations",
    level: "INTERMEDIATE",
    minutes: 9,
    app: ["/itineraries", "Pick an itinerary"],
    objectives: [
      "Translate rate-sheet language into the correct cost basis and quantity.",
      "Handle adult, child and room-based rate differences.",
      "Keep plan-versus-actual prices honest when a property quotes seasonally.",
    ],
    steps: [
      [
        "Read the rate sheet",
        "Identify whether the property charges per person sharing, per room or per cottage.",
      ],
      [
        "Add accommodation rows",
        "In Cost breakdown, press Add item per property and use basis per room-night or per person as applicable, with quantity = nights.",
      ],
      [
        "Separate child rates",
        "Use per child for discounted children's rates rather than averaging them into the adult line.",
      ],
      [
        "Price activities per head",
        "Guide-led experiences usually bill per person, so basis per person with quantity = travellers.",
      ],
      [
        "Price group-priced experiences",
        "Private vehicle hire, boat cruises or charter seats that bill per unit use basis per vehicle-day or per group.",
      ],
      [
        "Save the row and re-check",
        "After saving, confirm the total cost change equals the arithmetic on your sheet.",
      ],
    ],
    checklist: [
      "Each property has its own cost row with correct nights.",
      "Adult, child and single rates are separate where they differ.",
      "Season or shoulder dates used for the quote are noted in the item label.",
    ],
    tips: [
      "Name cost rows so they are readable a year later, for example: Serengeti Under Canvas - 2 nights twin - high season.",
      "Park fees that gate staff and vehicles are best added separately from the activity itself.",
    ],
    mistakes: [
      [
        "One blended rate for mixed parties",
        "Two adults plus one child at a blended price breaks when the party changes.",
      ],
      [
        "Reusing last season's numbers",
        "Update rates per travel date; properties change them more often than agents do.",
      ],
    ],
    related: ["calculate-safari-package-costs", "set-per-person-and-group-pricing"],
  },
  {
    slug: "set-per-person-and-group-pricing",
    title: "How to configure per-person and group pricing",
    summary:
      "Choose the pricing basis that fits your market: per-person private tours, flat group rates, and supplements for solo travellers.",
    category: "pricing-quotations",
    level: "INTERMEDIATE",
    minutes: 9,
    app: ["/itineraries", "Pick an itinerary"],
    objectives: [
      "Set traveller counts so per-person math is right.",
      "Mix per-person and per-group cost items in one trip.",
      "Apply single supplement and single traveller counts correctly.",
    ],
    steps: [
      [
        "Confirm party composition",
        "Overview holds Adults, Children and Ages; per-person bases and per-person fees divide by these numbers.",
      ],
      [
        "Use per-person bases for shared services",
        "Accommodation per person, meals, park fees and guided activities typically scale with travellers.",
      ],
      [
        "Use per-group bases for fixed costs",
        "Vehicle-day, boat-day or charter-seat costs belong to the group; basis per group or per vehicle-day keeps them fixed.",
      ],
      [
        "Set the single supplement",
        "In pricing rules enter the Single supplement and, where relevant, the Single travellers count, so one-bed parties price properly.",
      ],
      [
        "Add per-person fees carefully",
        "The Per-person fee field applies to each traveller (conservation levies, tourist taxes) — do not also add them as cost items.",
      ],
      [
        "Reprice after any party change",
        "Changing adults or children changes per-person lines; re-check Selling price and Margin afterwards.",
      ],
    ],
    checklist: [
      "Traveller counts match the booking request.",
      "Fixed costs are per group, consumable costs are per person.",
      "Single occupancy nights are covered by the supplement.",
    ],
    tips: [
      "When in doubt, quote the group total and show the per-person figure in the proposal text; both come from the same cost items.",
      "Keep a standard naming convention for cost items so group versus per-person lines are obvious at a glance.",
    ],
    mistakes: [
      [
        "Double-counting a levy",
        "A per-person fee plus a per-person cost item for the same tax inflates the quote.",
      ],
      [
        "Ignoring solo occupancy",
        "If one traveller takes two rooms, price the rooms — the supplement field exists for exactly this.",
      ],
    ],
    related: ["calculate-the-total-package-price", "add-discounts-taxes-and-extra-charges"],
  },
  {
    slug: "calculate-the-total-package-price",
    title: "How to calculate the total package price",
    summary:
      "Use markup, discounts, taxes and fees to turn total cost into a selling price you can defend, then read the margin.",
    category: "pricing-quotations",
    level: "INTERMEDIATE",
    minutes: 10,
    featured: true,
    app: ["/itineraries", "Pick an itinerary"],
    objectives: [
      "Set markup and understand what the Selling price includes.",
      "Apply taxes with or without inclusive pricing intentionally.",
      "Read Gross profit and Margin before issuing a quote.",
    ],
    steps: [
      [
        "Set default markup",
        "The Markup % field pre-fills from Settings; adjust for this trip where competition or season demands it.",
      ],
      [
        "Add fees",
        "Percentage fee, Fixed fee and Per-person fee cover booking fees, levies or credit-card loading.",
      ],
      [
        "Apply discount",
        "Choose the discount type (percentage or fixed amount) and enter the value; keep the reason in Internal notes.",
      ],
      [
        "Handle tax",
        "Enter the Tax rate % and set Prices include tax to match how you advertise. The platform pre-fills both from your settings.",
      ],
      [
        "Save pricing rules",
        "Press Save pricing rules so the trip stores these numbers, not just the session.",
      ],
      [
        "Read the summary",
        "Selling price, Total cost, Gross profit and Margin update together — check Margin before you send.",
      ],
      [
        "Use an authorized override only when you must",
        "Authorized price override lets you force a price, and Reason is required so the decision is recorded.",
      ],
    ],
    checklist: [
      "Margin meets your floor for this product.",
      "Discount and its reason are recorded.",
      "Tax treatment matches the way the price is advertised.",
      "Deposit percentage is set for the payment schedule.",
    ],
    tips: [
      "If a client asks for a lower price, cut scope rather than margin first — remove an activity, not 8 points of profit.",
      "Record the override reason in one sentence a manager would accept six months later.",
    ],
    mistakes: [
      [
        "Markup on a price that already includes tax",
        "Set Prices include tax deliberately; otherwise you are marking up your own tax bill.",
      ],
      [
        "Editing rules and not saving",
        "The cost rows save separately from the pricing rules block.",
      ],
    ],
    related: ["add-discounts-taxes-and-extra-charges", "review-and-verify-a-safari-quotation"],
  },
  {
    slug: "review-and-verify-a-safari-quotation",
    title: "How to review and verify a safari quotation",
    summary:
      "Clear the review warnings, issue the proposal as a versioned quote and use the verification link to prove a PDF is genuine.",
    category: "pricing-quotations",
    level: "INTERMEDIATE",
    minutes: 9,
    app: ["/itineraries", "Pick an itinerary"],
    objectives: [
      "Resolve the Review before issue warnings before anything leaves your workspace.",
      "Issue a proposal so the quote is locked as a version.",
      "Explain the verification link printed on exported documents.",
    ],
    steps: [
      [
        "Open the builder",
        "If something is missing, a Review before issue banner appears at the top of the itinerary.",
      ],
      [
        "Work through the issue list",
        "The listed proposal issues tell you exactly what is incomplete — dates, travellers, pricing, inclusions or policy.",
      ],
      [
        "Preview as the client will see it",
        "Press Preview proposal, read it once without editing, and only then move on.",
      ],
      [
        "Issue the proposal",
        "Press Issue proposal (the button shows the version, e.g. Issue proposal v1). Issuing records the quote and its status.",
      ],
      [
        "Track the response",
        "The client responds from their share page: I accept this proposal, Request changes or Decline.",
      ],
      [
        "Verify an exported file",
        "Each exported document carries a signed verification link, so you or the client can confirm the PDF matches the itinerary in the system.",
      ],
    ],
    checklist: [
      "No Review before issue banner remains.",
      "Proposal issued with a version number you can quote in email.",
      "Deposit and validity period stated in the proposal.",
    ],
    tips: [
      "Quote the version to the client (v2, dated) so nobody argues from an older PDF.",
      "If a price changes, issue a new version instead of editing silently — clients trust visible history.",
    ],
    mistakes: [
      [
        "Sending the draft PDF",
        "A downloaded PDF before issuing has no version record; issue first, then download.",
      ],
      [
        "Ignoring the change request in the platform",
        "When a client requests changes on the share page, work from that record so the request and the revision stay linked.",
      ],
    ],
    related: ["calculate-the-total-package-price", "share-a-completed-itinerary-with-a-customer"],
  },
  {
    slug: "add-discounts-taxes-and-extra-charges",
    title: "How to handle discounts, taxes and additional charges",
    summary:
      "The supported pricing controls: percentage or fixed discounts, tax rate with inclusive pricing, fees, deposits and price overrides.",
    category: "pricing-quotations",
    level: "ADVANCED",
    minutes: 9,
    app: ["/itineraries", "Pick an itinerary"],
    objectives: [
      "Apply a discount without hiding the margin it costs.",
      "Configure tax and inclusive pricing to match how you advertise.",
      "Use deposits, fees and overrides for the exceptions.",
    ],
    steps: [
      [
        "Discount two ways",
        "Set Discount type to Percentage or Fixed amount and enter the value; the summary shows the effect on selling price.",
      ],
      [
        "Tax rate and inclusive pricing",
        "Enter Tax rate % and tick Prices include tax when advertised prices are gross; the platform defaults both from Settings.",
      ],
      [
        "Add charges",
        "Percentage fee, Fixed fee and Per-person fee handle booking fees, levies and per-traveller taxes.",
      ],
      [
        "Set the deposit",
        "Deposit % drives the payment schedule text and the amounts you chase in Bookings.",
      ],
      [
        "Override when the math must be forced",
        "Authorized price override sets the final figure, and Reason is required.",
      ],
      [
        "Save and re-read the summary",
        "Press Save pricing rules, then confirm Gross profit and Margin still clear your floor.",
      ],
    ],
    checklist: [
      "Discount reason is recorded in internal notes or the override reason.",
      "Tax treatment matches the advertisement and invoice.",
      "Deposit percentage matches the payment schedule text.",
    ],
    tips: [
      "Platform subscription tax settings can pre-fill the tax rate; per-trip overrides stay local to that itinerary.",
      "Stacking a discount and a heavy markup is how operators end up selling at a loss — read Margin, not price.",
    ],
    mistakes: [
      [
        "Using a fee for a discount",
        "Fees add to the price; a negative fee is not a discount. Use the discount fields.",
      ],
      [
        "Forgetting per-person taxes",
        "Tourist levies are usually per traveller per night, not per booking.",
      ],
    ],
    related: ["calculate-the-total-package-price", "understand-your-subscription-plan"],
  },

  /* ─────────────── D. Professional itinerary design ─────────────── */
  {
    slug: "add-your-company-branding",
    title: "How to add your company branding",
    summary:
      "Apply your logo, brand colour, contacts and standard terms so every itinerary and quotation looks like it came from one office.",
    category: "itinerary-design",
    level: "BEGINNER",
    minutes: 6,
    app: ["/settings", "Open business settings"],
    objectives: [
      "Set the brand fields that flow into exported documents.",
      "Understand which branding elements are per-workspace and which are per-trip.",
      "Check the result on a real PDF instead of guessing.",
    ],
    steps: [
      [
        "Set workspace branding",
        "In Settings enter company name, email, phone, website, address, brand colour and Logo URL; these appear in document headers and footers.",
      ],
      [
        "Add your terms",
        "The Standard terms text is printed with proposals, so write it once here instead of pasting per trip.",
      ],
      [
        "Brand the trip itself",
        "In the builder's Overview tab, the Hero photograph URL sets the cover image for this itinerary.",
      ],
      [
        "Write the client-facing introduction",
        "This is the first paragraph under your brand on page one; keep it to three sentences.",
      ],
      [
        "Confirm in the export",
        "Use Preview proposal, then Download PDF to see the logo, colour, hero image and terms exactly as the client will.",
      ],
    ],
    checklist: [
      "Logo renders in a PDF opened on another device.",
      "Brand colour matches your brand kit.",
      "Contact details on documents are the ones clients should use.",
    ],
    tips: [
      "Branding is stored per operator workspace, so each brand you run needs its own account.",
      "A wide, low-file logo reads better in the document header than a tall square mark.",
    ],
    mistakes: [
      [
        "Re-uploading the logo per trip",
        "There is nothing to re-upload: set the Logo URL once in Settings and only the hero image changes per itinerary.",
      ],
      [
        "White logo on a pale header",
        "Choose a logo version with dark or coloured marks for the ivory document background.",
      ],
    ],
    related: ["update-your-logo-contacts-and-company-details", "download-a-professional-pdf"],
  },
  {
    slug: "add-destination-photographs",
    title: "How to add destination photographs",
    summary:
      "Attach images to days and library items using public URLs, and understand what renders in the online preview versus the PDF.",
    category: "itinerary-design",
    level: "INTERMEDIATE",
    minutes: 7,
    app: ["/library", "Open the library"],
    objectives: [
      "Add one or more images per day card.",
      "Store reusable images with library items.",
      "Diagnose an image that fails to appear in an export.",
    ],
    steps: [
      [
        "Use direct image URLs",
        "The platform references photographs by URL. In a day card, put one https:// image address per line in the Images field.",
      ],
      [
        "Set the cover image",
        "On Overview, the Hero photograph URL becomes the itinerary cover.",
      ],
      [
        "Store images with reusable services",
        "In Library, each item has an Image URL field, so an activity or lodge carries its picture wherever it is reused.",
      ],
      [
        "Keep files reasonable",
        "Aim for images around 1600 px wide and under a few hundred KB; exports downscale but large files slow the download.",
      ],
      [
        "Test before sending",
        "Preview proposal, then Download PDF and check every page. If a picture is missing in the PDF only, the host is likely blocking the renderer.",
      ],
    ],
    checklist: [
      "Every hero image loads in a private browser window.",
      "Day images are of that destination, not generic stock.",
      "PDF export shows the images you expected.",
    ],
    tips: [
      "Where you can upload files rather than paste a URL today is the onboarding and verification flow, which stores your logo, cover and documents.",
      "Photograph the properties you actually use - clients recognise honest photos and suppliers often grant permission gladly.",
    ],
    mistakes: [
      [
        "Linking a Drive or Dropbox preview page",
        "Those are web pages, not image files; use the direct file link or your own host.",
      ],
      [
        "Hotlinks that expire",
        "Signed or expiring image URLs break later exports, which is why documents must be checked after you save them.",
      ],
    ],
    related: ["troubleshoot-images-that-do-not-display", "create-a-professional-day-by-day-itinerary"],
  },
  {
    slug: "customize-itinerary-layouts",
    title: "How to customize itinerary layouts (what is supported today)",
    summary:
      "There is no drag-and-drop layout builder yet. Here is exactly what you can control today, and how far to push it.",
    category: "itinerary-design",
    level: "INTERMEDIATE",
    minutes: 6,
    app: ["/settings", "Open business settings"],
    objectives: [
      "Know which layout elements are configurable now.",
      "Use content and branding choices to make documents feel custom.",
      "Recognise what is not available yet, so you do not promise it to clients.",
    ],
    steps: [
      [
        "Be clear on the state of the feature",
        "You cannot move PDF blocks, choose page templates or drag sections around. This lesson is a boundary note, not a workflow.",
      ],
      [
        "Use what you control",
        "Brand colour, logo URL, hero photograph, client-facing introduction, day text, day images, inclusions and policy sections, currency and standard terms all shape the document.",
      ],
      [
        "Order your content deliberately",
        "Day order comes from the Days tab, and the sections printed come from what you fill in - an empty policy block is simply omitted.",
      ],
      [
        "Write for the layout you have",
        "Short day descriptions and one image per day keep pages clean; long paragraphs split awkwardly across pages.",
      ],
      [
        "Ask for what is missing",
        "If you need a specific template, describe it via the contact form so it reaches the product backlog.",
      ],
    ],
    checklist: [
      "I do not promise custom page design to clients.",
      "My document is differentiated through content and branding, not layout hacks.",
      "Empty optional sections are left empty rather than filled with filler.",
    ],
    tips: [
      "Two things improve perceived design faster than any layout option: consistent naming and one strong image per day.",
      "Coming Soon: template layouts and section ordering are not available in this release.",
    ],
    mistakes: [
      [
        "Exporting to Word to redesign",
        "Reformatted copies lose the verification link and create version chaos; keep the issued PDF as the document of record.",
      ],
      [
        "Chasing layout options that do not exist yet",
        "This release controls content, not column order; spend the time on consistent day titles and one strong image per day instead.",
      ],
    ],
    related: ["download-a-professional-pdf", "preview-an-itinerary-before-sharing"],
  },
  {
    slug: "preview-an-itinerary-before-sharing",
    title: "How to preview an itinerary before sharing it",
    summary:
      "Use the operator preview and the proposal preview to catch content, pricing and image problems before a client ever sees them.",
    category: "itinerary-design",
    level: "BEGINNER",
    minutes: 5,
    app: ["/itineraries", "Pick an itinerary"],
    objectives: [
      "Difference between the operator preview, the client share page and the PDF.",
      "Run a fast three-minute pre-send review.",
      "Spot missing images and pricing inconsistencies early.",
    ],
    steps: [
      [
        "Preview proposal",
        "From the Proposal tab press Preview proposal to see the client-facing document as it will be presented.",
      ],
      [
        "Operator preview",
        "The preview page for your itinerary shows internal detail as well, so you can check the difference between what you see and what the client sees.",
      ],
      [
        "Read the numbers",
        "Confirm the currency, selling price, deposit and validity match what you intend to quote.",
      ],
      [
        "Scan every day",
        "Check day titles, dates, destinations, accommodation and images in order.",
      ],
      [
        "Check the policy blocks",
        "Inclusions, exclusions, payment schedule and cancellation text must reflect the trip you priced.",
      ],
      [
        "Only then issue",
        "Issue the proposal version, then download or share it.",
      ],
    ],
    checklist: [
      "No review warnings remain on the builder.",
      "Currency and totals are correct.",
      "Client cannot see internal notes.",
      "Images render in preview.",
    ],
    tips: [
      "Read the preview once as a client, without editing. Editors fix; readers notice.",
      "Preview on your phone as well - most clients open a proposal on mobile first.",
    ],
    mistakes: [
      [
        "Sharing straight from the builder",
        "Skipping preview is how a draft with the wrong deposit percentage reaches a client.",
      ],
      [
        "Previewing on a laptop only",
        "Clients open proposals on phones first, so check the same itinerary at mobile width before you send the link.",
      ],
    ],
    related: ["check-the-pdf-before-sending", "review-and-verify-a-safari-quotation"],
  },
  {
    slug: "download-a-professional-pdf",
    title: "How to generate and download a PDF",
    summary:
      "Export the document you actually need: itinerary, quotation, summary, booking confirmation or invoice, from the right button every time.",
    category: "itinerary-design",
    level: "BEGINNER",
    minutes: 7,
    featured: true,
    app: ["/itineraries", "Pick an itinerary"],
    objectives: [
      "Choose the correct document type for the moment.",
      "Generate and save the file with a sensible name.",
      "Handle the common reasons a download fails.",
    ],
    steps: [
      [
        "From the itinerary",
        "In the builder, press Download PDF to generate the document from the current saved data.",
      ],
      [
        "Choose the document type",
        "The platform renders itinerary, quotation, summary, confirmation and invoice documents - pick the one the client needs.",
      ],
      [
        "From a booking",
        "Use Confirmation PDF on the booking page when the trip is confirmed.",
      ],
      [
        "From the client share page",
        "The client can press Download PDF themselves, which always gives the issued version.",
      ],
      [
        "Name the file for your archive",
        "Rename on download using client, circuit and version, e.g. Okafor-Northern-Circuit-v2.pdf.",
      ],
      [
        "Check before sending",
        "Open it and skim pages one, the pricing page and the last page.",
      ],
    ],
    checklist: [
      "Correct document type for this stage.",
      "File renamed to your convention.",
      "Logo, hero image and prices render.",
    ],
    tips: [
      "The PDF is built from saved data, so if a field is stale in the document, the form was never saved.",
      "If a document with images fails, the platform retries without images rather than leaving you with nothing - check the result carefully in that case.",
    ],
    mistakes: [
      [
        "Sending a summary where a quotation was asked",
        "A summary omits the commercial terms; use the quotation document when you are asking for money.",
      ],
      [
        "Re-downloading after every small edit without re-issuing",
        "Version discipline matters more than file count; issue a new version when the price changes.",
      ],
    ],
    related: ["check-the-pdf-before-sending", "resolve-pdf-download-problems"],
  },
  {
    slug: "check-the-pdf-before-sending",
    title: "How to check the downloaded PDF before sending it to a client",
    summary:
      "A five-point check on the file itself: version, totals, images, policies and the verification link.",
    category: "itinerary-design",
    level: "INTERMEDIATE",
    minutes: 6,
    app: ["/itineraries", "Pick an itinerary"],
    objectives: [
      "Run a repeatable pre-send checklist on the exported file.",
      "Confirm the document matches the issued proposal version.",
      "Use the verification link to prove a document is genuine.",
    ],
    steps: [
      [
        "Page one",
        "Company name, logo, client name, trip title, dates and destination list are correct.",
      ],
      [
        "The day pages",
        "Day count, day order, accommodation names, meal plans and images match the builder.",
      ],
      [
        "The commercial page",
        "Currency, selling price, deposit percentage, balance, taxes and validity period are as agreed.",
      ],
      [
        "The policy pages",
        "Inclusions, exclusions, cancellation, child policy, luggage and emergency contact are all present.",
      ],
      [
        "The verification link",
        "Documents carry a signed verification address; open it once to confirm the file ties back to the itinerary record in the system.",
      ],
      [
        "Mobile check",
        "Open the PDF on a phone: text should be readable and images should not be cut.",
      ],
    ],
    checklist: [
      "Version and date quoted in your covering email match the file.",
      "Verification link opens successfully.",
      "No internal notes or supplier-only costs appear.",
    ],
    tips: [
      "Keep one approved sample PDF for each document type so new staff know what good looks like.",
      "Send the file, then the covering note - never the other way round with an attachment still open in draft.",
    ],
    mistakes: [
      [
        "Assuming the browser cached copy is current",
        "Re-download after saving; a stale tab shows stale prices.",
      ],
      [
        "Sending the wrong document type",
        "An itinerary summary reads as incomplete beside a quotation; confirm the type you exported matches what the client was promised.",
      ],
    ],
    related: ["download-a-professional-pdf", "review-and-verify-a-safari-quotation"],
  },
  {
    slug: "share-a-completed-itinerary-with-a-customer",
    title: "How to share a completed itinerary with a customer",
    summary:
      "Create a share link with an expiry, let the client accept, request changes or decline, and revoke the link when the deal moves on.",
    category: "itinerary-design",
    level: "INTERMEDIATE",
    minutes: 8,
    featured: true,
    app: ["/itineraries", "Pick an itinerary"],
    objectives: [
      "Generate a controlled link instead of attaching confidential PDFs to email chains.",
      "Set an expiry that matches your rate validity.",
      "Read client activity and respond to change requests in the platform.",
    ],
    steps: [
      [
        "Open the Proposal tab",
        "Issue the proposal version first so there is something to share.",
      ],
      [
        "Create share link",
        "Press Create share link and choose the expiry: 7, 14, 30 days or no expiry.",
      ],
      [
        "Copy and send",
        "Press Copy, then paste the link into your email. The client sees the itinerary and can Download PDF themselves.",
      ],
      [
        "Client responds",
        "On the share page they can press I accept this proposal, Request changes or Decline; each response is recorded.",
      ],
      [
        "Watch the activity",
        "Client activity in the builder shows what happened, so follow-up is based on facts rather than memory.",
      ],
      [
        "Revoke when done",
        "Press Revoke on the share link when the trip is booked, lost or superseded by a new version.",
      ],
    ],
    checklist: [
      "Expiry chosen deliberately (rates and availability do expire).",
      "No passport, card or personal data pasted into client-visible text.",
      "Old links revoked after re-issuing a changed price.",
    ],
    tips: [
      "Share links carry no password, so treat the link itself as confidential - send it only to the paying contact.",
      "A 14-day expiry plus a validity line in the proposal does more to speed decisions than a follow-up call.",
    ],
    mistakes: [
      [
        "Forwarding the link to a group",
        "Anyone with the link can open the trip; send it to one contact and re-issue if it needs to circulate.",
      ],
      [
        "Leaving a priced link live forever",
        "No-expiry links outlive your rates; revoke them when you change the quote.",
      ],
    ],
    related: ["protect-client-information-and-quotations", "review-and-verify-a-safari-quotation"],
  },

  /* ─────────────── E. Client and booking management ─────────────── */
  {
    slug: "save-and-retrieve-client-itineraries",
    title: "How to save and retrieve client itineraries",
    summary:
      "Keep every trip attached to a client record, then find it again in seconds with search, status filters and sorting.",
    category: "clients-bookings",
    level: "BEGINNER",
    minutes: 6,
    app: ["/clients", "Open the client list"],
    objectives: [
      "Name itineraries so retrieval is not guesswork.",
      "Use the itinerary list filters to find a trip by client, stage or date.",
      "Keep client records deduplicated.",
    ],
    steps: [
      [
        "Always link a client",
        "On Overview, choose the Client record or create a New client, then press Save trip details.",
      ],
      [
        "Name the trip conventionally",
        "Surname + circuit + length, e.g. Adeyemi 6-day Coastal - works in search and in the PDF title.",
      ],
      [
        "Search the list",
        "Itineraries page: type in the search box, filter by status and sort by Recently edited, Travel date or Quotation value, then Apply.",
      ],
      [
        "Go through the client",
        "Clients page shows the person and their trips; search covers name, email or phone when a colleague asks about a client.",
      ],
      [
        "Add notes to the record",
        "Client Notes hold preferences and history (dietary needs, previous trips, referral source) for the whole team.",
      ],
    ],
    checklist: [
      "No orphan itineraries with no client linked.",
      "One client record per booking party.",
      "Trip titles follow one convention.",
    ],
    tips: [
      "If you quote the same family twice a year, note the pattern in Client Notes before the second enquiry arrives.",
      "Recently edited sorting is the fastest way back to the trip you were working on this morning.",
    ],
    mistakes: [
      [
        "Storing versions as separate trips",
        "Re-issue a proposal version instead of creating a second itinerary for the same client.",
      ],
      [
        "Naming trips by date alone",
        "Safari - 12 Aug says nothing in six months; put the client name, trip length and season in the title.",
      ],
    ],
    related: ["enter-client-details", "duplicate-an-itinerary-for-a-new-client"],
  },
  {
    slug: "duplicate-an-itinerary-for-a-new-client",
    title: "How to duplicate an itinerary for a new client",
    summary:
      "There is no one-click duplicate of a whole trip yet, so use the supported reuse route: save as a template, then start a new itinerary from it.",
    category: "clients-bookings",
    level: "INTERMEDIATE",
    minutes: 7,
    app: ["/templates", "Open templates"],
    objectives: [
      "Reuse a proven circuit without rebuilding it day by day.",
      "Know which parts of a copy must be re-checked before sending.",
      "Use day-level duplication inside a trip where it is available.",
    ],
    steps: [
      [
        "State the current behaviour",
        "A Duplicate itinerary button does not exist yet. The supported route runs through templates, and inside a trip you can Duplicate a day card.",
      ],
      [
        "Save the source trip as a template",
        "Open the finished itinerary and press Save template, giving it a circuit-based name.",
      ],
      [
        "Start a new trip",
        "Templates page: press Start an itinerary on that template - the day structure comes across as a new record.",
      ],
      [
        "Re-point it at the new client",
        "On Overview, set the new Client (or create one), then update travellers, dates, arrival and departure.",
      ],
      [
        "Re-price honestly",
        "Rates and park fees move: review every cost item, markup and taxes against current supplier sheets before issuing.",
      ],
      [
        "Adjust content",
        "Rewrite the client-facing introduction and any names, dietary notes or previous-trip references left from the source.",
      ],
    ],
    checklist: [
      "Client, travellers and dates all belong to the new enquiry.",
      "No leftover text from the previous client.",
      "Cost items re-checked against current rates.",
      "New proposal issued as its own version.",
    ],
    tips: [
      "Templates are for structure, not for prices - treat cost items as always needing a review.",
      "If you copy a trip daily, name templates by circuit so staff pick the right one without asking.",
    ],
    mistakes: [
      [
        "Editing the original instead",
        "Start the new itinerary from the template; editing the source overwrites a record a client may still hold.",
      ],
      [
        "Reusing stale season rates",
        "High-season numbers in a low-season quote quietly cost you margin.",
      ],
    ],
    related: ["edit-save-and-reuse-itineraries", "build-templates-and-library-items-for-reuse"],
  },
  {
    slug: "update-an-itinerary-after-client-requests-changes",
    title: "How to update an existing itinerary after a client requests changes",
    summary:
      "Work from the change request, edit the trip in place, re-check pricing and issue a new proposal version with a clear summary.",
    category: "clients-bookings",
    level: "INTERMEDIATE",
    minutes: 8,
    app: ["/itineraries", "Pick an itinerary"],
    objectives: [
      "Keep the change request and the revision linked in the platform.",
      "Edit the right forms without losing pricing.",
      "Re-issue as a new version so nobody works from an old PDF.",
    ],
    steps: [
      [
        "Start from the request",
        "When a client presses Request changes on the share page, the response shows in Client activity on the itinerary.",
      ],
      [
        "Open the affected forms",
        "Days for schedule or lodge swaps, Pricing for cost changes, Inclusions & policies if scope moved.",
      ],
      [
        "Save every form you touched",
        "Save day, Save pricing rules, Save inclusions & policies - each is separate.",
      ],
      [
        "Re-check the numbers",
        "Confirm Total cost, Selling price and Margin after the change; a property swap often changes taxes and fees too.",
      ],
      [
        "Preview then re-issue",
        "Press Preview proposal, then Issue proposal as the next version (v2, v3).",
      ],
      [
        "Revoke and resend",
        "Revoke the superseded share link, send the new link and summarise what changed and what it now costs.",
      ],
    ],
    checklist: [
      "Every requested change is visible in the document.",
      "Price and deposit updated with the change.",
      "New version issued and the old link revoked.",
      "Covering email lists the deltas in three bullets.",
    ],
    tips: [
      "Say what changed in the covering note; clients approve faster when they do not have to diff two PDFs.",
      "Keep the internal notes short and factual so another operator can pick the thread up.",
    ],
    mistakes: [
      [
        "Editing in silence",
        "Re-issuing without a change summary causes the client to re-read the whole document and slow down.",
      ],
      [
        "Two live versions",
        "If both links work, the client may accept the older price. Revoke superseded links.",
      ],
    ],
    related: ["share-a-completed-itinerary-with-a-customer", "review-and-verify-a-safari-quotation"],
  },
  {
    slug: "manage-itinerary-status-and-booking-records",
    title: "How to manage itinerary status and booking records",
    summary:
      "Understand the status each trip is in, how it moves, and when to create the booking record and record payments.",
    category: "clients-bookings",
    level: "INTERMEDIATE",
    minutes: 9,
    app: ["/bookings", "Open bookings"],
    objectives: [
      "Read itinerary statuses and know what causes them to change.",
      "Create a booking record from an accepted itinerary.",
      "Record deposits, balances and payment states.",
    ],
    steps: [
      [
        "Know the statuses",
        "Itineraries move through draft, ready for review, issued, changes requested, accepted, declined, booking pending, confirmed, completed and cancelled.",
      ],
      [
        "Understand how they change",
        "Statuses follow real actions: issuing a proposal, the client's accept or decline, and creating a booking. There is no manual status dropdown to set - filter the list by status instead.",
      ],
      [
        "Create the booking",
        "From the itinerary press Create booking record, then Open booking to work in the booking page.",
      ],
      [
        "Confirm it",
        "Press Confirm booking once the deposit terms are met; booking status tracks pending, confirmed, completed and cancelled.",
      ],
      [
        "Record money",
        "Add payment with amount (required), method, due date, reference and notes. Mark paid when settled, or use Confirm cancellation where a trip is called off.",
      ],
      [
        "Export the paperwork",
        "Use Confirmation PDF for the client and the invoice document when you bill.",
      ],
    ],
    checklist: [
      "Accepted trips have a booking record.",
      "Deposit and balance dates exist in the booking.",
      "Payment references are recorded, not implied.",
    ],
    tips: [
      "Bookings and dashboard Payment reminders are your chase list; work them weekly rather than from memory.",
      "If you need to force a status without the underlying action, that is a signal the trip's real state is unclear - fix the record instead.",
    ],
    mistakes: [
      [
        "Treating an accepted proposal as booked",
        "Acceptance is intent; the booking record with a deposit is the commitment.",
      ],
      [
        "Recording payments only in your bank",
        "If it is not in the booking, your team cannot see what is outstanding.",
      ],
    ],
    related: ["protect-client-information-and-quotations", "download-a-professional-pdf"],
  },
  {
    slug: "protect-client-information-and-quotations",
    title: "How to protect client information and confidential quotations",
    summary:
      "Practical rules for the data you hold: what clients see, what staff see, and how to keep your cost structure private.",
    category: "clients-bookings",
    level: "ADVANCED",
    minutes: 8,
    app: ["/team", "Open team access"],
    objectives: [
      "Keep internal costs and notes out of client-visible content.",
      "Use expiring, revocable share links instead of attachments.",
      "Understand who in your workspace can see what.",
    ],
    steps: [
      [
        "Know what the client sees",
        "The share page and proposal PDF show itinerary, inclusions, policies, price and deposit. Internal notes, cost items and supplier detail are not printed.",
      ],
      [
        "Write internal fields for internal readers",
        "Use Internal notes and Client Notes for supplier margins, negotiation history and personal circumstances - never the client-facing introduction.",
      ],
      [
        "Share with control",
        "Press Create share link with an expiry, and Revoke when the trip closes. Links are not password protected, so send them to one contact only.",
      ],
      [
        "Do not email raw cost sheets",
        "If a client asks how a price is built, explain scope in words; your per-item cost breakdown is commercially sensitive.",
      ],
      [
        "Limit who holds accounts",
        "Team manages staff logins; give access only to operators who need it and remove leavers promptly.",
      ],
      [
        "Handle documents safely",
        "Named PDFs in a shared drive leak clients; keep the issued document in the platform and re-share a link when asked.",
      ],
    ],
    checklist: [
      "No supplier rates or internal notes in client text fields.",
      "Share links have expiry dates and stale ones are revoked.",
      "Only active staff have logins.",
      "Client personal data is collected only where needed.",
    ],
    tips: [
      "Before forwarding anything, ask: would I be comfortable if this client's competitor read it?",
      "Verification links prove a document is genuine; they are safe to share with the client receiving that quote.",
    ],
    mistakes: [
      [
        "One link for the whole family group chat",
        "Group forwarding spreads prices between parties who should not compare them.",
      ],
      [
        "Screenshotting a quote into WhatsApp",
        "Screenshots escape your control and cannot be revoked; send the link instead.",
      ],
    ],
    related: ["share-a-completed-itinerary-with-a-customer", "manage-itinerary-status-and-booking-records"],
  },

  /* ─────────────── F. Subscription and account ─────────────── */
  {
    slug: "understand-your-subscription-plan",
    title: "How to understand your subscription plan",
    summary:
      "Read what your plan includes - itinerary and staff limits, analytics, support level and features - and where those limits are enforced.",
    category: "subscription-account",
    level: "BEGINNER",
    minutes: 7,
    app: ["/subscription/plans", "Compare plans"],
    objectives: [
      "Find the limits and features attached to your current plan.",
      "Compare plans without committing.",
      "Know what happens when you reach a limit.",
    ],
    steps: [
      [
        "Open Subscription",
        "The Plan, usage & billing page shows your current plan, usage bars and what is included.",
      ],
      [
        "Read the usage meters",
        "Itinerary listing limits and staff seats show against the plan ceiling, so you can see how close you are.",
      ],
      [
        "Compare plans",
        "Press Choose a plan or Change plan to see the tiers side by side, including analytics level and support level.",
      ],
      [
        "Check feature availability",
        "Some capabilities are configured at platform level (maps, email, card payments) and appear in the Settings integrations panel.",
      ],
      [
        "Decide deliberately",
        "Move up when usage limits or team growth block you, not when a marketing page tempts you.",
      ],
    ],
    checklist: [
      "I can name my plan and its itinerary and staff limits.",
      "I know my renewal date and billing cycle.",
      "I know which support level my plan carries.",
    ],
    tips: [
      "Prices and entitlements come from the plan catalog in your workspace; anything unclear, ask support before you upgrade.",
      "Unused capacity is not wasted - limits count live records, not history.",
    ],
    mistakes: [
      [
        "Assuming every feature is on every plan",
        "Check the plan comparison page before promising a client a capability.",
      ],
      [
        "Upgrading for a single enquiry",
        "Compare the limits with the work actually queued; a month of unused capacity rarely pays for itself.",
      ],
    ],
    related: ["check-your-subscription-status", "access-plan-features", "renew-or-upgrade-your-subscription"],
  },
  {
    slug: "check-your-subscription-status",
    title: "How to check your subscription status",
    summary:
      "Where to see whether your plan is active, expiring, cancelled or suspended, plus how to reach past invoices.",
    category: "subscription-account",
    level: "BEGINNER",
    minutes: 5,
    app: ["/subscription", "Open subscription"],
    objectives: [
      "Identify your subscription status and what it means for paid features.",
      "Download past invoices for your accounts.",
      "Know what happens to your data if a plan lapses.",
    ],
    steps: [
      [
        "Open Subscription",
        "The status line sits with the plan name and the current billing period.",
      ],
      [
        "Read the period dates",
        "Current period start and end tell you when renewal or expiry falls; expiring soon shows as a warning state.",
      ],
      [
        "Check the invoices",
        "The invoice list on the same page links to a PDF for each billing record.",
      ],
      [
        "Understand cancelled versus suspended",
        "Cancel keeps access until period end; suspension restricts paid access immediately. Paid content rules apply either way.",
      ],
      [
        "Lapsed workspace behaviour",
        "If a subscription expires, the workspace falls back to Starter-level access while your records stay intact.",
      ],
    ],
    checklist: [
      "I know my status and period end date.",
      "I have last year's invoices for accounting.",
      "Payment method is current (card or bank reference where enabled).",
    ],
    tips: [
      "Set a calendar reminder a week before the period end if you intend to change plan rather than auto-renew on the same tier.",
      "Download the invoice PDF as soon as it is issued; accountants ask for it in the last week of the month.",
    ],
    mistakes: [
      [
        "Mistaking cancelled for refunded",
        "Cancelling stops future billing; it does not reverse charges already made.",
      ],
      [
        "Discovering the expiry mid-proposal",
        "Plan-gated features stop when the period ends, not when you next log in, so check status before you issue.",
      ],
    ],
    related: ["renew-or-upgrade-your-subscription", "understand-your-subscription-plan"],
  },
  {
    slug: "access-plan-features",
    title: "How to access features included in your plan",
    summary:
      "Use what you already pay for: paid guides and tutorials, team seats, template capacity, verification and analytics.",
    category: "subscription-account",
    level: "BEGINNER",
    minutes: 6,
    app: ["/help", "Open the Help & Training Center"],
    objectives: [
      "Tell a plan-gated feature apart from a missing feature.",
      "Reach paid written guides and tutorials from your workspace.",
      "Add a team member where seats are available.",
    ],
    steps: [
      [
        "Look at the badge first",
        "Help guides and tutorials show whether they are free, included in your plan or outside it.",
      ],
      [
        "If it says not in your plan",
        "Open Subscription to compare tiers; the message names the plans that include the content.",
      ],
      [
        "Use team seats",
        "Team adds staff logins while your plan has capacity; each member works in the same workspace with their own access.",
      ],
      [
        "Complete verification",
        "Subscription verification holds the documents that let buyers trust your business - submit them once and reuse the status.",
      ],
      [
        "Ask support about grey areas",
        "If a feature is ambiguous, use the contact form; the reply tells you whether it is a plan limit or a product gap.",
      ],
    ],
    checklist: [
      "I have read the guides included in my plan.",
      "Staff seats in use are within my limit.",
      "My verification status is current.",
    ],
    tips: [
      "Free written content stays readable even after a plan lapses, so keep learning materials bookmarked.",
      "Previously downloaded PDFs are ordinary files on your device; they cannot be recalled remotely.",
    ],
    mistakes: [
      [
        "Assuming a locked lesson is broken",
        "A lock is an entitlement message, not an error - check the plan it belongs to.",
      ],
      [
        "Testing a limit in front of a client",
        "Read the remaining capacity in the plan panel at the start of the day rather than when a save is refused.",
      ],
    ],
    related: ["understand-your-subscription-plan", "how-to-log-in-and-find-your-way"],
  },
  {
    slug: "renew-or-upgrade-your-subscription",
    title: "How to renew or upgrade your subscription",
    summary:
      "Change plan, pay by card where enabled or by bank reference, and cancel or resume without losing your records.",
    category: "subscription-account",
    level: "INTERMEDIATE",
    minutes: 8,
    app: ["/subscription", "Open subscription"],
    objectives: [
      "Move between plans safely.",
      "Complete a checkout, including the bank-transfer path.",
      "Cancel at period end or resume before it lapses.",
    ],
    steps: [
      [
        "Choose the new plan",
        "On Subscription press Change plan (or Choose a plan) and select the tier you want.",
      ],
      [
        "Complete checkout",
        "The checkout page shows the order and payment options. Card payment appears when it is configured for the platform; otherwise you submit a bank transfer reference.",
      ],
      [
        "Wait for confirmation",
        "Bank payments are confirmed by our team; the order page lets you reopen or cancel a pending order if plans change.",
      ],
      [
        "Verify the new state",
        "Return to Subscription and confirm the plan name, period dates and updated usage limits.",
      ],
      [
        "Cancel or resume",
        "Use the cancel control to stop at period end; if you cancelled, the resume control restores the plan before expiry.",
      ],
      [
        "Collect the invoice",
        "Download the invoice PDF from the billing list for your records.",
      ],
    ],
    checklist: [
      "New limits are visible on the usage meters.",
      "The invoice for the change is downloaded.",
      "Paid tutorials and guides now show as included.",
    ],
    tips: [
      "Upgrade before a busy season, not during it - limits apply to live records.",
      "If card payment is unavailable on your workspace, that is platform configuration, not a bug; use the bank reference route.",
    ],
    mistakes: [
      [
        "Assuming an upgrade is instant on bank transfer",
        "Confirmation depends on our team seeing your reference; plan for a working day.",
      ],
      [
        "Cancelling and re-subscribing mid-period",
        "Resume is cleaner and preserves the current period.",
      ],
    ],
    related: ["check-your-subscription-status", "understand-your-subscription-plan"],
  },
  {
    slug: "contact-support-and-report-a-problem",
    title: "How to contact support and report a problem",
    summary:
      "Send one useful message instead of three vague ones: what you did, what happened, and which client or trip is affected.",
    category: "subscription-account",
    level: "BEGINNER",
    minutes: 5,
    app: ["/contact", "Open the contact form"],
    objectives: [
      "Reach the right team through the contact form.",
      "Give the details that let support reproduce a problem.",
      "Use the contact card on help and tutorial pages.",
    ],
    steps: [
      [
        "Open the contact page",
        "The form takes your name, email, company, category, plan interest and message; press Send message.",
      ],
      [
        "Describe the reproduction",
        "Say which page, which trip (title or reference) and what you pressed, e.g. Pricing tab - Add item - Save - no row appeared.",
      ],
      [
        "Include the evidence",
        "Paste the exact error text, the browser and device, and the time it happened; add a screenshot when a layout looks wrong.",
      ],
      [
        "Say what is at stake",
        "Mention a client deadline so priority is obvious; do not include passport numbers or card details in the message.",
      ],
      [
        "Use the contact card",
        "Support email and phone are printed on the Help & Training Center and at the bottom of tutorial pages.",
      ],
      [
        "Follow up with the thread",
        "Reply on the same message rather than starting a new one, so history stays together.",
      ],
    ],
    checklist: [
      "Page and trip named.",
      "Error text quoted exactly.",
      "Screenshot attached for visual issues.",
      "No confidential client data in the message.",
    ],
    tips: [
      "One clear report beats three 'is anyone there?' messages.",
      "If a PDF export looks wrong, attach the file - it shows exactly what the renderer produced.",
    ],
    mistakes: [
      [
        "Reporting a symptom with no context",
        "It can't save is unanswerable; what, where, when and which trip is actionable.",
      ],
      [
        "Sending the same report to several channels",
        "Email the support address once with the full detail; split threads make the fix slower for everyone.",
      ],
    ],
    related: ["what-to-do-if-an-itinerary-fails-to-save", "resolve-pdf-download-problems"],
  },

  /* ─────────────── G. Troubleshooting and advanced tips ─────────────── */
  {
    slug: "fix-common-itinerary-creation-mistakes",
    title: "How to fix common itinerary creation mistakes",
    summary:
      "The five mistakes that break most first trips - and the messages the platform gives you when you make them.",
    category: "troubleshooting-tips",
    level: "BEGINNER",
    minutes: 8,
    app: ["/itineraries", "Open the itinerary list"],
    objectives: [
      "Recognise validation messages and what field caused them.",
      "Fix date, traveller and day-count problems before pricing.",
      "Stop the review banner from blocking an issue.",
    ],
    steps: [
      [
        "Dates first",
        "Departure cannot be before arrival, and the day cards are generated from the travel dates - fix the dates before editing days.",
      ],
      [
        "Traveller counts",
        "Adults, children and ages drive per-person pricing; child ages must be 0-17.",
      ],
      [
        "Required title",
        "An itinerary title is required - use a searchable naming convention instead of a placeholder.",
      ],
      [
        "Day completeness",
        "Missing destinations or accommodation make the review list long; fill the days, then price.",
      ],
      [
        "Read the review banner",
        "The Review before issue notice lists outstanding items; clear them one at a time and re-check.",
      ],
      [
        "Save as you go",
        "Every block has its own save button, and unsaved edits vanish when you leave the page.",
      ],
    ],
    checklist: [
      "Dates, travellers and title are set before pricing.",
      "No Review before issue warnings remain.",
      "Each edited form shows a saved confirmation.",
    ],
    tips: [
      "Build in the same order every time: brief, days, inclusions, pricing, proposal. Deviating is where items get missed.",
      "If a form rejects your input and the message is unclear, copy it into a support message verbatim.",
    ],
    mistakes: [
      [
        "Pricing before the route is final",
        "Adding or deleting days invalidates cost quantities; price last.",
      ],
      [
        "Deleting the trip and starting again",
        "The record is usually salvageable: correct the day or cost line that is wrong, then re-issue a proposal version.",
      ],
    ],
    related: ["create-your-first-safari-itinerary", "what-to-do-if-an-itinerary-fails-to-save"],
  },
  {
    slug: "resolve-pdf-download-problems",
    title: "How to resolve PDF download problems",
    summary:
      "When a document will not download or opens blank: what to check in the browser, the itinerary data and the file itself.",
    category: "troubleshooting-tips",
    level: "INTERMEDIATE",
    minutes: 7,
    app: ["/itineraries", "Pick an itinerary"],
    objectives: [
      "Diagnose a blocked or failed download in under a minute.",
      "Understand rate limiting and the image-failure fallback.",
      "Know when the problem is content rather than the exporter.",
    ],
    steps: [
      [
        "Confirm the save first",
        "Documents render from saved data; if a change is missing, the form was never saved.",
      ],
      [
        "Check the browser",
        "Pop-up blockers and strict download settings silently stop files. Allow downloads for the site, then try once more.",
      ],
      [
        "Wait out a rate limit",
        "Many exports in a short window trigger a too-many-requests message; wait a few minutes and retry rather than hammering the button.",
      ],
      [
        "Test image-heavy trips",
        "If rendering with images fails, the platform retries without images so you still get a document. Use the check-the-pdf lesson to find which URLs are at fault.",
      ],
      [
        "Open it elsewhere",
        "If the file downloads but shows blank pages, the viewer is the problem: open in another browser or a PDF app.",
      ],
      [
        "Escalate with detail",
        "Send the trip title, the document type, the time and a screenshot; if the file downloads, attach it.",
      ],
    ],
    checklist: [
      "Data saved before export.",
      "Downloads allowed for the site.",
      "Retried once after any rate-limit message.",
      "Support message contains trip, type and time.",
    ],
    tips: [
      "Use the correct document type - a summary looks empty compared with a full quotation and is often mistaken for a bug.",
      "Preview proposal renders the same content faster than downloading a PDF repeatedly.",
    ],
    mistakes: [
      [
        "Clicking Download PDF ten times",
        "Rapid clicks trigger rate limiting and slow you down further.",
      ],
      [
        "Retrying from another account",
        "Downloads are tied to the workspace that owns the itinerary; sign back in there instead of borrowing a login.",
      ],
    ],
    related: ["troubleshoot-images-that-do-not-display", "download-a-professional-pdf"],
  },
  {
    slug: "what-to-do-if-an-itinerary-fails-to-save",
    title: "What to do if an itinerary fails to save",
    summary:
      "Read the inline message, check the field it points at, keep your text safe and know when to escalate.",
    category: "troubleshooting-tips",
    level: "INTERMEDIATE",
    minutes: 6,
    app: ["/itineraries", "Pick an itinerary"],
    objectives: [
      "Distinguish a validation rejection from a connection failure.",
      "Avoid losing long day descriptions when a save fails.",
      "Confirm a save actually landed.",
    ],
    steps: [
      [
        "Read the message under the form",
        "Errors appear inline beneath the fields rather than as a popup - the wording usually names the field at fault.",
      ],
      [
        "Fix the obvious rejections",
        "Title required, departure before arrival, child ages outside 0-17, invalid email or URL formats.",
      ],
      [
        "Check your connection",
        "A dropped connection shows a failure notice with a Try again control on upload flows; text forms simply show no success message.",
      ],
      [
        "Protect long text",
        "Copy a long day description into a note before retrying, so a failed attempt cannot lose it.",
      ],
      [
        "Confirm the save",
        "Reload the itinerary and check the value persisted - do not trust the click alone.",
      ],
      [
        "Escalate precisely",
        "If a valid save keeps failing, report the trip, the tab, the exact text or number and the time.",
      ],
    ],
    checklist: [
      "Inline message read and addressed.",
      "Value verified after a reload.",
      "Long text preserved outside the form during retries.",
    ],
    tips: [
      "There is no autosave, so save each block deliberately; treat every form as having its own save button.",
      "Character-heavy custom fields can be trimmed without losing meaning - keep the client-facing text tight.",
    ],
    mistakes: [
      [
        "Navigating away after a failed save",
        "Leaving the page discards the unsaved fields; stay, fix and retry.",
      ],
      [
        "Repeating the same failed save",
        "Read the message first: a validation error needs a field change, only a network or session error is worth repeating.",
      ],
    ],
    related: ["fix-common-itinerary-creation-mistakes", "contact-support-and-report-a-problem"],
  },
  {
    slug: "troubleshoot-images-that-do-not-display",
    title: "How to troubleshoot images that do not display",
    summary:
      "Why a photograph shows in one place and not another, and how to fix hotlinked, blocked or wrongly linked images.",
    category: "troubleshooting-tips",
    level: "INTERMEDIATE",
    minutes: 6,
    app: ["/library", "Open the library"],
    objectives: [
      "Confirm an image URL is a direct, public file address.",
      "Diagnose hotlink protection and expiring links.",
      "Know the difference between hero, day and library images.",
    ],
    steps: [
      [
        "Test the URL directly",
        "Paste the address into a private browser window. If it asks you to log in or shows a page, it is not a direct image link.",
      ],
      [
        "Check it ends in an image type",
        "Direct links usually end in .jpg, .jpeg, .png or .webp - a Drive or Dropbox sharing page does not.",
      ],
      [
        "Rule out hotlink protection",
        "Some hosts allow images on their own site but refuse other referrers, so a picture works in your browser and fails in the PDF.",
      ],
      [
        "Avoid temporary links",
        "Signed URLs with expiry parameters break later; host the file at a stable address.",
      ],
      [
        "Confirm where each field shows",
        "Hero photograph covers the document, the Images field on a day card illustrates that day, and library item images follow the reusable item.",
      ],
      [
        "Re-export and check",
        "Download the PDF again and inspect the pages; if the export fell back to no images, re-test after fixing the URLs.",
      ],
    ],
    checklist: [
      "Every image URL opens in a private window.",
      "Files are reasonably sized and in web formats.",
      "PDF pages show the expected photographs.",
    ],
    tips: [
      "Store your working images in one album or folder with stable addresses, then reuse them across library items.",
      "Phone photos are fine - clients trust real property pictures more than glossy stock.",
    ],
    mistakes: [
      [
        "Uploading to a social post and linking that",
        "Social CDN addresses rotate and expire; use your own storage.",
      ],
      [
        "Linking an album that needs a login",
        "Private storage addresses open for you but not for the renderer; use the direct image link.",
      ],
    ],
    related: ["add-destination-photographs", "resolve-pdf-download-problems"],
  },
  {
    slug: "build-templates-and-library-items-for-reuse",
    title: "How to create itineraries faster using reusable workflows",
    summary:
      "Turn your best trips into templates and your recurring services into library items, so quoting a familiar circuit takes an hour, not a day.",
    category: "troubleshooting-tips",
    level: "ADVANCED",
    minutes: 10,
    featured: true,
    app: ["/templates", "Open templates"],
    objectives: [
      "Save a proven trip as a template and start a new itinerary from it.",
      "Build a library of activities, lodges and services to drop into days.",
      "Standardise defaults so the whole team quotes the same way.",
    ],
    steps: [
      [
        "Save your best trip",
        "Open the finished itinerary and press Save template with a circuit-based name.",
      ],
      [
        "Start from it",
        "Templates page: press Start an itinerary, then set the client, dates and travellers for the new enquiry.",
      ],
      [
        "Build the library",
        "Library → + Add a library item stores a service with description and image URL; edit it, or set Active/Hidden as your offer changes.",
      ],
      [
        "Drop services into days",
        "On a day card, press Add from library to attach a saved activity, then adjust dates and quantities.",
      ],
      [
        "Reuse structure inside a trip",
        "Duplicate a day card, or use Copy to end to repeat a block of days.",
      ],
      [
        "Standardise your numbers",
        "Set default markup, deposit, tax and currency in Settings so each new trip starts from your house rules.",
      ],
      [
        "Review prices every time",
        "Templates carry structure, not guaranteed rates - check cost items against current supplier sheets before issuing.",
      ],
    ],
    checklist: [
      "Top five circuits exist as templates.",
      "Library contains the services you sell most, with images.",
      "Pricing defaults set in Settings.",
      "Every reused quote had its costs re-checked.",
    ],
    tips: [
      "Keep template names boring and searchable: circuit, length, season.",
      "Hide unused library items instead of deleting them; suppliers come back into contract.",
    ],
    mistakes: [
      [
        "Templates nobody maintains",
        "Assign an owner per season and refresh the dates and rates in the template itself.",
      ],
      [
        "Reusing a template without changing the client",
        "Always re-point the Client field first, or the trip lands in the wrong history.",
      ],
    ],
    related: ["duplicate-an-itinerary-for-a-new-client", "add-activities-and-experiences"],
  },
  {
    slug: "best-practices-for-professional-safari-proposals",
    title: "Best practices for producing professional safari proposals",
    summary:
      "The habits that win bookings: clear scope, honest pricing, one visual identity and a decision the client can actually take.",
    category: "troubleshooting-tips",
    level: "ADVANCED",
    minutes: 11,
    featured: true,
    app: ["/itineraries", "Pick an itinerary"],
    objectives: [
      "Structure a proposal so a client can decide in one read.",
      "Present price transparently enough to defend it.",
      "Close with clear next steps and validity.",
    ],
    steps: [
      [
        "Open with the client's trip, not your company",
        "Use the client-facing introduction to reflect their request back at them in three sentences.",
      ],
      [
        "Make the day-by-day scannable",
        "One clear day title, four or five sentences, one good image, and the practical facts: stay, meals, driving time.",
      ],
      [
        "Say what is included and excluded in plain words",
        "Complete the Inclusions & policies tab; vague exclusions are where disputes are born.",
      ],
      [
        "Present price with structure",
        "Per-person price, what it covers, deposit to hold, balance date, validity period, single supplement where relevant.",
      ],
      [
        "Show you are a real business",
        "Keep logo, brand colour and contacts current, and complete verification so buyers can trust the workspace.",
      ],
      [
        "Proofread as a document",
        "Read the preview once without editing - spelling and duplicate lodge names destroy confidence faster than price.",
      ],
      [
        "End with one next step",
        "Issue the proposal, share the expiring link and state exactly what you need back and by when.",
      ],
      [
        "Follow up on the record",
        "Work from Client activity and dashboard conversion figures rather than memory.",
      ],
    ],
    checklist: [
      "Client can see price, inclusions, exclusions and next step on one read.",
      "No internal notes, supplier names or cost breakdowns in client text.",
      "Version, validity and share expiry are deliberate.",
      "Numbers in the PDF match the Pricing tab.",
    ],
    tips: [
      "Winning proposals answer two questions: is this the trip I want, and can I trust this operator with my money?",
      "Speed plus completeness beats polish; a full quote within 24 hours usually outranks a beautiful one in four days.",
    ],
    mistakes: [
      [
        "Hiding the deposit",
        "If the payment ask is buried, the client delays; make deposit and balance dates visible.",
      ],
      [
        "Quoting without validity",
        "Rates and availability move; an undated quote invites a price argument months later.",
      ],
    ],
    related: ["review-and-verify-a-safari-quotation", "share-a-completed-itinerary-with-a-customer"],
  },
];
