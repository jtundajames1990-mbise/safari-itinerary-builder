# Things To Do and Safaris Marketplace — Tour Operator Itinerary Builder

A multi-tenant workspace for safari and experiences operators: build day-by-day itineraries, price them with a transparent rule engine, issue versioned proposals, share them through secure client links, and manage the resulting bookings and payments.

Built with Next.js 15 (App Router, React 19), TypeScript, Tailwind CSS, Prisma, SQLite (local), and `@react-pdf/renderer`.

---

## 1. Quick start

Requirements: Node.js 20+ and npm.

```bash
npm install
npm run db:setup     # applies migrations + seeds the demo workspace and marketplace library
npm run dev          # http://localhost:3000
```

Demo sign-in (created by the seed):

- **Email:** `demo@serengeti-trails.co`
- **Password:** `safari1234`

Other scripts:

| Command | Purpose |
| --- | --- |
| `npm run typecheck` | TypeScript strict check |
| `npm run lint` | ESLint (Next core-web-vitals + TypeScript rules) |
| `npm test` | Vitest suite (pricing, dates, workflow, tokens, RBAC) |
| `npm run build` / `npm start` | Production build and server |
| `npm run db:migrate` | Create/apply a dev migration |
| `npm run db:deploy` | Apply committed migrations only |
| `npm run db:seed` | Re-seed demo operator + public marketplace library items |

If you prefer a completely clean local database: `npx prisma migrate reset --force` (drops data, re-applies migrations, re-runs the seed). This is destructive to local data only.

---

## 2. Environment variables

`.env.example` documents every key. Copy it to `.env` and adjust.

| Variable | Required | Notes |
| --- | --- | --- |
| `DATABASE_URL` | Yes | Default `file:./dev.db` (SQLite under `prisma/`). |
| `AUTH_SECRET` | Yes | HS256 signing key for the session JWT. Generate with `openssl rand -base64 32`. Never commit real values. |
| `APP_URL` | Yes | Public base URL used when composing share links and public PDF links. |
| `GOOGLE_MAPS_API_KEY` | No | Optional. The settings page only shows whether it is configured (never its value). Without it the Route tab works in manual mode with a clear notice. |
| `SMTP_URL`, `EMAIL_FROM` | No | Optional email transport. When unset, outbound messages are written to the server log as `[email:pending-transport]` — nothing is actually delivered. |
| `STRIPE_SECRET_KEY` | No | Optional payment gateway placeholder. Manual payment ledger works fully without it. |

No `.env` secret is ever rendered into the UI or returned by an API. The Settings page reads only boolean presence checks for optional integrations.

---

## 3. Features delivered

### Workspace, auth and tenancy
- Register a new operator workspace (`Company name`, `Your name`, `Email`, `Password`) or sign in. Passwords hashed with bcryptjs; sessions are HS256 JWTs in an `httpOnly`, `SameSite=Lax` cookie.
- Roles stored on `User` (`OPERATOR` / admin roles) with helpers in `src/lib/rbac.ts`.
- Every query, server action and route handler is scoped to `session.operatorId`. Cross-tenant access was smoke-tested: a second registered operator got `404` on the demo operator's itinerary and booking pages and `401` on the operator PDF route, with empty Itineraries / Clients / Bookings / Templates lists and zeroed dashboard stats.
- Audit log entries for material mutations (itinerary, proposal, share link, booking, payment, library, template, settings).
- In-memory rate limiting on public token pages and public PDF routes (per token prefix + IP).

### Live dashboard
- Greeting with operator name; counts of total itineraries, drafts, proposals sent, accepted proposals, confirmed bookings; quoted revenue and pending payments computed live from the database. No invented statistics: a fresh workspace shows a "Your studio is ready" empty state.

### Itinerary wizard and builder
- Three-step wizard (`Trip & client` → `Travellers & dates` → `Preferences`) with server-side validation, unique reference generation (`SAF-YYYY-XXXXX`), optional saved or brand-new client, traveller counts, dates, regions, currency, hero image, internal notes.
- Builder tabs: `Overview`, `Days`, `Route`, `Pricing`, `Inclusions & policies`, `Proposal`.
- **Days tab**: add/duplicate/delete/reorder days, copy a day from another itinerary to the end, per-day destination/route/description/times/meal plan/accommodation/room type/vehicle/guide/distance/duration/park visits/optional activities/images/included/excluded services/traveller notes/meal checkboxes; activities list with add, remove, optional flag, and one-click `Add from library`.
- **Route tab**: ordered destinations with manual distance/duration, route notes, and a graceful fallback panel when no maps provider is configured.
- **Pricing tab**: cost items (label, category, basis, unit price, quantity/nights/days, notes) editable inline and deletable; full pricing rule form; live selling-price summary (cost per traveller, markup, discounts, fees, tax inclusive/exclusive, deposit, balance, margin).
- **Inclusions & policies**: inclusions/exclusions (one per line), accommodation & meal plan, transport, park fees, booking conditions, payment schedule, cancellation & refund policy, child policy, luggage, clothing & equipment, health, important notes, emergency contact. Nothing is pre-written: empty fields are omitted from the client proposal and PDFs, so no legal or policy text is invented.
- **Proposal tab**: issue proposal versions with a frozen snapshot; each issue validates completeness and records the selling summary at issue time.

### Pricing engine (`src/lib/pricing.ts`)
- Markup on cost (margin derived), percentage or fixed discount, operator-defined tax rate with tax-inclusive or tax-exclusive mode, percentage/fixed/per-person fees, single supplement and single traveller count, configurable deposit %, optional authorized price override that requires a reason and is audited.
- Cost bases: `PER_PERSON`, `PER_ADULT`, `PER_CHILD`, `PER_ROOM_NIGHT` ((quantity ?? 1) × (nights ?? trip nights)), `PER_VEHICLE_DAY` ((quantity ?? 1) × (days ?? trip days)), `PER_ACTIVITY`, `PER_GROUP`, `PER_TRIP`, `CUSTOM`.
- Note on per-person bases: `PER_PERSON`, `PER_ADULT` and `PER_CHILD` multiply the traveller count only (not by nights/days). For per-person-per-day charges (e.g. park fees per person per day) use `CUSTOM` with `quantity = travellers × days` (or `PER_ACTIVITY` for a per-traveller activity fee, with explicit quantity editable). This is covered by unit tests in `src/lib/__tests__/pricing.test.ts`.
- All money is handled in minor-unit-safe floating arithmetic with rounding helpers; currency formatting in `src/lib/format.ts`.

### Clients, library and templates
- **Clients**: add, edit, search; contacts are strictly operator-scoped.
- **Library**: public marketplace items (seeded destinations, activities, representative lodge/vehicle/guide entries) are read-only; operators can add their own items (name, category, location, description, image URL, duration, suggested price, currency, supplier, supplier contact, included services, operational notes), edit them, or `Hide` / `Show` them. `Add from library` inside a day uses only active items visible to the operator.
- **Templates**: save any itinerary as a template (snapshot of days, activities, cost items, pricing rules, terms); create a new itinerary from a template with a start date (days and cost-item day links are remapped, unique reference generated), or delete templates.

### Proposals, secure share links and client decisions
- Issuing a proposal freezes a snapshot (`src/lib/proposal.ts`) so later edits never mutate what the client saw.
- Share links use a random 256-bit token; only a SHA-256 hash is stored. The raw link is displayed once in the UI with a `Copy` button. Expiry is selectable (7/14/30 days or no expiry); links can be revoked; `lastAccessedAt` is tracked.
- Public page `/p/[token]` renders the editorial proposal (forest green, ivory, muted gold): hero, highlights, narrative, route summary, day-by-day, included/excluded, price summary, policies — using only the frozen snapshot. Expired/revoked/unknown tokens show a safe message; responses are rate-limited.
- Client can `Accept proposal`, `Request changes` (with a message) or `Decline` (optional reason). Actions update the proposal status, record feedback, notify the operator, and advance the itinerary workflow (`ACCEPTED` → `BOOKING_PENDING`).
- Public PDF downloads (`/api/pdf/public/[token]/{itinerary|quotation|summary}`) render from the snapshot only.

### Bookings and payments
- When workflow setting "Acceptance creates a booking" is on, acceptance creates a `PENDING` booking; otherwise the operator can click `Create booking record` from the Proposal tab once accepted.
- Booking detail page: trip total, paid, balance and deposit cards; record a payment (amount, method, due date, reference, notes) as `DUE`, then `Mark paid` or delete; `Confirm booking`, `Mark trip completed`, and cancel with a mandatory reason.
- `Confirm booking` respects the workflow toggle "Require recorded deposit before confirming": it blocks with an explicit message naming the shortfall until paid payments cover the deposit.
- Workflow transitions are validated server-side by `src/lib/workflow.ts` and mirrored to the itinerary.
- Booking page exports `Confirmation PDF` and `Invoice PDF` (invoice is hidden for cancelled bookings and the route rejects them).

### PDF exports (`@react-pdf/renderer`, Node runtime)
- Five document types: `itinerary`, `quotation`, `summary`, `confirmation`, `invoice`.
- Operator routes: `/api/pdf/[docType]/[itineraryId]` — session required, tenant-scoped, records a `Document` row; returns inline PDF; `404` for unknown itinerary, `401` without session.
- Public routes: `/api/pdf/public/[token]/[docType]` — only `itinerary`, `quotation`, `summary`; token-hash lookup; `404` unknown, `410` expired/revoked; rate-limited.
- Quotation uses the latest issued proposal snapshot when present, otherwise builds a fresh snapshot; confirmation/invoice require a booking.
- Styled ivory/forest/gold. Every document carries the **Things To Do and Safaris Marketplace** name and geometric brand logo in the header and footer, plus the operator's name, contact details, and operator logo when a **Logo URL** is set in Settings.
- **QR codes** appear on the **Detailed itinerary** and **Invoice** PDFs, in the top-right of page 1:
  - Operator-generated itinerary and invoice: `Scan to verify` → links to the branded public verification page `/verify/<itineraryId>?d=…&r=…&t=…`, signed with an HMAC so only genuine documents resolve. The page shows the document type, reference, journey title, travel dates and operator contact details.
  - Public itinerary PDF (downloaded from a share link): `Scan to view` → links directly to the public proposal page `/p/<token>`.
- Marketplace brand assets live in `public/brand/` (`things-to-do-and-safaris.svg` and `.png`) and are embedded into PDFs as data URIs so they render even when remote images fail. Replace the PNG with your own artwork (same filename) to change the document logo. Images can be retried without remote images if fetching fails; the brand mark and QR code are always retained.

### Notifications and audit
- `notify()` upserts notifications with a `dedupeKey` (e.g. booking confirmed, client accepted/declined/requested changes, proposal issued/revoked).
- Proposal email dispatch is recorded in the log via `[email:pending-transport]` when no SMTP transport is configured.

---

## 4. Database and migrations

- Schema: `prisma/schema.prisma` (SQLite provider; enums and JSON stored as validated strings/text).
- Committed migration: `prisma/migrations/20261214101340_init/migration.sql`.
- Models: `Operator`, `User`, `Client`, `Itinerary`, `ItineraryDay`, `DayActivity`, `CostItem`, `Supplier`, `LibraryItem`, `Template`, `Proposal`, `ProposalShareToken`, `ClientFeedback`, `Booking`, `Payment`, `Document`, `AuditLog`, `Notification`.
- `prisma/seed.ts` upserts the demo operator `Serengeti Trails Co.` (USD, 20% default markup, 30% deposit, 0% tax) and the demo user, and recreates 16 public marketplace library items (5 destinations, 5 activities, 3 representative accommodation entries, 4x4 Land Cruiser, English-speaking driver-guide, sundowner experience). It does not create fake itineraries or statistics.
- For a hosted production database, switch the datasource provider to PostgreSQL, point `DATABASE_URL` at it, regenerate the initial migration, and run `npm run db:deploy`.

---

## 5. Files created

| Area | Paths |
| --- | --- |
| Config | `package.json`, `tsconfig.json`, `next.config.ts`, `tailwind.config.ts`, `postcss.config.mjs`, `eslint.config.mjs`, `vitest.config.ts`, `.env.example` |
| Prisma | `prisma/schema.prisma`, `prisma/migrations/20261214101340_init/`, `prisma/seed.ts` |
| Domain libs | `src/lib/constants.ts`, `dates.ts`, `pricing.ts`, `itinerary-pricing.ts`, `workflow.ts`, `tokens.ts`, `rbac.ts`, `auth.ts`, `db.ts`, `audit.ts`, `notify.ts`, `rate-limit.ts`, `validation.ts`, `format.ts`, `proposal.ts`, `payments.ts`, `templates.ts` |
| Tests | `src/lib/__tests__/pricing.test.ts` (21), `workflow.test.ts` (6), `tokens.test.ts` (5), `dates.test.ts` (5), `rbac.test.ts` (3) |
| App shell/auth | `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`, `src/app/(auth)/actions.ts`, `layout.tsx`, `login/page.tsx`, `register/page.tsx`, `src/components/auth-form.tsx` |
| Operator workspace | `src/app/(app)/layout.tsx`, `actions.ts`, `dashboard/page.tsx`, `itineraries/page.tsx`, `itineraries/new/{page,wizard,actions}.tsx`, `itineraries/[id]/{page,actions}.ts`, `clients/`, `library/`, `templates/`, `bookings/`, `settings/`, `src/components/sidebar.tsx`, `ui.tsx` |
| Builder UI | `src/components/builder/{overview-form,days-tab,route-tab,pricing-tab,terms-form,proposal-tab}.tsx`, `types.ts` |
| Proposal & public | `src/components/proposal-view.tsx`, `src/app/preview/[id]/page.tsx`, `src/app/p/[token]/{page,actions,public-actions}.tsx` |
| PDFs | `src/components/pdf/document.tsx`, `src/app/api/pdf/[docType]/[itineraryId]/route.ts`, `src/app/api/pdf/public/[token]/[docType]/route.ts` |
| Marketplace brand & QR verification | `src/lib/brand.ts`, `src/lib/verify.ts`, `public/brand/things-to-do-and-safaris.{svg,png}`, `src/app/verify/[itineraryId]/page.tsx` |

---

## 6. Verification summary

| Check | Result |
| --- | --- |
| `npm run typecheck` | Pass (strict, no errors) |
| `npm run lint` | Pass (0 errors, 0 warnings; generated `next-env.d.ts` ignored) |
| `npm test` | 5 files, 40 tests passed |
| `npm run build` | Pass; all routes compiled |
| Browser smoke test (demo operator) | Login, dashboard, library, templates, bookings, settings all render; full happy path completed (see below) |
| Tenant isolation | Second workspace "Kilima Journeys" registered via UI: dashboard empty state, zero itineraries/clients/bookings/templates; demo itinerary and booking URLs return 404; operator PDF without session returns 401. Scratch workspace removed afterwards. |
| PDF endpoints (demo operator) | All five types returned `200 application/pdf`; unknown itinerary `404`; unauthenticated `401`; invalid public token `404` |
| Branding & QR | All five PDF types carry the Things To Do and Safaris Marketplace name and logo plus operator details; itinerary and invoice show a scannable QR; `/verify/<id>` validates genuine signed links (`200`) and rejects tampered tokens; public itinerary PDF QR points to `/p/<token>` |

Happy path exercised end-to-end in the in-app browser + HTTP checks:
1. Created itinerary `SAF-2026-QFTFP` (7 days, 10–16 Feb 2027, client Jonas Weber), saved Day 1, added and edited cost items (total cost $4,940 → selling $5,928, deposit $1,778.40, margin 16.67%), saved inclusions/policies.
2. Issued proposal v1, created a share link (raw token shown once, expires in 14 days), opened the public proposal page, accepted it as the client → proposal `ACCEPTED`, itinerary `BOOKING_PENDING`, booking created `PENDING`.
3. Booking detail: confirming before deposit was blocked with the exact shortfall message; recorded a $1,778.40 payment, marked it paid, confirmed the booking (balance $4,149.60 shown), downloaded all five PDFs.
4. Saved the trip as a template and created a new itinerary from it (`SAF-2026-MDYHG`, 7 days, $5,928 carried over).
5. Dashboard live stats matched the database (2 itineraries, 1 draft, 1 proposal sent, 1 client-approved, 1 confirmed, quoted revenue $5,928, conversion 100%).

---

## 7. Known limitations and integration status

- **Maps / routing**: no external mapping provider is wired. The Route tab works with manual distance and duration fields plus an itinerary-order overview, and shows a clear notice when `GOOGLE_MAPS_API_KEY` is absent.
- **Email delivery**: no SMTP transport is implemented. Notifications are stored in-app and proposal/booking messages are logged with `[email:pending-transport]`; operators share links manually via the one-time link + `Copy`.
- **Payments**: manual ledger only (record due payments, mark paid). Stripe is a placeholder integration indicator; no card charging occurs.
- **Per-person cost bases**: `PER_PERSON` / `PER_ADULT` / `PER_CHILD` count travellers once, not per day; use `CUSTOM` with explicit quantity for person-day fees such as park fees. This is intentional and unit-tested.
- **Library seed content**: accommodation, vehicle and guide entries are clearly named representative placeholders with no prices, availability or invented supplier claims. Operators should curate their own items.
- **Legal and policy text**: never generated. Empty policy fields are omitted from proposals and PDFs; operators supply their own authorised terms.
- **Database**: SQLite is used for local simplicity. For a multi-instance production deployment, migrate to PostgreSQL and replace the in-memory rate limiter/audit log storage as needed.
- **Secrets**: `.env` is git-ignored; the Settings page never displays secret values, only whether optional integrations are configured. The demo password in this README is a local seed credential only.

---

## 8. Step-by-step operator guide (click-by-click)

All button names below match the exact labels in the interface.

### A. Sign in or create your workspace

1. Open `http://localhost:3000`. You are redirected to the sign-in screen.
2. To use the seeded demo workspace: enter `demo@serengeti-trails.co` in **Email**, `safari1234` in **Password**, and click **Sign in**.
3. To start a new company: click **Create an operator account**, or go to `/register`.
4. Fill **Company name** (e.g. your operator name), **Your name**, **Email**, and **Password** (at least 8 characters), then click **Create workspace**.
5. You land on **Dashboard**. A brand-new workspace shows "Your studio is ready" until you create your first itinerary.

### B. Set up company profile and defaults

1. In the left sidebar click **Settings** (on mobile: tap **Menu**, then **Settings**).
2. Under **Company profile & defaults** fill **Company name**, **Email**, **Phone**, **Website**, **Logo URL**, **Address**, **Brand colour** (colour picker), **Currency**, **Default markup %**, **Default deposit %**, **Tax rate %**, and optionally **Standard terms text** (only text you are authorised to use).
3. Click **Save company profile**.
4. Under **Proposal & booking workflow**:
   - Tick **Acceptance creates a booking** if client acceptance should automatically open a booking.
   - Tick **Require recorded deposit before confirming** to block confirmation until paid payments cover the deposit.
   - Set **Proposal validity (days)** (1–365) shown to clients as the review window.
5. Click **Save workflow**.
6. Review the integration cards below: they show only whether Maps, Email and Payments are configured — never the secret values. No action is needed to use manual routing, in-app notifications and the manual payment ledger.

### C. Build your reusable library (optional)

1. Click **Library** in the sidebar.
2. Marketplace items are read-only and tagged **Marketplace**.
3. To add your own item, click **+ Add a library item**, fill **Name \***, **Category**, **Location**, **Description**, **Image URL**, **Duration (minutes)**, **Suggested price**, **Currency**, **Supplier**, **Supplier contact**, **Included services**, **Operational notes**, leave **Active** ticked if it should be available immediately, then click **Add to library**.
4. To edit an item you own: click **Edit** on its card, change fields, click **Save item**.
5. To hide/show an owned item without deleting it: click **Hide** or **Show**.
6. Use the category chips and search box to filter the library.

### D. Add clients (optional)

1. Click **Clients** in the sidebar.
2. Under **Add a client** fill **Name** (required), **Email**, **Phone**, **Country**, **Notes**, then click **Add client**.
3. To update a client later, click **Edit details**, change fields, and click **Save**.

### E. Create a new itinerary

1. Click **Create itinerary** in the sidebar (or the **Create itinerary** button on Dashboard).
2. Step 1 — **Trip & client**: fill **Itinerary title \*** (required), choose an **Existing client** in the dropdown or enter a **New client name / Client email / Client phone**, optionally write a **Client-facing introduction**, then click **Continue**.
3. Step 2 — **Travellers & dates**: set **Adults \***, **Children** (and **Children's ages** if any), **Arrival date \***, **Departure date \***, **Destination country \***, **Regions & destinations**, then click **Continue**.
4. Step 3 — **Preferences**: choose **Travel style \***, **Preferred language**, **Currency \***, optional **Hero photograph URL**, optional **Internal notes**, then click **Create itinerary**.
5. The new itinerary opens in the builder with tabs: **Overview**, **Days**, **Route**, **Pricing**, **Inclusions & policies**, **Proposal**. The header shows the reference, client, dates, live selling price, and buttons **Preview proposal**, **Download PDF** and **Proposal**.

### F. Fill trip details (Overview tab)

1. Open the **Overview** tab.
2. Adjust **Trip information** fields as needed: title, client, contact fields, travellers, dates, **Regions**, travel style, currency, images, notes.
3. Click **Save trip details**.

### G. Build the day-by-day plan (Days tab)

1. Open the **Days** tab. Days are pre-generated from the trip date range; if there are none, click **+ Add day** (or **+ Add another day** at the bottom).
2. On each day card fill as applicable: **Day title**, **Destination**, **Route**, **Daily description**, **Start time**, **End time**, **Meal plan**, **Accommodation**, **Room type**, **Vehicle**, **Guide / tour leader**, **Driving distance (km)**, **Driving duration (min)**, **Park visits**, **Optional activities**, **Images (one URL per line)**, **Included services**, **Excluded services**, **Traveller notes**, and tick **Breakfast**, **Lunch**, **Dinner**, **Packed lunch**.
3. Click **Save day**.
4. To add an activity to the day:
   - Under **Activities & experiences** fill **Activity name**, **Category**, **Time**, **Minutes**, **Location**, **Notes**, tick **Optional** if it is optional, then click **Add activity**. Or
   - choose an item under **Add from your library** and click **Add from library**.
5. To remove an activity, click **Remove** next to it.
6. Reorder days with the up/down arrow buttons on each day header; click **Duplicate** to clone a day; click **Delete** and confirm to remove it (later days renumber).
7. To reuse a day from another itinerary: in **Copy a day from another itinerary** choose the source day and click **Copy to end**.

### H. Plan the route (Route tab)

1. Open the **Route** tab.
2. Destinations appear in itinerary order with editable **Destination**, **Distance (km)**, **Drive time (minutes)** and **Route notes**.
3. Enter values manually and click **Save route**. If no maps key is configured, the tab explains that routing data is unavailable and manual entry is the fallback.

### I. Price the trip (Pricing tab)

1. Open the **Pricing** tab and review the **Cost breakdown** table (units, unit price, cost).
2. Under **Add cost item** fill **Label \***, **Category**, **Basis**, **Unit price**, optionally **Quantity**, **Nights**, **Days**, **Notes**, then click **Add item**.
   - Basis guide: **PER_ROOM_NIGHT** multiplies rooms by nights (or trip nights); **PER_VEHICLE_DAY** multiplies vehicles by days (or trip days); **PER_PERSON / PER_ADULT / PER_CHILD** multiply traveller count only; **PER_ACTIVITY** defaults to traveller count; **PER_GROUP / PER_TRIP** are one unit; **CUSTOM** uses the explicit quantity. For per-person-per-day fees such as park fees, choose **CUSTOM** and set **Quantity** to travellers × days.
3. To change an item, click **Edit**, adjust the fields, click **Save**. To remove it, click **Delete**.
4. Under **Pricing rules** set **Markup** (%), **Discount type** (**Percentage** or **Fixed amount**), **Discount**, **Tax rate** (%), tick **Prices include tax** if your prices already include tax, **Deposit** (%), **Percentage fee**, **Fixed fee**, **Per-person fee**, **Single supplement**, **Single travellers**.
5. Only if a documented exception applies: enter **Override total** and a mandatory **Reason \*** (recorded in the audit trail and shown in the UI). Leave empty to disable.
6. Click **Save pricing rules**. The live summary shows selling price, cost per traveller, base selling, taxes, deposit, balance and margin.

### J. Add inclusions, exclusions and policies (Inclusions & policies tab)

1. Open **Inclusions & policies**.
2. Complete only the fields you are authorised to define: **What's included** and **What's excluded** (one per line), **Accommodation & meal plan**, **Transport arrangements**, **Park fees**, **Booking conditions**, **Payment schedule**, **Cancellation & refund policy**, **Child policy**, **Luggage guidance**, **Clothing & equipment**, **Health & travel preparation**, **Important travel notes**, **Emergency contact**.
3. Click **Save inclusions & policies**. Empty fields are omitted from the proposal and PDFs — the system never invents legal text.

### K. Preview, issue and share the proposal (Proposal tab)

1. Optionally click **Preview proposal** in the header to open the editorial client view, or **Download PDF** for the detailed itinerary PDF (from this itinerary).
2. Open the **Proposal** tab. The **Issue proposal** card lists any blockers; resolve them (in the other tabs) if the button is disabled.
3. Click **Issue proposal v1** (subsequent issues show **Issue proposal v2**, etc.). This freezes a snapshot of the current content and selling price.
4. In **Secure share links**, choose **Expires** (**In 7 days**, **In 14 days**, **In 30 days**, or **No expiry**) and click **Create share link**.
5. Copy the one-time link immediately using **Copy** (it is not stored in raw form and cannot be shown again). Send it to your client through your own channel.
6. To disable a link, click **Revoke** in the **Secure share links** table.
7. The **Versions** table shows every issued version (version, issued date, selling, status); **Client activity** records acceptances, change requests and declines.

### L. What the client sees and does

1. The client opens the share link (`/p/<token>`) and sees the frozen proposal in the editorial layout with a **Download PDF** button.
2. Under **Your decision** the client can:
   - Enter **Your name (optional)**, tick the **I accept this proposal** checkbox, and click **Accept proposal** → proposal becomes accepted; itinerary moves to booking-pending; a booking is created automatically if your workflow toggle is on.
   - Click **Request changes**, write **What would you like to change?** and optional name, then click **Send change request**.
   - Click **Decline**, optionally add a **Reason (optional)**, then click **Decline proposal**.
3. Expired, revoked or unknown links show a safe notice; public PDF links for expired/revoked tokens return `410`.

### M. Manage the booking and payments

1. In the sidebar click **Bookings**, then open the booking by clicking its card. (If your workflow has "Acceptance creates a booking" turned off, open the itinerary's **Proposal** tab and click **Create booking record** once the client has accepted.)
2. Booking detail shows **Trip total**, **Paid**, **Balance**, **Deposit**, and the **Payment ledger**.
3. Under **Record a payment** enter **Amount \***, choose **Method**, optionally **Due date**, **Reference**, **Notes**, then click **Add payment**. It is recorded as due.
4. In the ledger click **Mark paid** on a due payment (or delete it with the delete button if recorded in error).
5. Under **Booking workflow**:
   - When the status is pending, click **Confirm booking**. If "Require recorded deposit before confirming" is on and paid deposits are short, the page explains the exact amount still required — record and mark the deposit paid first.
   - When confirmed, click **Mark trip completed** after travel.
   - To cancel, open the cancel section, enter a **Cancellation reason \***, and click **Confirm cancellation**.
6. Use **Open itinerary**, **Client preview**, **Confirmation PDF** and **Invoice PDF** from the booking header. **Invoice PDF** is hidden for cancelled bookings. The itinerary header also offers **Preview proposal** and **Download PDF**.
7. The **Detailed itinerary** and **Invoice** PDFs include a QR code in the top-right corner of page 1. Scanning the `Scan to verify` code opens the branded verification page showing the reference, document type, journey title, travel dates and your operator contact details. Every PDF header and footer displays **Things To Do and Safaris Marketplace** with its logo and your operator name. To add your own operator logo, go to **Settings**, paste a public HTTPS image URL into **Logo URL**, and click **Save profile**.

### N. Save and reuse templates

1. Click **Templates** in the sidebar.
2. Under **Save an itinerary as a template**, choose the **Itinerary**, enter a **Template name** (and optional **Description**), then click **Save template**.
3. Each template card previews destinations and the first days. Click **Start an itinerary** on a template card, set the **Start date \*** and optional new **Trip title**, then click **Create itinerary** — days, activities, cost items, pricing rules and policies are copied into a new itinerary.
4. To remove a template, click **Delete** on its card.

### O. Check studio performance

1. Click **Dashboard** in the sidebar.
2. Review live cards for total itineraries, proposals sent, client-approved count, confirmed bookings, quoted revenue, pending payments and conversion. Cards link through to the relevant itineraries, bookings and quick actions (**Create itinerary**, **Create quotation**, **Manage clients**, **Manage templates**).
3. To sign out: click **Sign out** at the bottom of the left sidebar (or **Menu** → **Sign out** on mobile).

---

## 9. Deploying on Vercel (PostgreSQL)

Production deployment uses the `prisma/postgres/schema.prisma` schema (provider `postgresql`, committed migration in `prisma/postgres/migrations/20261214130000_init/`) while local development keeps SQLite.

- Vercel project: `safari-itinerary-builder` (production URL configured in `APP_URL`).
- Required production env vars: `DATABASE_URL` (Postgres connection string, e.g. Prisma Postgres/Neon from the Vercel Marketplace), `AUTH_SECRET`, `APP_URL`.
- `scripts/generate-prisma.mjs` generates the PostgreSQL Prisma client when `VERCEL` is set (or `DATABASE_PROVIDER=postgres`), otherwise the SQLite client.
- `scripts/deploy-db.mjs` runs during the Vercel build: it applies pending PostgreSQL migrations with `prisma migrate deploy` and seeds the demo operator + public library only when the database has zero operators. Locally (no `VERCEL` env) it is a no-op.
- Manual equivalents for a Postgres database:

```bash
DATABASE_URL="postgres://…" npm run db:pg:generate
DATABASE_URL="postgres://…" npm run db:pg:deploy
DATABASE_URL="postgres://…" npm run db:pg:seed
```

- `next.config.ts` externalizes `@react-pdf/renderer`, `pdfkit`, and `fontkit` and traces `pdfkit`'s `data` and `standard-fonts` directories plus `public/brand/**/*` so PDF routes render and embed the marketplace logo on Vercel serverless functions.

---

## 10. Security notes

- All mutations are server actions or route handlers with server-side Zod/manual validation, ownership checks against `operatorId`, and audit logging.
- Share tokens are random, stored only as SHA-256 hashes, scope access to a single proposal snapshot, can expire and be revoked, and public endpoints are rate-limited.
- Session cookies are `httpOnly`, `SameSite=Lax`, and `Secure` in production.
- Optional integration keys are read server-side only; the UI displays presence booleans, never values.
- Uploaded/remote images in PDFs are fetched server-side with a safe retry that drops images if fetching fails.
- Document verification links embedded in QR codes are HMAC-signed with `AUTH_SECRET`; the `/verify/<itineraryId>` page exposes only reference, document type, journey title, travel dates and operator contact details, and is rate-limited. It does not expose pricing, client details, notes or full itinerary content.
