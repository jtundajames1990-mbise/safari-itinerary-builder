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
| `ADMIN_EMAILS` | No | Comma-separated emails granted access to `/admin` (platform admin: verify bank transfers, review business verification, handle enquiries). Users with role `ADMIN` or `PLATFORM_ADMIN` are also allowed. Without this, only those roles can open `/admin`. |
| `SUPPORT_EMAIL`, `SUPPORT_PHONE`, `SUPPORT_HOURS` | No | Partner-facing support details shown on checkout, confirmation, help, subscription pages and invoice footers. Generic copy is shown when unset. |
| `SUBSCRIPTION_TAX_RATE_PCT`, `SUBSCRIPTION_TAX_LABEL` | No | Optional tax applied at subscription checkout (e.g. `18` and `VAT`). `0` or unset = no tax line. |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | No | Subscription card payments via Stripe Checkout. The card option is only offered when `STRIPE_SECRET_KEY` is set. Register the webhook endpoint `POST /api/subscription/webhook/stripe` in Stripe and store its signing secret in `STRIPE_WEBHOOK_SECRET`; orders only become paid after the signed webhook confirms payment. |
| `SUBSCRIPTION_BANK_TRANSFER_ENABLED`, `SUBSCRIPTION_BANK_NAME`, `SUBSCRIPTION_BANK_ACCOUNT_NAME`, `SUBSCRIPTION_BANK_ACCOUNT_NUMBER`, `SUBSCRIPTION_BANK_SWIFT`, `SUBSCRIPTION_BANK_BRANCH`, `SUBSCRIPTION_BANK_INSTRUCTIONS` | No | Manual bank transfer. Shown at checkout only when `SUBSCRIPTION_BANK_TRANSFER_ENABLED="true"` **and** bank name, account name and account number are set. Transfers stay "awaiting verification" until a platform admin confirms receipt in `/admin/payments`. |

No `.env` secret is ever rendered into the UI or returned by an API. The Settings page reads only boolean presence checks for optional integrations. Never show payment methods that are not configured: if neither Stripe nor bank transfer is configured, checkout explains that no payment method is available and the order cannot be paid.

Local evaluation note: the git-ignored local `.env` used during QA contains clearly labelled **Test Bank** placeholder values and a demo admin email (`demo@serengeti-trails.co`). Replace them with real details before offering bank transfer or going live.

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

### Partner subscriptions, public pricing and billing

#### Public pricing page (`/pricing`)
- Hero eyebrow **FOR TOURISM PROFESSIONALS**, headline **Grow Your Tourism Business with Things To Do and Safaris.**, primary CTA **Become a Partner** (→ `/onboarding`), secondary **Compare Plans** (→ `#compare`).
- Plan cards for Starter, Professional, Business Growth (recommended — restrained gold accent) and Enterprise, all driven from one pricing source (`src/lib/subscription/plans.ts` + `pricing.ts`): monthly/annual toggle with annual savings, limits (listings, staff, featured placements), included/excluded items and category-specific features from the database `Plan` / `PlanCategory` rows.
- Category switcher (Tour operator, Guide, Photographer, Vehicle provider, Accommodation provider, Experience organizer) shows shared vs category-specific features. Nothing promises bookings or revenue and no provider counts, booking volumes or testimonials are invented.
- Feature comparison table with a readable mobile alternative (icon + text, not colour alone); **How it works** in 5 steps; **FAQ** with exactly 8 questions; closing headline **Your Next Chapter in Tourism Starts Here.** with CTA **Create Your Professional Account** and link **Contact Our Team**; footer links to pricing, partner registration, verification policy, help centre, terms, privacy, refund policy and contact details.

#### Registration and onboarding wizard (`/onboarding`; `/register` redirects here)
- Multi-step wizard with progress indicator: 1) account creation (company, name, email, phone, password) → 2) provider category → 3) business profile with inline validation (public business profile preview) → 4) verification documents (drag-and-drop or choose files; required-document validation; per-file upload status and retry after failed uploads) → 5) preview of the public profile → 6) plan selection (category-aware, monthly/annual) → 7) order review with terms acceptance and order summary before payment.
- Draft progress is saved in `localStorage` so a refresh does not lose the application; the step persists server-side where an operator already exists. Submitting creates a `SubscriptionOrder` and redirects to `/checkout/[orderId]`.
- Accounts created here are onboarded workspaces: until their first order is paid they receive **Starter allowances** (3 listings, 1 staff account) rather than legacy unlimited access.

#### Checkout (`/checkout/[orderId]`)
- Shows the selected plan, billing period, itemised subtotal / discount / tax / total, billing contact form (name, company, email, phone, address, country, tax id), the available payment methods (only those actually configured) and explicit terms / renewal wording (prepaid, no auto-renewal).
- Server actions: `saveOrderBilling`, `startCheckout` (Stripe Checkout session when configured), `submitBankReference`, `reopenOrder` for failed orders. Prices are recalculated server-side when the order is created; orders expire after 72 hours pending (`ORDER_PENDING_TTL_HOURS`) and awaiting verification after 14 days (`ORDER_AWAITING_TTL_DAYS`).
- States: pending bank transfer ("awaiting payment"), awaiting verification ("verification in progress" with bank details, copy buttons and reference submission), paid confirmation (`/checkout/[orderId]/confirmation` with next steps, invoice/receipt download), failed (reason shown, recorded time, **Try payment again** recovery which reopens the order with billing details preserved), cancelled and expired. Stripe return route: `/checkout/[orderId]/return`.
- **No payment is ever shown as successful until the backend verifies it**: bank transfers are confirmed only by a platform admin; card payments only by the signed Stripe webhook. No gateway logos or unconfigured methods are displayed.

#### Partner subscription dashboard (`/subscription`, `/subscription/plans`, `/subscription/verification`)
- Current plan, status chip, renewal/expiry date, billing period and prepaid price; **Change plan** / **Compare plans**; cancellation at period end (`Cancel plan` → **Cancels at period end**, reversible with **Keep my plan**).
- Explicit warning banners for **expiring soon** (≤7 days, days left), **cancelling**, **expired**, **suspended** (with admin reason) and **cancelled** subscriptions, plus open-order reminders.
- Usage & allowances: service listings (used vs limit, active count, progress bar), staff accounts and featured placements; over-limit states after expiry/suspension show Starter allowances in effect.
- Trust & verification summary, quick links (add a service, build an itinerary, review enquiries, manage team) and useful empty states.
- Billing history lists every order with status, plan, period, amount, invoice number and **Receipt (PDF)** for paid orders; receipts also downloadable from `/api/subscription/invoices/[id]/pdf` (session-scoped; platform admins may also download; unpaid invoices return 409).
- `/subscription/plans` lists Starter / Professional / Business Growth / Enterprise for the partner's category with current-plan badge and links into `/onboarding?plan=…` (renew/change), Enterprise → `/contact?plan=Enterprise`.
- `/subscription/verification` lets a partner upload or replace verification documents (stored privately in the database as `Upload` bytes — never exposed publicly), see per-document status and submit for review; reviewer notes are shown when rejected.

#### Allowances and enforcement (`src/lib/subscription/service.ts`)
- `getPlanContext()` resolves the effective subscription state and limits: active/expiring/cancelling plan → plan limits; expired/cancelled/suspended → Starter limits (3 listings, 1 staff, 0 featured); onboarded workspace without paid plan → Starter limits; legacy pre-subscription workspaces without an onboarding profile keep unlimited access.
- `checkListingAllowance()` blocks creating a listing or re-activating a hidden one beyond the plan limit (`createLibraryItem`, `updateLibraryItem`, `toggleLibraryItem`); hidden items still count. `checkStaffAllowance()` blocks adding team members beyond the staff limit (`addStaffAction`). Both return clear upgrade messages pointing to `/subscription/plans`.
- The library page shows a listing-allowance banner (used / limit / at-limit notice); the team page shows a staff-allowance card and replaces the add form with an "All staff seats are in use" notice at the limit. The workspace owner can never be removed.

#### Team accounts (`/team`)
- Lists everyone with access (Owner chip, You chip, join date); owner can add staff (name, work email, temporary password ≥8 chars) and remove members except themselves or the workspace owner (`addStaffAction`, `removeStaffAction`, audited). Sessions of removed users are rejected on the next page load (a stale cookie no longer causes a redirect loop).

#### Platform admin (`/admin` → `/admin/payments`, `/admin/verifications`, `/admin/enquiries`)
- Access controlled by `ADMIN_EMAILS` or role `ADMIN`/`PLATFORM_ADMIN`; non-admins get `404`. Sidebar shows a **Platform** section for admins.
- **Payments & subscriptions**: filter orders by status, see full billing contact/details, payment reference, amounts and invoice state; **Confirm payment received** (verifies the bank transfer and activates the plan in one transaction) or **Mark as failed** with a partner-visible reason; suspend/restore subscriptions with a reason; subscriptions list with effective status and period end.
- **Business verifications**: pending submissions with operator details, submitted documents (view links) and reviewer note; **Approve verification** or **Reject with note** (note required ≥5 chars on reject); reviewed history.
- **Partner enquiries**: messages sent from `/contact` (Enterprise interest, partnerships, support), with open/handled counts and **Mark as handled** / **Reopen enquiry**.

#### Payments, invoices and webhooks
- `markOrderPaid()` runs in a transaction: order → PAID, invoice created/updated to PAID, entitlement applied (creates/extends `Subscription`), partner notification, audit log. Renewal of the same plan adds the new period to the current period end; a different plan or billing cycle starts a fresh period (unused time is not prorated — stated on the plans page).
- Invoice/receipt PDF (branded, `@react-pdf/renderer`, Node runtime): `/api/subscription/invoices/[id]/pdf`.
- Stripe webhook: `POST /api/subscription/webhook/stripe` verifies the signature with `STRIPE_WEBHOOK_SECRET` and marks the matching order paid only after `checkout.session.completed` with `payment_status = paid`.
- Server-side tests cover pricing/quote maths, dates (expiry/effective status), validation and catalogue consistency.

---

## 4. Database and migrations

- Schema: `prisma/schema.prisma` (SQLite provider; enums and JSON stored as validated strings/text). A matching PostgreSQL schema lives in `prisma/postgres/schema.prisma`.
- Committed migrations: `prisma/migrations/20261214101340_init/migration.sql` (workspace core) and `prisma/migrations/20261215030000_subscriptions/migration.sql` (subscriptions & partner onboarding); PostgreSQL equivalents under `prisma/postgres/migrations/`.
- Models: `Operator`, `User`, `Client`, `Itinerary`, `ItineraryDay`, `DayActivity`, `CostItem`, `Supplier`, `LibraryItem`, `Template`, `Proposal`, `ProposalShareToken`, `ClientFeedback`, `Booking`, `Payment`, `Document`, `AuditLog`, `Notification`, plus subscription models `Plan`, `PlanCategory`, `PartnerProfile`, `VerificationDocument`, `Upload`, `Subscription`, `SubscriptionOrder`, `SubscriptionInvoice`, `PlatformEnquiry`.
- `prisma/seed.ts` upserts the demo operator `Serengeti Trails Co.` (USD, 20% default markup, 30% deposit, 0% tax) and the demo user, recreates 16 public marketplace library items (5 destinations, 5 activities, 3 representative accommodation entries, 4x4 Land Cruiser, English-speaking driver-guide, sundowner experience), and upserts the four subscription plans + eight category overrides from `PLAN_SEEDS` (existing plan rows are left untouched). It does not create fake itineraries, subscriptions, orders or statistics.
- For a hosted production database, switch the datasource provider to PostgreSQL, point `DATABASE_URL` at it, regenerate the initial migration, and run `npm run db:deploy`. Both subscription migrations are already mirrored in `prisma/postgres/migrations/` and are applied automatically on Vercel by `scripts/deploy-db.mjs`.

---

## 5. Files created

| Area | Paths |
| --- | --- |
| Config | `package.json`, `tsconfig.json`, `next.config.ts`, `tailwind.config.ts`, `postcss.config.mjs`, `eslint.config.mjs`, `vitest.config.ts`, `.env.example` |
| Prisma | `prisma/schema.prisma`, `prisma/migrations/20261214101340_init/`, `prisma/migrations/20261215030000_subscriptions/`, `prisma/postgres/schema.prisma`, `prisma/postgres/migrations/20261215030000_subscriptions/`, `prisma/seed.ts` |
| Domain libs | `src/lib/constants.ts`, `dates.ts`, `pricing.ts`, `itinerary-pricing.ts`, `workflow.ts`, `tokens.ts`, `rbac.ts`, `auth.ts`, `db.ts`, `audit.ts`, `notify.ts`, `rate-limit.ts`, `validation.ts`, `format.ts`, `proposal.ts`, `payments.ts`, `templates.ts` |
| Subscription libs | `src/lib/subscription/catalog.ts`, `content.ts`, `plans.ts`, `pricing.ts`, `config.ts`, `dates.ts`, `service.ts`, `validation.ts`, `uploads.ts`, `stripe.ts`, `invoice-pdf.tsx` |
| Tests | `src/lib/__tests__/pricing.test.ts` (21), `workflow.test.ts` (6), `tokens.test.ts` (5), `dates.test.ts` (5), `rbac.test.ts` (3); `src/lib/subscription/__tests__/pricing.test.ts` (14), `domain.test.ts` (24) |
| App shell/auth | `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`, `src/app/(auth)/actions.ts`, `layout.tsx`, `login/page.tsx`, `register/page.tsx`, `src/components/auth-form.tsx` |
| Operator workspace | `src/app/(app)/layout.tsx`, `actions.ts`, `dashboard/page.tsx`, `itineraries/page.tsx`, `itineraries/new/{page,wizard,actions}.tsx`, `itineraries/[id]/{page,actions}.ts`, `clients/`, `library/`, `templates/`, `bookings/`, `settings/`, `src/components/sidebar.tsx`, `ui.tsx` |
| Builder UI | `src/components/builder/{overview-form,days-tab,route-tab,pricing-tab,terms-form,proposal-tab}.tsx`, `types.ts` |
| Proposal & public | `src/components/proposal-view.tsx`, `src/app/preview/[id]/page.tsx`, `src/app/p/[token]/{page,actions,public-actions}.tsx` |
| PDFs | `src/components/pdf/document.tsx`, `src/app/api/pdf/[docType]/[itineraryId]/route.ts`, `src/app/api/pdf/public/[token]/[docType]/route.ts` |
| Marketplace brand & QR verification | `src/lib/brand.ts`, `src/lib/verify.ts`, `public/brand/things-to-do-and-safaris.{svg,png}`, `src/app/verify/[itineraryId]/page.tsx` |
| Subscription & pricing | `src/app/pricing/page.tsx`, `src/components/public/pricing-experience.tsx`, `src/components/public/{public-shell,icons,contact-form,legal-page}.tsx`, `src/app/contact/{page,actions}.tsx` |
| Onboarding & checkout | `src/app/onboarding/{page,wizard,actions}.tsx`, `src/app/checkout/actions.ts`, `src/app/checkout/[orderId]/{page,checkout-client,summary,order-recovery,bank-instructions}.tsx`, `src/app/checkout/[orderId]/confirmation/page.tsx`, `src/app/checkout/[orderId]/return/page.tsx` |
| Partner subscription UI | `src/app/(app)/subscription/{page,actions,manage-buttons}.tsx`, `src/app/(app)/subscription/plans/page.tsx`, `src/app/(app)/subscription/verification/{page,client}.tsx`, `src/app/(app)/team/{page,client,actions}.tsx` |
| Platform admin & APIs | `src/app/admin/{layout,nav,page,actions,client}.tsx`, `src/app/admin/{payments,verifications,enquiries}/page.tsx`, `src/app/api/subscription/invoices/[id]/pdf/route.ts`, `src/app/api/subscription/webhook/stripe/route.ts`, `src/app/api/partner/uploads/`, `src/app/api/uploads/[id]/route.ts` |
| Policy & help pages | `src/app/policies/{verification,terms,privacy,refund}/page.tsx`, `src/app/help/page.tsx` |

---

## 6. Verification summary

| Check | Result |
| --- | --- |
| `npm run typecheck` | Pass (strict, no errors) |
| `npm run lint` | Pass (0 errors, 0 warnings; generated `next-env.d.ts` ignored) |
| `npm test` | 7 files, 78 tests passed (workspace + subscription pricing/domain) |
| `npm run build` | Pass; all routes compiled (including `/pricing`, `/onboarding`, `/checkout/*`, `/subscription/*`, `/team`, `/admin/*`, invoice PDF and Stripe webhook) |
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

Subscription QA (run in the in-app browser via DOM/script inspection — screenshots were unavailable in this environment because the native browser viewport was hidden; 0 console errors/warnings on the pricing page):

- **Public pricing**: hero, CTAs, 4 plan cards, Monthly/Annual toggle updating prices in place (Professional $29 → $290; Business Growth $79 → $790), category switch changing category-specific features, comparison table, 8 FAQs, closing CTA and footer links all verified; no horizontal overflow.
- **Onboarding**: step 1 account creation; step 2 category (Guide); step 3 inline validation + save; step 4 missing-document validation, two PNG uploads shown as Uploaded, submit → *Under review*; step 5 profile preview; step 6 category-aware plans ($19 / $49 / Starter free / Enterprise custom); step 7 terms-required error, order created (`ORD-2026-567176`) → checkout.
- **Checkout**: only configured method (Bank transfer) shown; defaults prefilled; terms-required error; billing saved (name, email, phone, address, tax id); order moved to Awaiting verification; bank instructions with copy buttons; transfer reference `BT-REF-778899` saved; dashboard showed pending-order reminder; server-side `billingPhone` Prisma validation error found and fixed in `saveOrderBilling`.
- **Admin verification & activation**: `/admin/payments` confirmed the transfer → order **Paid**, invoice `INV-2026-000001` **PAID**, subscription **Active until 15 Jan 2027**; receipt PDF returned `200 application/pdf` (`%PDF-1.3`, 6,525 bytes, `inline; filename="INV-2026-000001.pdf"`); `/admin/verifications` short reject note blocked ("Add a short note…"), approval recorded → partner page shows **Verified** and documents listed; `/admin/enquiries` empty state, enquiry from `/contact` shown, **Mark as handled** → **Reopen enquiry** toggled correctly.
- **Failure recovery**: admin marked the order failed with a reason; partner checkout showed the failure state and reason, **Try payment again** reopened the order with billing preserved; re-submitting returned it to Awaiting verification.
- **Partner dashboard states**: Professional active (3 of 15 listings, 1 of 3 staff, 2 featured), **Cancel plan** → "Cancels at period end" banner → **Keep my plan** restored Active; admin suspend showed the reason banner + Starter allowances, **Restore subscription** returned it to Active; period end pushed to +3 days showed the "expires in 3 days" warning and "Expiring soon" chip; period end in the past showed the "expired" error banner + Starter allowances. Fixed during QA: suspended card label now says "Paid through" instead of "Ended on"; legacy workspaces no longer labelled as "Starter plan" on Team/Library; removed-user redirect loop fixed on `/login`.
- **Team & limits**: add-staff validation (short password) shows an alert and now preserves typed values; adding a staff account on Professional moved usage to 2 of 3; removing them returned to 1 of 3; owner/self have no remove control. Starter limits were confirmed earlier: 4th library item rejected with the upgrade message, add-staff form replaced by "All staff seats are in use". After upgrading, a 4th library item was accepted ("4 of 15 used").
- **Cleanup**: QA operator, user, profile, uploads, documents, subscription, order, invoice, library items, notifications, audit rows and test enquiry were deleted; database is back to baseline (1 operator, 1 user, 4 plans, 8 plan categories, 16 public library items, 2 itineraries, 1 booking, 1 payment, 3 notifications, 16 audit logs, 0 subscriptions/orders/invoices/enquiries). Demo (legacy) workspace pages and admin empty states re-verified after cleanup.

---

## 7. Known limitations and integration status

- **Maps / routing**: no external mapping provider is wired. The Route tab works with manual distance and duration fields plus an itinerary-order overview, and shows a clear notice when `GOOGLE_MAPS_API_KEY` is absent.
- **Email delivery**: no SMTP transport is implemented. Notifications are stored in-app and proposal/booking messages are logged with `[email:pending-transport]`; operators share links manually via the one-time link + `Copy`.
- **Payments**: manual ledger only (record due payments, mark paid). Stripe is a placeholder integration indicator; no card charging occurs for itinerary bookings. Subscription card payments are wired to Stripe Checkout, but **no Stripe keys are configured by default** — until `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` are set (and the webhook endpoint is registered), only bank transfer is offered, and only while bank transfer env vars are complete. The Stripe webhook path could not be exercised end-to-end during QA because no Stripe account/keys were available; its signature verification and paid-order path are implemented but unverified against live Stripe.
- **Subscriptions configuration still required before production**: set `ADMIN_EMAILS` to the real platform admin address(es); replace the local **Test Bank** placeholder values in `.env` with the real bank account details (or disable bank transfer); set `SUPPORT_EMAIL` / `SUPPORT_PHONE` / `SUPPORT_HOURS`; decide whether `SUBSCRIPTION_TAX_RATE_PCT` / `SUBSCRIPTION_TAX_LABEL` apply. Without an admin email, bank-transfer orders can never be confirmed.
- **Verification uploads**: documents are stored as `Bytes` in the `Upload` table and served only to the owning operator or platform admins via `/api/uploads/[id]` / `/api/partner/uploads`. This is functionally complete for local/SQLite and works on Postgres, but for large volumes move uploads to object storage. There is no external KYC/identity provider integration — verification is a manual admin review.
- **Subscription policy pages**: `/policies/terms`, `/policies/privacy`, `/policies/refund` and `/policies/verification` contain clearly structured template wording drafted for this project; have them reviewed by counsel and replace placeholders before launch.
- **Plan changes and renewals**: renewing the same plan/billing cycle extends from the current period end; changing plan or cycle starts a fresh period and does **not** prorate unused time (stated on `/subscription/plans`). There is no automatic renewal or dunning — subscriptions are prepaid and do not auto-renew by design.
- **Dev servers / environment**: `npm start` on this machine picks up `.env.production.local` (PostgreSQL URL + `[SENSITIVE]` values) so it cannot run against the local SQLite database; use `npm run dev` for local work. An older dev server on port 3000 may still be running with a stale environment from before subscription env vars were added.
- **Responsive visual QA**: layout was verified via DOM inspection and responsive class review; pixel-level screenshots could not be captured in this environment. Recommend a quick visual pass in a normal browser at mobile/tablet/desktop widths.
- **Email**: transactional subscription notifications (payment verified, failed, suspended, verification result) are stored in-app via `notify()`; no SMTP delivery is implemented yet.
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

### P. View pricing and register as a partner

1. Open `http://localhost:3000/pricing` while signed out.
2. Switch **Monthly** / **Annual** to see prepaid pricing and savings, and pick your provider category in the category switcher to see category-specific features.
3. Click **Become a Partner** (or **Create Your Professional Account** at the bottom) to open `/onboarding`.
4. Step 1 — fill the company, your name, **Email**, **Phone** and **Password**, then click **Create account & continue**.
5. Step 2 — choose your provider category (e.g. **Guide**) and click **Continue**.
6. Step 3 — complete your business profile (**Business or trading name**, **Headline**, **About your business**, **Town or city**, **Region**, **Languages**, **Website**, optional **Logo** / **Cover image**) and click **Save & continue**.
7. Step 4 — upload each required verification document in its dropzone (drag & drop or choose a file), then click **Submit for review** (or **Finish verification later**). You can continue while documents are *Under review*; if a file fails, choose it again.
8. Step 5 — review your public profile preview and continue to plans.
9. Step 6 — choose your plan (Starter is free; paid plans create an order; Enterprise opens **Talk to our team**), then click **Review order**.
10. Step 7 — review the order summary, tick **I agree to the Terms of Service and Refund Policy**, and click **Continue to payment**.

### Q. Pay at checkout

1. On `/checkout/[orderId]` check the plan, billing period, subtotal, discount, tax and total.
2. Fill **Full name**, optional **Company**, **Billing email**, optional **Phone**, **Billing address**, **Country** and **Tax / VAT / TIN number**, and tick the terms checkbox.
3. Choose an available payment method (only configured methods are listed):
   - **Bank transfer** — click **Confirm order · $…**. On the next screen transfer the total quoting the order number, then enter your **Bank transfer reference** under **Sent your transfer?** and click **Save reference**. Your plan activates only once our team verifies the transfer.
   - **Card (Stripe)** — shown only when Stripe is configured; the primary button reads **Continue to secure payment · $…**, redirects to Stripe Checkout and returns to `/checkout/[orderId]/return`.
4. After a bank transfer, the page shows **Complete your bank transfer**; you can return any time from the dashboard notice **Order … is awaiting payment verification → View transfer instructions**.
5. If the payment is marked failed, the page explains why; click **Try payment again** to reopen the order with your billing details preserved.

### R. Manage your plan and billing

1. In the sidebar click **Subscription** (mobile: **Menu** → **Subscription**).
2. Review **Current plan**, status chip, **Billing**, **Active until**, **Plan price**, **Usage & allowances** (service listings, staff accounts, featured placements), **Trust & verification**, **Quick links** and **Billing history**.
3. To renew or change plan, click **Change plan** (or **Compare plans**) → on `/subscription/plans` pick **Renew monthly**, **Choose annual**, **Switch to Starter (free)** or **Talk to our team** for Enterprise. Renewing the same plan extends from your current end date; changing plan starts a fresh period.
4. To stop at period end click **Cancel plan** → **Yes, end my plan**. A banner confirms the end date; click **Keep my plan** at any time before then to resume.
5. Paid orders show **Receipt (PDF)** in Billing history (opens `/api/subscription/invoices/[id]/pdf`).
6. To manage verification documents open **View verification** (or `/subscription/verification`): replace files, click **Save uploads**, then **Submit for review**. If a reviewer rejects with a note, the note is shown and you can resubmit.

### S. Team accounts and listing limits

1. Click **Team** in the sidebar to see your **Staff allowance** (plan name, limit, used count) and **People with access**.
2. Under **Add a team member** enter **Full name**, **Work email**, **Temporary password** (at least 8 characters) and click **Add staff account**. Share the temporary password securely.
3. To remove a member click the trash icon on their row → **Remove**. The workspace owner and your own account cannot be removed.
4. When your plan’s staff seats are full, the form is replaced by **All staff seats are in use** with a **See plans with more seats** link. When your service listing allowance is full, adding a listing from **Library** shows an upgrade message and the Library banner shows **N of M used**.

### T. Platform admin (verify transfers, documents and enquiries)

1. Sign in with an account listed in `ADMIN_EMAILS` (or role `ADMIN`/`PLATFORM_ADMIN`). In the sidebar open **Platform → Payments** (`/admin/payments`).
2. Filter orders with the status chips. On an **Awaiting verification** order check the bank reference and billing details, then click **Confirm payment received** to activate the plan (or type a reason and click **Mark as failed** so the partner can retry).
3. Under **Subscriptions** click **Suspend…**, enter a reason and click **Confirm suspension**; click **Restore subscription** to lift it.
4. Open **Platform → Verifications** (`/admin/verifications`): review submitted files via **View**, add an optional **Reviewer note**, then click **Approve verification** (or add a note of at least 5 characters and click **Reject with note**).
5. Open **Platform → Enquiries** (`/admin/enquiries`): read partner messages and click **Mark as handled** / **Reopen enquiry**.
6. Use **Partner workspace** in the admin header to return to the operator workspace.

---

## 9. Deploying on Vercel (PostgreSQL)

Production deployment uses the `prisma/postgres/schema.prisma` schema (provider `postgresql`, committed migration in `prisma/postgres/migrations/20261214130000_init/`) while local development keeps SQLite.

- Vercel project: `safari-itinerary-builder` (production URL configured in `APP_URL`).
- Required production env vars: `DATABASE_URL` (Postgres connection string, e.g. Prisma Postgres/Neon from the Vercel Marketplace), `AUTH_SECRET`, `APP_URL`.
- Subscription env vars to configure in production: `ADMIN_EMAILS` (required to confirm bank transfers / review verifications), `SUPPORT_EMAIL` / `SUPPORT_PHONE` / `SUPPORT_HOURS`, `SUBSCRIPTION_TAX_RATE_PCT` / `SUBSCRIPTION_TAX_LABEL` (if tax applies), bank transfer details (`SUBSCRIPTION_BANK_TRANSFER_ENABLED="true"` plus bank name / account name / account number, optional SWIFT / branch / instructions), and/or `STRIPE_SECRET_KEY` + `STRIPE_WEBHOOK_SECRET` with the Stripe webhook endpoint `https://<APP_URL>/api/subscription/webhook/stripe`. No subscription env vars are committed — without them the pricing/onboarding pages still work but checkout shows no available payment method and `/admin` is inaccessible.
- `scripts/generate-prisma.mjs` generates the PostgreSQL Prisma client when `VERCEL` is set (or `DATABASE_PROVIDER=postgres`), otherwise the SQLite client.
- `scripts/deploy-db.mjs` runs during the Vercel build: it applies pending PostgreSQL migrations with `prisma migrate deploy` and seeds the demo operator + public library only when the database has zero operators. Locally (no `VERCEL` env) it is a no-op.
- Manual equivalents for a Postgres database:

```bash
DATABASE_URL="postgres://…" npm run db:pg:generate
DATABASE_URL="postgres://…" npm run db:pg:deploy
DATABASE_URL="postgres://…" npm run db:pg:seed
```

- `next.config.ts` externalizes `@react-pdf/renderer`, `pdfkit`, and `fontkit` and traces `pdfkit`'s `data` and `standard-fonts` directories plus `public/brand/**/*` so PDF routes render and embed the marketplace logo on Vercel serverless functions. The same fonts are traced for `/api/subscription/invoices/**/*` (subscription receipt PDF).

---

## 10. Security notes

- All mutations are server actions or route handlers with server-side Zod/manual validation, ownership checks against `operatorId`, and audit logging.
- Share tokens are random, stored only as SHA-256 hashes, scope access to a single proposal snapshot, can expire and be revoked, and public endpoints are rate-limited.
- Session cookies are `httpOnly`, `SameSite=Lax`, and `Secure` in production.
- Optional integration keys are read server-side only; the UI displays presence booleans, never values.
- Uploaded/remote images in PDFs are fetched server-side with a safe retry that drops images if fetching fails.
- Document verification links embedded in QR codes are HMAC-signed with `AUTH_SECRET`; the `/verify/<itineraryId>` page exposes only reference, document type, journey title, travel dates and operator contact details, and is rate-limited. It does not expose pricing, client details, notes or full itinerary content.
