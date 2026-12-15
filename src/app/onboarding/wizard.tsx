"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import clsx from "clsx";
import {
  ANALYTICS_LABELS,
  BILLING_CYCLES,
  categoryLabel,
  categoryMeta,
  isProviderCategory,
  ONBOARDING_STEPS,
  PROVIDER_CATEGORIES,
  SUPPORT_LABELS,
  VERIFICATION_DOCUMENTS,
  VERIFICATION_STATUS_LABELS,
  type BillingCycle,
  type ProviderCategoryId,
} from "@/lib/subscription/catalog";
import {
  annualSavings,
  computeOrderTotals,
  formatCents,
  limitText,
  planQuote,
  resolvePlan,
  type PlanView,
} from "@/lib/subscription/pricing";
import { fieldErrors, onboardingAccountSchema, onboardingProfileSchema } from "@/lib/subscription/validation";
import type { PublicPaymentMethod } from "@/lib/subscription/config";
import { Dropzone, type UploadValue } from "@/components/partner/dropzone";
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon, DiamondIcon, ShieldIcon } from "@/components/public/icons";
import {
  createAccountAction,
  saveCategoryAction,
  saveProfileAction,
  saveProgressAction,
  saveVerificationAction,
  submitOnboardingAction,
} from "./actions";

const REGIONS = [
  "Arusha",
  "Dar es Salaam",
  "Dodoma",
  "Geita",
  "Iringa",
  "Kagera",
  "Katavi",
  "Kigoma",
  "Kilimanjaro",
  "Lindi",
  "Manyara",
  "Mara",
  "Mbeya",
  "Morogoro",
  "Mtwara",
  "Mwanza",
  "Njombe",
  "Pemba North",
  "Pemba South",
  "Pwani",
  "Rukwa",
  "Ruvuma",
  "Shinyanga",
  "Simiyu",
  "Singida",
  "Songwe",
  "Tabora",
  "Tanga",
  "Zanzibar North",
  "Zanzibar South",
  "Zanzibar Urban/West",
];

const LANGUAGE_OPTIONS = ["English", "Swahili", "French", "German", "Spanish", "Italian", "Portuguese", "Chinese", "Arabic"];

const DRAFT_KEY = "ttds-onboarding-draft-v1";

export interface OnboardingWizardProps {
  signedIn: boolean;
  initialStep: number;
  account: { name: string; email: string };
  businessName: string;
  profile: {
    category: string | null;
    headline: string;
    bio: string;
    city: string;
    region: string;
    languages: string[];
    website: string;
    logo: UploadValue | null;
    cover: UploadValue | null;
    verificationStatus: string;
    verificationNote: string | null;
    documents: Record<string, UploadValue>;
  };
  plans: PlanView[];
  initialPlanId: string | null;
  initialCycle: BillingCycle;
  initialCategory: string | null;
  tax: { ratePct: number; label: string; configured: boolean };
  paymentMethods: PublicPaymentMethod[];
  currentSubscription: { planId: string; category: string; billingCycle: string; planName: string } | null;
}

function Field({
  id,
  label,
  error,
  hint,
  optional,
  children,
  className,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  optional?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className="label">
        {label}
        {optional ? <span className="ml-1 font-normal normal-case tracking-normal text-muted/80">(optional)</span> : null}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-1 text-xs font-medium text-red-700" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="hint">{hint}</p>
      ) : null}
    </div>
  );
}

function Notice({
  tone = "info",
  title,
  children,
}: {
  tone?: "info" | "warn" | "error" | "success";
  title?: string;
  children: ReactNode;
}) {
  const styles = {
    info: "border-forest/15 bg-forest-mist/70 text-forest-deep",
    warn: "border-[#C79A45]/40 bg-gold-pale/60 text-[#5E4722]",
    error: "border-red-200 bg-red-50 text-red-800",
    success: "border-forest/25 bg-forest-mist text-forest-deep",
  }[tone];
  return (
    <div className={clsx("rounded-xl border px-4 py-3 text-[13px] leading-relaxed", styles)} role={tone === "error" ? "alert" : undefined}>
      {title ? <p className="font-semibold">{title}</p> : null}
      <div className={title ? "mt-1" : undefined}>{children}</div>
    </div>
  );
}

export function OnboardingWizard(props: OnboardingWizardProps) {
  const router = useRouter();
  const topRef = useRef<HTMLDivElement>(null);
  const total = ONBOARDING_STEPS.length;
  const currency = props.plans[0]?.currency ?? "USD";
  const money = (cents: number | null | undefined) => formatCents(cents, currency);

  const [step, setStep] = useState(Math.min(Math.max(props.initialStep, 0), total - 1));
  const [maxVisited, setMaxVisited] = useState(Math.min(Math.max(props.initialStep, 0), total - 1));
  const [busy, setBusy] = useState<string | null>(null);
  const [topError, setTopError] = useState<string | null>(null);
  const [uploadBusy, setUploadBusy] = useState(0);

  // Step 1 — account (signed-out visitors only)
  const [accName, setAccName] = useState(props.account.name);
  const [accEmail, setAccEmail] = useState(props.account.email);
  const [accPassword, setAccPassword] = useState("");
  const [accPhone, setAccPhone] = useState("");
  const [accBusiness, setAccBusiness] = useState(props.businessName);
  const [accErrors, setAccErrors] = useState<Record<string, string>>({});

  // Step 2 — category
  const [category, setCategory] = useState<string>(props.profile.category ?? props.initialCategory ?? "");

  // Step 3 — profile
  const [pBusiness, setPBusiness] = useState(props.businessName);
  const [headline, setHeadline] = useState(props.profile.headline);
  const [bio, setBio] = useState(props.profile.bio);
  const [city, setCity] = useState(props.profile.city);
  const [region, setRegion] = useState(props.profile.region);
  const [languages, setLanguages] = useState<string[]>(props.profile.languages);
  const [website, setWebsite] = useState(props.profile.website);
  const [logo, setLogo] = useState<UploadValue | null>(props.profile.logo);
  const [cover, setCover] = useState<UploadValue | null>(props.profile.cover);
  const [profileErrors, setProfileErrors] = useState<Record<string, string>>({});

  // Step 4 — verification
  const [documents, setDocuments] = useState<Record<string, UploadValue | undefined>>({ ...props.profile.documents });
  const [verificationStatus, setVerificationStatus] = useState(props.profile.verificationStatus);
  const [docsError, setDocsError] = useState<string | null>(null);

  // Step 6 — plan
  const recommended = useMemo(
    () => props.plans.find((p) => p.recommended && !p.customPricing) ?? props.plans.find((p) => !p.customPricing) ?? null,
    [props.plans],
  );
  const [planId, setPlanId] = useState<string | null>(props.initialPlanId ?? recommended?.id ?? null);
  const [cycle, setCycle] = useState<BillingCycle>(props.initialCycle);

  // Step 7 — review
  const [terms, setTerms] = useState(false);

  // Restore draft (never overwrites values coming from the server).
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      const draft = JSON.parse(raw) as {
        account?: { name?: string; email?: string; phone?: string; businessName?: string };
        category?: string;
        profile?: { businessName?: string; headline?: string; bio?: string; city?: string; region?: string; languages?: string[]; website?: string };
        planId?: string | null;
        cycle?: string;
      };
      if (draft.account) {
        if (!props.account.name && draft.account.name) setAccName(draft.account.name);
        if (!props.account.email && draft.account.email) setAccEmail(draft.account.email);
        if (draft.account.phone) setAccPhone(draft.account.phone);
        if (draft.account.businessName) {
          setAccBusiness((v) => v || draft.account?.businessName || "");
          setPBusiness((v) => v || draft.account?.businessName || "");
        }
      }
      if (draft.category && isProviderCategory(draft.category)) {
        setCategory((v) => v || draft.category || "");
      }
      if (draft.profile) {
        const p = draft.profile;
        if (p.businessName) setPBusiness((v) => v || p.businessName || "");
        if (p.headline) setHeadline((v) => v || p.headline || "");
        if (p.bio) setBio((v) => v || p.bio || "");
        if (p.city) setCity((v) => v || p.city || "");
        if (p.region) setRegion((v) => v || p.region || "");
        if (p.languages && p.languages.length > 0) setLanguages((v) => (v.length > 0 ? v : p.languages || []));
        if (p.website) setWebsite((v) => v || p.website || "");
      }
      if (!props.initialPlanId && draft.planId && props.plans.some((p) => p.id === draft.planId)) setPlanId(draft.planId);
      if (draft.cycle === "monthly" || draft.cycle === "annual") setCycle(draft.cycle);
    } catch {
      // Ignore unreadable drafts.
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist draft as the partner types (no password stored).
  useEffect(() => {
    try {
      window.localStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({
          account: { name: accName, email: accEmail, phone: accPhone, businessName: accBusiness },
          category,
          profile: { businessName: pBusiness, headline, bio, city, region, languages, website },
          planId,
          cycle,
        }),
      );
    } catch {
      // Storage may be unavailable (private mode) — progress still persists on the server.
    }
  }, [accName, accEmail, accPhone, accBusiness, category, pBusiness, headline, bio, city, region, languages, website, planId, cycle]);

  const anyBusy = busy !== null || uploadBusy > 0;

  function scrollTop() {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    topRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }

  function go(index: number) {
    const clamped = Math.min(Math.max(index, 0), total - 1);
    setStep(clamped);
    setMaxVisited((m) => Math.max(m, clamped));
    setTopError(null);
    window.setTimeout(scrollTop, 30);
  }

  /* ───────── Step 1 · Account ───────── */
  async function handleAccount(event: FormEvent) {
    event.preventDefault();
    const parsed = onboardingAccountSchema.safeParse({
      name: accName,
      email: accEmail,
      password: accPassword,
      phone: accPhone,
      businessName: accBusiness,
    });
    if (!parsed.success) {
      setAccErrors(fieldErrors(parsed.error));
      setTopError("Please check the highlighted fields.");
      return;
    }
    setAccErrors({});
    setTopError(null);
    setBusy("account");
    const res = await createAccountAction(parsed.data);
    setBusy(null);
    if (!res.ok) {
      setAccErrors(res.fieldErrors ?? {});
      setTopError(res.error ?? "We couldn’t create your account. Please try again.");
      return;
    }
    setPBusiness((v) => v || parsed.data.businessName);
    setAccPassword("");
    go(1);
  }

  /* ───────── Step 2 · Category ───────── */
  async function handleCategory() {
    if (!isProviderCategory(category)) {
      setTopError("Choose your provider category to continue.");
      return;
    }
    setBusy("category");
    setTopError(null);
    const res = await saveCategoryAction(category);
    setBusy(null);
    if (!res.ok) {
      setTopError(res.error ?? "We couldn’t save your category.");
      return;
    }
    go(2);
  }

  /* ───────── Step 3 · Profile ───────── */
  async function handleProfile(event: FormEvent) {
    event.preventDefault();
    if (!isProviderCategory(category)) {
      setTopError("Choose your provider category first.");
      go(1);
      return;
    }
    const parsed = onboardingProfileSchema.safeParse({
      businessName: pBusiness,
      category,
      headline,
      bio,
      city,
      region,
      languages: languages.join(", "),
      website,
    });
    if (!parsed.success) {
      setProfileErrors(fieldErrors(parsed.error));
      setTopError("Please check the highlighted fields.");
      return;
    }
    setProfileErrors({});
    setTopError(null);
    setBusy("profile");
    const res = await saveProfileAction({
      ...parsed.data,
      logoUploadId: logo?.id ?? null,
      coverUploadId: cover?.id ?? null,
    });
    setBusy(null);
    if (!res.ok) {
      setProfileErrors(res.fieldErrors ?? {});
      setTopError(res.error ?? "We couldn’t save your profile.");
      return;
    }
    go(3);
  }

  /* ───────── Step 4 · Verification ───────── */
  const docDefs = isProviderCategory(category) ? VERIFICATION_DOCUMENTS[category as ProviderCategoryId] : [];
  const missingRequired = docDefs.filter((doc) => doc.required && !documents[doc.type]);

  async function handleVerification(mode: "submit" | "later") {
    setDocsError(null);
    setTopError(null);
    if (mode === "submit" && missingRequired.length > 0) {
      setDocsError(`Please upload: ${missingRequired.map((doc) => doc.label).join(", ")} — or choose “Finish verification later”.`);
      return;
    }
    const allowed = new Set(docDefs.map((doc) => doc.type));
    const payload = Object.entries(documents)
      .filter((entry): entry is [string, UploadValue] => Boolean(entry[1]) && allowed.has(entry[0]))
      .map(([type, value]) => ({ type, uploadId: value.id }));
    setBusy("verification");
    const res = await saveVerificationAction({ mode, documents: payload });
    setBusy(null);
    if (!res.ok) {
      setDocsError(res.error ?? "We couldn’t save your documents.");
      return;
    }
    if (res.data) setVerificationStatus(res.data.verificationStatus);
    go(4);
  }

  /* ───────── Step 5 · Preview ───────── */
  async function handlePreview() {
    setBusy("preview");
    setTopError(null);
    const res = await saveProgressAction(6);
    setBusy(null);
    if (!res.ok) {
      setTopError(res.error ?? "We couldn’t save your progress.");
      return;
    }
    go(5);
  }

  /* ───────── Step 6 · Plan ───────── */
  const resolvedPlans = useMemo(
    () => props.plans.map((plan) => resolvePlan(plan, isProviderCategory(category) ? category : "tour_operator")),
    [props.plans, category],
  );

  async function handlePlan() {
    if (!planId) {
      setTopError("Choose a plan to continue.");
      return;
    }
    const plan = resolvedPlans.find((p) => p.id === planId);
    if (!plan || plan.customPricing) {
      setTopError("Choose a self-service plan, or contact our team about Enterprise.");
      return;
    }
    setBusy("plan");
    setTopError(null);
    const res = await saveProgressAction(7);
    setBusy(null);
    if (!res.ok) {
      setTopError(res.error ?? "We couldn’t save your progress.");
      return;
    }
    go(6);
  }

  /* ───────── Step 7 · Review & submit ───────── */
  const selectedPlan = resolvedPlans.find((p) => p.id === planId) ?? null;
  const quote = selectedPlan ? planQuote(selectedPlan, cycle) : null;
  const totals = quote
    ? computeOrderTotals({ subtotalCents: quote.listSubtotalCents, discountCents: quote.discountCents, taxRatePct: props.tax.ratePct })
    : null;
  const renewal =
    Boolean(props.currentSubscription) &&
    selectedPlan !== null &&
    props.currentSubscription?.planId === selectedPlan.id &&
    props.currentSubscription?.category === category &&
    (selectedPlan.free || props.currentSubscription?.billingCycle === cycle);

  async function handleSubmit() {
    if (!selectedPlan || !quote) {
      setTopError("Choose a plan before continuing.");
      return;
    }
    if (!terms) {
      setTopError("Please accept the terms and renewal conditions to continue.");
      return;
    }
    setBusy("submit");
    setTopError(null);
    const res = await submitOnboardingAction({
      planId: selectedPlan.id,
      category: isProviderCategory(category) ? category : "tour_operator",
      billingCycle: selectedPlan.free ? "monthly" : cycle,
      termsAccepted: terms,
    });
    if (!res.ok || !res.data) {
      setBusy(null);
      setTopError(res.error ?? "We couldn’t create your order. Please try again.");
      return;
    }
    try {
      window.localStorage.removeItem(DRAFT_KEY);
    } catch {
      // Ignore.
    }
    router.push(`/checkout/${res.data.orderId}`);
    router.refresh();
  }

  const stepId = ONBOARDING_STEPS[step]?.id;
  const catMeta = categoryMeta(category);

  return (
    <div ref={topRef} className="scroll-mt-24">
      {/* Progress indicator */}
      <div className="card p-4 md:p-5" aria-label="Onboarding progress">
        <div className="flex items-center justify-between gap-4 md:hidden">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7A5E33]">
              Step {step + 1} of {total}
            </p>
            <p className="font-display text-lg text-charcoal">{ONBOARDING_STEPS[step]?.label}</p>
          </div>
          <span className="tabular text-xs text-muted">{Math.round(((step + 1) / total) * 100)}%</span>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-sand md:hidden">
          <div className="h-full rounded-full bg-forest transition-[width] duration-500" style={{ width: `${((step + 1) / total) * 100}%` }} />
        </div>
        <ol className="hidden md:grid md:grid-cols-7 md:gap-2">
          {ONBOARDING_STEPS.map((s, i) => {
            const done = i < step;
            const current = i === step;
            const canJump = i < step && i <= maxVisited && (!props.signedIn && i === 0 ? true : i !== 0) && !anyBusy;
            return (
              <li key={s.id} aria-current={current ? "step" : undefined}>
                <button
                  type="button"
                  disabled={!canJump}
                  onClick={() => canJump && go(i)}
                  className={clsx("group flex w-full flex-col items-start gap-1.5 text-left", canJump ? "cursor-pointer" : "cursor-default")}
                >
                  <span className="flex w-full items-center gap-2">
                    <span
                      className={clsx(
                        "flex h-7 w-7 flex-none items-center justify-center rounded-full border text-[11px] font-semibold transition-colors",
                        current
                          ? "border-forest bg-forest text-ivory"
                          : done
                            ? "border-forest/30 bg-forest-mist text-forest"
                            : "border-line bg-white text-muted",
                      )}
                    >
                      {done ? <CheckIcon className="h-3 w-3" strokeWidth={2.6} /> : i + 1}
                    </span>
                    {i < total - 1 ? <span className={clsx("h-px flex-1", i < step ? "bg-forest/40" : "bg-line")} aria-hidden="true" /> : null}
                  </span>
                  <span
                    className={clsx(
                      "text-[11px] font-medium leading-tight",
                      current ? "text-forest-deep" : done ? "text-charcoal/80" : "text-muted",
                      canJump && "group-hover:text-forest group-hover:underline group-hover:underline-offset-2",
                    )}
                  >
                    {s.label}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Step body */}
      <div className="card mt-5 p-5 md:p-8">
        {topError ? (
          <div className="mb-5">
            <Notice tone="error">{topError}</Notice>
          </div>
        ) : null}

        {/* 0 · Account */}
        {stepId === "account" ? (
          <form onSubmit={handleAccount} noValidate>
            <p className="eyebrow-ink">Step 1 · Create your account</p>
            <h2 className="mt-2 font-display text-3xl text-charcoal">Open your professional account</h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
              Start with the essentials. You can add your profile, documents and plan in the next short steps — nothing is
              charged today.
            </p>
            <div className="mt-7 grid gap-5 sm:grid-cols-2">
              <Field id="acc-name" label="Your full name" error={accErrors.name}>
                <input
                  id="acc-name"
                  className={clsx("input", accErrors.name && "border-red-300")}
                  value={accName}
                  onChange={(e) => setAccName(e.target.value)}
                  autoComplete="name"
                  aria-invalid={Boolean(accErrors.name)}
                  aria-describedby={accErrors.name ? "acc-name-error" : undefined}
                />
              </Field>
              <Field id="acc-business" label="Business or trading name" error={accErrors.businessName}>
                <input
                  id="acc-business"
                  className={clsx("input", accErrors.businessName && "border-red-300")}
                  value={accBusiness}
                  onChange={(e) => setAccBusiness(e.target.value)}
                  autoComplete="organization"
                  placeholder="e.g. Serengeti Trails Co."
                  aria-invalid={Boolean(accErrors.businessName)}
                  aria-describedby={accErrors.businessName ? "acc-business-error" : undefined}
                />
              </Field>
              <Field id="acc-email" label="Work email" error={accErrors.email}>
                <input
                  id="acc-email"
                  type="email"
                  className={clsx("input", accErrors.email && "border-red-300")}
                  value={accEmail}
                  onChange={(e) => setAccEmail(e.target.value)}
                  autoComplete="email"
                  placeholder="you@company.co.tz"
                  aria-invalid={Boolean(accErrors.email)}
                  aria-describedby={accErrors.email ? "acc-email-error" : undefined}
                />
              </Field>
              <Field id="acc-phone" label="Phone" optional error={accErrors.phone}>
                <input
                  id="acc-phone"
                  type="tel"
                  className={clsx("input", accErrors.phone && "border-red-300")}
                  value={accPhone}
                  onChange={(e) => setAccPhone(e.target.value)}
                  autoComplete="tel"
                  placeholder="+255 …"
                />
              </Field>
              <Field
                id="acc-password"
                label="Password"
                hint="At least 8 characters."
                error={accErrors.password}
                className="sm:col-span-2 sm:max-w-sm"
              >
                <input
                  id="acc-password"
                  type="password"
                  className={clsx("input", accErrors.password && "border-red-300")}
                  value={accPassword}
                  onChange={(e) => setAccPassword(e.target.value)}
                  autoComplete="new-password"
                  aria-invalid={Boolean(accErrors.password)}
                  aria-describedby={accErrors.password ? "acc-password-error" : undefined}
                />
              </Field>
            </div>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs leading-relaxed text-muted">
                Already have an account?{" "}
                <Link href="/login" className="link-quiet">
                  Sign in
                </Link>
                . By continuing you agree to our{" "}
                <Link href="/policies/terms" target="_blank" className="link-quiet">
                  Terms
                </Link>{" "}
                and{" "}
                <Link href="/policies/privacy" target="_blank" className="link-quiet">
                  Privacy Policy
                </Link>
                .
              </p>
              <button type="submit" className="btn-gold-ink btn-lg w-full flex-none sm:w-auto" disabled={anyBusy}>
                {busy === "account" ? "Creating account…" : "Create account & continue"}
                {busy === "account" ? null : <ArrowRightIcon className="h-4 w-4" />}
              </button>
            </div>
          </form>
        ) : null}

        {/* 1 · Category */}
        {stepId === "category" ? (
          <div>
            <p className="eyebrow-ink">Step 2 · Your category</p>
            <h2 className="mt-2 font-display text-3xl text-charcoal">Which best describes your business?</h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
              Your category shapes the tools we include, the prices that apply to your plans and the documents we ask
              for during verification.
            </p>
            <div role="group" aria-label="Provider category" className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {PROVIDER_CATEGORIES.map((item) => {
                const active = category === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCategory(item.id)}
                    aria-pressed={active}
                    className={clsx(
                      "relative rounded-2xl border p-4 text-left transition-all",
                      active
                        ? "border-forest bg-forest-mist/70 shadow-[inset_0_0_0_1px_#1E3A2F]"
                        : "border-line bg-white hover:border-forest/40 hover:bg-ivory/60",
                    )}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="font-display text-lg leading-tight text-charcoal">{item.label}</span>
                      <span
                        className={clsx(
                          "flex h-5 w-5 flex-none items-center justify-center rounded-full border",
                          active ? "border-forest bg-forest text-ivory" : "border-line bg-white text-transparent",
                        )}
                      >
                        <CheckIcon className="h-3 w-3" strokeWidth={2.6} />
                      </span>
                    </span>
                    <span className="mt-1.5 block text-xs leading-relaxed text-muted">{item.blurb}</span>
                  </button>
                );
              })}
            </div>
            {catMeta ? (
              <p className="mt-4 text-xs text-muted">
                Selected: <span className="font-medium text-charcoal">{catMeta.singular}</span> — verification documents
                and category tools will be tailored for {catMeta.label.toLowerCase()}.
              </p>
            ) : null}
            <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
              {!props.signedIn ? (
                <button type="button" className="btn-ghost" onClick={() => go(0)} disabled={anyBusy}>
                  <ArrowLeftIcon className="h-4 w-4" />
                  Back
                </button>
              ) : (
                <span />
              )}
              <button type="button" className="btn-primary btn-lg w-full sm:w-auto" onClick={handleCategory} disabled={anyBusy}>
                {busy === "category" ? "Saving…" : "Continue"}
                {busy === "category" ? null : <ArrowRightIcon className="h-4 w-4" />}
              </button>
            </div>
          </div>
        ) : null}

        {/* 2 · Business profile */}
        {stepId === "profile" ? (
          <form onSubmit={handleProfile} noValidate>
            <p className="eyebrow-ink">Step 3 · Business profile</p>
            <h2 className="mt-2 font-display text-3xl text-charcoal">Tell travellers who you are</h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
              This becomes your public profile. Write it the way you would want a traveller to read it — clear, confident
              and specific.
            </p>
            {catMeta ? (
              <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-gold-pale/70 px-3 py-1 text-[11px] font-medium text-[#5E4722]">
                <DiamondIcon className="h-3 w-3" />
                {catMeta.singular} · {catMeta.label}
              </p>
            ) : null}

            <div className="mt-7 grid gap-5 sm:grid-cols-2">
              <Field id="p-business" label="Business or trading name" error={profileErrors.businessName}>
                <input
                  id="p-business"
                  className={clsx("input", profileErrors.businessName && "border-red-300")}
                  value={pBusiness}
                  onChange={(e) => setPBusiness(e.target.value)}
                  aria-invalid={Boolean(profileErrors.businessName)}
                />
              </Field>
              <Field id="p-headline" label="Headline" error={profileErrors.headline} hint="A single line that says what you do and where.">
                <input
                  id="p-headline"
                  className={clsx("input", profileErrors.headline && "border-red-300")}
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  placeholder="e.g. Private guided safaris across northern Tanzania"
                  maxLength={120}
                  aria-invalid={Boolean(profileErrors.headline)}
                />
              </Field>
              <Field
                id="p-bio"
                label="About your business"
                error={profileErrors.bio}
                hint={`${bio.trim().length}/900 characters — at least 30.`}
                className="sm:col-span-2"
              >
                <textarea
                  id="p-bio"
                  className={clsx("input min-h-[130px] resize-y", profileErrors.bio && "border-red-300")}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  maxLength={900}
                  placeholder="Share your experience, what makes your journeys different and who you love hosting."
                  aria-invalid={Boolean(profileErrors.bio)}
                />
              </Field>
              <Field id="p-city" label="Town or city" error={profileErrors.city}>
                <input
                  id="p-city"
                  className={clsx("input", profileErrors.city && "border-red-300")}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Arusha"
                  aria-invalid={Boolean(profileErrors.city)}
                />
              </Field>
              <Field id="p-region" label="Region" error={profileErrors.region}>
                <select
                  id="p-region"
                  className={clsx("input", profileErrors.region && "border-red-300")}
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  aria-invalid={Boolean(profileErrors.region)}
                >
                  <option value="">Select a region</option>
                  {REGIONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </Field>
              <Field id="p-website" label="Website" optional error={profileErrors.website} className="sm:col-span-2 sm:max-w-md">
                <input
                  id="p-website"
                  type="url"
                  className={clsx("input", profileErrors.website && "border-red-300")}
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="https://"
                  aria-invalid={Boolean(profileErrors.website)}
                />
              </Field>
              <div className="sm:col-span-2">
                <p className="label">Languages you work in</p>
                <div className="flex flex-wrap gap-2">
                  {LANGUAGE_OPTIONS.map((lang) => {
                    const active = languages.includes(lang);
                    return (
                      <button
                        key={lang}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setLanguages((prev) => (active ? prev.filter((l) => l !== lang) : [...prev, lang]))}
                        className={clsx(
                          "min-h-[36px] rounded-full border px-3.5 text-[13px] font-medium transition-colors",
                          active
                            ? "border-forest bg-forest text-ivory"
                            : "border-line bg-white text-charcoal/80 hover:border-forest/40 hover:text-forest",
                        )}
                      >
                        {lang}
                      </button>
                    );
                  })}
                </div>
              </div>

              <Dropzone
                kind="logo"
                label="Logo"
                hint="Square image works best · JPG, PNG or WebP · up to 2 MB"
                value={logo}
                onChange={setLogo}
                onBusyChange={(b) => setUploadBusy((c) => Math.max(0, c + (b ? 1 : -1)))}
                showThumbnail
              />
              <Dropzone
                kind="cover"
                label="Cover image"
                hint="Wide photo of your work or destination · up to 3 MB"
                value={cover}
                onChange={setCover}
                onBusyChange={(b) => setUploadBusy((c) => Math.max(0, c + (b ? 1 : -1)))}
                showThumbnail
              />
            </div>

            <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
              <button type="button" className="btn-ghost" onClick={() => go(1)} disabled={anyBusy}>
                <ArrowLeftIcon className="h-4 w-4" />
                Back
              </button>
              <button type="submit" className="btn-primary btn-lg w-full sm:w-auto" disabled={anyBusy}>
                {busy === "profile" ? "Saving…" : uploadBusy > 0 ? "Waiting for uploads…" : "Save & continue"}
                {busy === "profile" || uploadBusy > 0 ? null : <ArrowRightIcon className="h-4 w-4" />}
              </button>
            </div>
          </form>
        ) : null}

        {/* 3 · Verification */}
        {stepId === "verification" ? (
          <div>
            <p className="eyebrow-ink">Step 4 · Verification</p>
            <h2 className="mt-2 font-display text-3xl text-charcoal">Verification documents</h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
              {catMeta
                ? `To be verified as a ${catMeta.singular.toLowerCase()}, upload the documents below.`
                : "Upload the documents required for your category."}{" "}
              They are stored privately and reviewed by our team — never shown on your public profile.
            </p>

            {verificationStatus === "VERIFIED" ? (
              <div className="mt-5">
                <Notice tone="success" title="Your business is verified">
                  Your documents have already been approved. You can continue, or replace a document below if something has
                  changed.
                </Notice>
              </div>
            ) : verificationStatus === "PENDING" ? (
              <div className="mt-5">
                <Notice tone="info" title="Verification under review">
                  We have your documents and our team is reviewing them. You can continue while the review takes place.
                </Notice>
              </div>
            ) : verificationStatus === "REJECTED" ? (
              <div className="mt-5">
                <Notice tone="warn" title="Your documents need attention">
                  {props.profile.verificationNote ?? "Please replace the highlighted documents and submit again."}
                </Notice>
              </div>
            ) : null}

            <div className="mt-6 space-y-4">
              {docDefs.map((doc) => {
                const def = doc;
                return (
                  <div key={def.type}>
                    <Dropzone
                      kind="document"
                      label={`${def.label}${def.required ? " *" : ""}`}
                      hint={`${def.required ? "Required" : "Optional"}${def.hint ? ` · ${def.hint}` : ""} · PDF, JPG or PNG · up to 5 MB`}
                      value={documents[def.type] ?? null}
                      onChange={(value) => {
                        setDocsError(null);
                        setDocuments((prev) => ({ ...prev, [def.type]: value ?? undefined }));
                      }}
                      onBusyChange={(b) => setUploadBusy((c) => Math.max(0, c + (b ? 1 : -1)))}
                      compact
                    />
                  </div>
                );
              })}
            </div>

            {docsError ? (
              <div className="mt-4">
                <Notice tone="error">{docsError}</Notice>
              </div>
            ) : null}

            <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
              <button type="button" className="btn-ghost" onClick={() => go(2)} disabled={anyBusy}>
                <ArrowLeftIcon className="h-4 w-4" />
                Back
              </button>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <button
                  type="button"
                  className="btn-outline w-full sm:w-auto"
                  onClick={() => handleVerification("later")}
                  disabled={anyBusy}
                >
                  {busy === "verification" ? "Saving…" : "Finish verification later"}
                </button>
                <button
                  type="button"
                  className="btn-primary btn-lg w-full sm:w-auto"
                  onClick={() => handleVerification("submit")}
                  disabled={anyBusy}
                >
                  {busy === "verification" ? "Submitting…" : uploadBusy > 0 ? "Waiting for uploads…" : "Submit for review"}
                  {busy === "verification" || uploadBusy > 0 ? null : <ArrowRightIcon className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <p className="mt-3 text-xs text-muted sm:text-right">
              Current status: <span className="font-medium text-charcoal">{VERIFICATION_STATUS_LABELS[verificationStatus] ?? verificationStatus}</span>
            </p>
          </div>
        ) : null}

        {/* 4 · Preview */}
        {stepId === "preview" ? (
          <div>
            <p className="eyebrow-ink">Step 5 · Public profile preview</p>
            <h2 className="mt-2 font-display text-3xl text-charcoal">This is how travellers will see you</h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
              A quick preview of your public business profile. You can go back to edit anything before choosing a plan.
            </p>

            <div className="mx-auto mt-7 max-w-2xl overflow-hidden rounded-2xl border border-line bg-white shadow-card">
              <div className="relative h-40 sm:h-52">
                {cover ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`/api/uploads/${cover.id}`} alt="" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-forest text-ivory/70">
                    <span className="text-[11px] uppercase tracking-luxe">Cover image</span>
                  </div>
                )}
                <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#5E4722] shadow-card">
                  Profile preview
                </span>
              </div>
              <div className="px-5 pb-6 sm:px-7">
                <div className="-mt-9 flex items-end justify-between gap-3">
                  {logo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={`/api/uploads/${logo.id}`} alt="" className="h-[76px] w-[76px] rounded-2xl border-4 border-white bg-white object-cover shadow-card" />
                  ) : (
                    <span className="flex h-[76px] w-[76px] items-center justify-center rounded-2xl border-4 border-white bg-forest-mist font-display text-2xl text-forest shadow-card">
                      {(pBusiness.trim().charAt(0) || "P").toUpperCase()}
                    </span>
                  )}
                  {catMeta ? (
                    <span className="mb-1 inline-flex items-center gap-1.5 rounded-full border border-line bg-ivory px-3 py-1 text-[11px] font-medium text-charcoal/80">
                      <DiamondIcon className="h-3 w-3 text-gold" />
                      {catMeta.singular}
                    </span>
                  ) : null}
                </div>
                <h3 className="mt-4 font-display text-2xl leading-snug text-charcoal">{pBusiness || "Your business name"}</h3>
                <p className="mt-1 text-[15px] text-forest">{headline || "Your headline appears here"}</p>
                <p className="mt-1.5 text-xs text-muted">
                  {[city, region].filter(Boolean).join(", ") || "Town, Region"}
                </p>
                <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-charcoal/80">
                  {bio.trim() || "Your story appears here. Tell travellers what you offer and why they will love it."}
                </p>
                {languages.length > 0 ? (
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {languages.map((lang) => (
                      <span key={lang} className="chip border-line bg-ivory text-charcoal/75">
                        {lang}
                      </span>
                    ))}
                  </div>
                ) : null}
                {website ? (
                  <p className="mt-4 text-sm">
                    <span className="text-muted">Website: </span>
                    <a href={website} target="_blank" rel="noreferrer noopener" className="link-quiet">
                      {website.replace(/^https?:\/\//, "")}
                    </a>
                  </p>
                ) : null}
                <div className="mt-6 rounded-xl border border-dashed border-line bg-ivory/60 px-4 py-5 text-center">
                  <p className="text-sm font-medium text-charcoal">Your published services will appear here</p>
                  <p className="mt-1 text-xs text-muted">
                    Once your plan is active, add services from your workspace under Library → Add a service.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
              <button type="button" className="btn-ghost" onClick={() => go(3)} disabled={anyBusy}>
                <ArrowLeftIcon className="h-4 w-4" />
                Back to edit
              </button>
              <button type="button" className="btn-primary btn-lg w-full sm:w-auto" onClick={handlePreview} disabled={anyBusy}>
                {busy === "preview" ? "Saving…" : "Looks good — choose a plan"}
                {busy === "preview" ? null : <ArrowRightIcon className="h-4 w-4" />}
              </button>
            </div>
          </div>
        ) : null}

        {/* 5 · Plan selection */}
        {stepId === "plan" ? (
          <div>
            <p className="eyebrow-ink">Step 6 · Choose your plan</p>
            <h2 className="mt-2 font-display text-3xl text-charcoal">Pick the plan that fits today</h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
              {catMeta
                ? `Showing configured pricing for ${catMeta.label.toLowerCase()}. `
                : ""}
              Start free or choose a paid plan — you will review the full order summary before anything is charged.
            </p>

            {props.currentSubscription ? (
              <div className="mt-5">
                <Notice tone="warn">
                  You’re currently on <span className="font-semibold">{props.currentSubscription.planName}</span>. Choosing the
                  same plan renews it and adds the new period to your current end date. Choosing a different paid plan
                  creates a new order — the new plan and billing period start once payment is confirmed. Choosing Starter
                  takes effect immediately.
                </Notice>
              </div>
            ) : null}

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <div role="group" aria-label="Billing period" className="inline-flex rounded-full border border-line bg-ivory p-1">
                {BILLING_CYCLES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCycle(item.id)}
                    aria-pressed={cycle === item.id}
                    className={clsx(
                      "min-h-[40px] rounded-full px-5 text-sm font-medium transition-colors",
                      cycle === item.id ? "bg-forest text-ivory" : "text-charcoal/70 hover:text-forest",
                    )}
                  >
                    {item.label}
                    {item.id === "annual" ? (
                      <span className={clsx("ml-2 rounded-full px-1.5 py-0.5 text-[10px] font-semibold", cycle === "annual" ? "bg-gold-soft text-forest-deep" : "bg-gold-pale text-[#5E4722]")}>
                        2 months free
                      </span>
                    ) : null}
                  </button>
                ))}
              </div>
            </div>

            <div role="radiogroup" aria-label="Choose a plan" className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {resolvedPlans.map((plan) => {
                const selected = planId === plan.id;
                const q = planQuote(plan, cycle);
                const savings = annualSavings(plan);
                if (plan.customPricing) {
                  return (
                    <div key={plan.id} className="flex flex-col rounded-2xl border border-dashed border-line bg-ivory/50 p-5">
                      <h3 className="font-display text-xl text-charcoal">{plan.name}</h3>
                      <p className="mt-1 text-xs text-muted">{plan.tagline}</p>
                      <p className="mt-3 font-display text-3xl text-charcoal">Custom</p>
                      <p className="mt-2 flex-1 text-xs leading-relaxed text-muted">
                        Unlimited listings, team seats and a dedicated account manager, tailored with our team.
                      </p>
                      <Link
                        href={`/contact?plan=${encodeURIComponent(plan.name)}${isProviderCategory(category) ? `&category=${category}` : ""}`}
                        className="btn-outline btn-sm mt-4 w-full"
                      >
                        Talk to our team
                      </Link>
                    </div>
                  );
                }
                return (
                  <button
                    key={plan.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setPlanId(plan.id)}
                    className={clsx(
                      "relative flex flex-col rounded-2xl border-2 p-5 text-left transition-all",
                      selected
                        ? "border-forest bg-white shadow-lift"
                        : "border-line bg-white hover:border-forest/40 hover:shadow-card",
                    )}
                  >
                    {plan.recommended ? (
                      <span className="absolute -top-2.5 right-4 rounded-full bg-forest-deep px-2.5 py-0.5 text-[9px] font-semibold uppercase tracking-luxe text-gold-soft">
                        Recommended
                      </span>
                    ) : null}
                    <span className="flex items-center justify-between gap-2">
                      <span className="font-display text-xl text-charcoal">{plan.name}</span>
                      <span
                        className={clsx(
                          "flex h-5 w-5 flex-none items-center justify-center rounded-full border",
                          selected ? "border-forest bg-forest text-ivory" : "border-line bg-white text-transparent",
                        )}
                      >
                        <CheckIcon className="h-3 w-3" strokeWidth={2.6} />
                      </span>
                    </span>
                    <span className="mt-1 text-xs text-muted">{plan.tagline}</span>
                    <span className="mt-3 flex items-baseline gap-1">
                      {plan.free ? (
                        <>
                          <span className="font-display text-3xl text-charcoal">{money(0)}</span>
                          <span className="text-xs text-muted">forever</span>
                        </>
                      ) : q ? (
                        <>
                          <span className="tabular font-display text-3xl text-charcoal">
                            {cycle === "monthly" ? money(plan.effectiveMonthlyCents) : money(plan.effectiveAnnualCents)}
                          </span>
                          <span className="text-xs text-muted">{cycle === "monthly" ? "/ month" : "/ year"}</span>
                        </>
                      ) : (
                        <span className="font-display text-3xl text-charcoal">—</span>
                      )}
                    </span>
                    {!plan.free && !q ? (
                      <span className="mt-1 text-[11px] text-muted">Pricing is not configured for this plan yet.</span>
                    ) : cycle === "annual" && savings && !plan.free ? (
                      <span className="mt-1.5 inline-flex w-fit rounded-full bg-gold-pale px-2 py-0.5 text-[10px] font-medium text-[#5E4722]">
                        Save {money(savings.cents)} a year{savings.monthsFree >= 1 ? ` · ${savings.monthsFree} months free` : ""}
                      </span>
                    ) : null}
                    <span className="mt-3 block text-[11px] leading-relaxed text-muted">
                      {limitText(plan.listingLimit)} listings · {limitText(plan.staffLimit)} staff ·{" "}
                      {plan.featuredPlacements > 0 ? `${plan.featuredPlacements} featured` : "no featured placements"}
                    </span>
                    <span className="mt-2 block text-[11px] text-muted">
                      {ANALYTICS_LABELS[plan.analyticsLevel] ?? plan.analyticsLevel} · {SUPPORT_LABELS[plan.supportLevel] ?? plan.supportLevel}
                    </span>
                    {selected ? (
                      <span className="mt-3 text-[11px] font-semibold text-forest">Selected</span>
                    ) : null}
                  </button>
                );
              })}
            </div>

            {props.tax.configured ? (
              <p className="mt-4 text-xs text-muted">
                Prices exclude {props.tax.label} ({props.tax.ratePct}%), which is calculated at checkout.
              </p>
            ) : null}

            <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
              <button type="button" className="btn-ghost" onClick={() => go(4)} disabled={anyBusy}>
                <ArrowLeftIcon className="h-4 w-4" />
                Back
              </button>
              <button type="button" className="btn-primary btn-lg w-full sm:w-auto" onClick={handlePlan} disabled={anyBusy}>
                {busy === "plan" ? "Saving…" : "Review order"}
                {busy === "plan" ? null : <ArrowRightIcon className="h-4 w-4" />}
              </button>
            </div>
          </div>
        ) : null}

        {/* 6 · Review */}
        {stepId === "review" ? (
          <div>
            <p className="eyebrow-ink">Step 7 · Review your order</p>
            <h2 className="mt-2 font-display text-3xl text-charcoal">Review before you continue</h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
              Check your plan and order summary. {selectedPlan?.free ? "The free plan activates immediately." : "You will choose how to pay on the next step — your plan activates only once payment is verified."}
            </p>

            {!selectedPlan || !quote || !totals ? (
              <div className="mt-6">
                <Notice tone="error">
                  No plan is selected.{" "}
                  <button type="button" className="underline underline-offset-2" onClick={() => go(5)}>
                    Choose a plan
                  </button>
                  .
                </Notice>
              </div>
            ) : (
              <div className="mt-6 grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
                <div className="rounded-2xl border border-line bg-white p-5 md:p-6">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Order summary</p>
                  <dl className="mt-4 space-y-0 divide-y divide-line/70">
                    <div className="flex items-baseline justify-between gap-4 py-2.5 text-sm">
                      <dt className="text-muted">Plan</dt>
                      <dd className="font-medium text-charcoal">
                        {selectedPlan.name}
                        {selectedPlan.recommended ? <span className="ml-2 rounded-full bg-gold-pale px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-[#5E4722]">Recommended</span> : null}
                      </dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-4 py-2.5 text-sm">
                      <dt className="text-muted">Provider category</dt>
                      <dd className="font-medium text-charcoal">{catMeta?.singular ?? categoryLabel(category)}</dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-4 py-2.5 text-sm">
                      <dt className="text-muted">Billing period</dt>
                      <dd className="font-medium text-charcoal">
                        {selectedPlan.free ? "Free — no expiry" : cycle === "annual" ? "Annual · prepaid for 12 months" : "Monthly · prepaid for 1 month"}
                      </dd>
                    </div>
                    {selectedPlan.free ? (
                      <div className="flex items-baseline justify-between gap-4 py-2.5 text-sm">
                        <dt className="text-muted">Starter plan</dt>
                        <dd className="tabular font-medium text-charcoal">{money(0)}</dd>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-baseline justify-between gap-4 py-2.5 text-sm">
                          <dt className="text-muted">
                            {cycle === "annual"
                              ? `${selectedPlan.name} — 12 months (${money(selectedPlan.effectiveMonthlyCents)} × 12)`
                              : `${selectedPlan.name} — 1 month`}
                          </dt>
                          <dd className="tabular font-medium text-charcoal">{money(quote.listSubtotalCents)}</dd>
                        </div>
                        {quote.discountCents > 0 ? (
                          <div className="flex items-baseline justify-between gap-4 py-2.5 text-sm">
                            <dt className="text-[#5E4722]">{quote.discountLabel ?? "Discount"}</dt>
                            <dd className="tabular font-medium text-[#5E4722]">−{money(quote.discountCents)}</dd>
                          </div>
                        ) : null}
                        <div className="flex items-baseline justify-between gap-4 py-2.5 text-sm">
                          <dt className="text-muted">Subtotal</dt>
                          <dd className="tabular font-medium text-charcoal">{money(totals.discountedSubtotalCents)}</dd>
                        </div>
                        {props.tax.configured ? (
                          <div className="flex items-baseline justify-between gap-4 py-2.5 text-sm">
                            <dt className="text-muted">
                              {props.tax.label} ({props.tax.ratePct}%)
                            </dt>
                            <dd className="tabular font-medium text-charcoal">{money(totals.taxCents)}</dd>
                          </div>
                        ) : null}
                      </>
                    )}
                    <div className="flex items-baseline justify-between gap-4 py-3.5">
                      <dt className="font-display text-lg text-charcoal">Total due {selectedPlan.free ? "today" : "after checkout"}</dt>
                      <dd className="tabular font-display text-2xl text-forest">{money(totals.totalCents)}</dd>
                    </div>
                  </dl>

                  {renewal ? (
                    <p className="mt-2 text-xs leading-relaxed text-muted">
                      This renews your current plan — the new {quote.months === 12 ? "12-month" : "1-month"} period is added
                      to your existing end date once payment is confirmed.
                    </p>
                  ) : props.currentSubscription ? (
                    <p className="mt-2 text-xs leading-relaxed text-muted">
                      Your new plan and billing period start when payment is confirmed. Unused time on{" "}
                      {props.currentSubscription.planName} is not carried over — see our{" "}
                      <Link href="/policies/refund" target="_blank" className="link-quiet">
                        refund policy
                      </Link>
                      .
                    </p>
                  ) : null}
                </div>

                <div className="space-y-4">
                  <div className="rounded-2xl border border-line bg-ivory/60 p-5">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">What happens next</p>
                    <ol className="mt-3 space-y-2 text-[13px] text-charcoal/80">
                      {selectedPlan.free ? (
                        <>
                          <li>1. Your Starter plan activates immediately — no payment needed.</li>
                          <li>2. Add your first services from your workspace.</li>
                          <li>3. Your verification documents (if submitted) are reviewed by our team.</li>
                        </>
                      ) : (
                        <>
                          <li>1. Continue to the secure checkout page to choose a payment method.</li>
                          <li>2. Your plan activates only after the payment is verified.</li>
                          <li>3. Your invoice and receipt appear in your subscription dashboard.</li>
                        </>
                      )}
                    </ol>
                    <p className="mt-3 text-[11px] leading-relaxed text-muted">
                      {props.paymentMethods.length > 0 ? (
                        <>Payment methods available: {props.paymentMethods.map((m) => m.label).join(" · ")}.</>
                      ) : selectedPlan.free ? null : (
                        <>No online payment method is configured in this environment yet — you can still create the order and arrange payment with our team.</>
                      )}
                    </p>
                  </div>

                  {selectedPlan.free ? null : (
                    <div className="rounded-2xl border border-line bg-white p-5">
                      <label className="flex cursor-pointer items-start gap-3 text-[13px] leading-relaxed text-charcoal/85">
                        <input
                          type="checkbox"
                          checked={terms}
                          onChange={(e) => setTerms(e.target.checked)}
                          className="mt-0.5 h-4 w-4 flex-none accent-[#1E3A2F]"
                          aria-describedby="terms-hint"
                        />
                        <span>
                          I agree to the{" "}
                          <Link href="/policies/terms" target="_blank" className="link-quiet">
                            Terms of Service
                          </Link>{" "}
                          and{" "}
                          <Link href="/policies/refund" target="_blank" className="link-quiet">
                            Refund Policy
                          </Link>
                          . I understand plans are prepaid for the period chosen, renew only when I place a new order, and
                          do not guarantee bookings.
                        </span>
                      </label>
                      <p id="terms-hint" className="mt-2 text-[11px] text-muted">
                        Required before continuing.
                      </p>
                    </div>
                  )}
                  {selectedPlan.free ? (
                    <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-line bg-white p-5 text-[13px] leading-relaxed text-charcoal/85">
                      <input
                        type="checkbox"
                        checked={terms}
                        onChange={(e) => setTerms(e.target.checked)}
                        className="mt-0.5 h-4 w-4 flex-none accent-[#1E3A2F]"
                      />
                      <span>
                        I agree to the{" "}
                        <Link href="/policies/terms" target="_blank" className="link-quiet">
                          Terms of Service
                        </Link>{" "}
                        and{" "}
                        <Link href="/policies/privacy" target="_blank" className="link-quiet">
                          Privacy Policy
                        </Link>
                        .
                      </span>
                    </label>
                  ) : null}
                </div>
              </div>
            )}

            <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
              <button type="button" className="btn-ghost" onClick={() => go(5)} disabled={anyBusy}>
                <ArrowLeftIcon className="h-4 w-4" />
                Back to plan
              </button>
              <button
                type="button"
                className="btn-gold-ink btn-lg w-full sm:w-auto"
                onClick={handleSubmit}
                disabled={anyBusy || !selectedPlan}
              >
                {busy === "submit"
                  ? "Preparing checkout…"
                  : selectedPlan?.free
                    ? "Activate free plan"
                    : "Continue to payment"}
                {busy === "submit" ? (
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-forest-deep/30 border-t-forest-deep" aria-hidden="true" />
                ) : (
                  <ArrowRightIcon className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
        ) : null}
      </div>

      <p className="mt-4 flex items-center justify-center gap-2 text-center text-xs text-muted">
        <ShieldIcon className="h-3.5 w-3.5 flex-none text-forest" />
        Your progress is saved as you go — you can safely close this page and return later.
      </p>
    </div>
  );
}
