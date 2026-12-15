"use client";

import Link from "next/link";
import { Fragment, useMemo, useState, type ReactNode } from "react";
import clsx from "clsx";
import {
  ANALYTICS_LABELS,
  BILLING_CYCLES,
  categoryMeta,
  PROVIDER_CATEGORIES,
  SUPPORT_LABELS,
  type BillingCycle,
  type ProviderCategoryId,
} from "@/lib/subscription/catalog";
import { HOW_IT_WORKS_STEPS, TRUST_POINTS, VALUE_PILLARS, type FaqEntry } from "@/lib/subscription/content";
import {
  annualSavings,
  formatCents,
  limitText,
  planQuote,
  resolvePlan,
  type PlanView,
  type ResolvedPlan,
} from "@/lib/subscription/pricing";
import type { PublicContactConfig, PublicPaymentMethod } from "@/lib/subscription/config";
import { ArrowRightIcon, CheckIcon, ChevronDownIcon, DiamondIcon, MinusIcon, ShieldIcon } from "./icons";

export interface PricingExperienceProps {
  plans: PlanView[];
  defaultCycle: BillingCycle;
  defaultCategory: ProviderCategoryId;
  tax: { ratePct: number; label: string; configured: boolean };
  paymentMethods: PublicPaymentMethod[];
  contact: PublicContactConfig;
  faq: FaqEntry[];
  signedIn: boolean;
}

const SHARED_FEATURES = [
  "Professional public provider profile",
  "Service listings within your plan allowance",
  "Booking enquiry inbox",
  "Day-by-day itinerary planner",
  "Quotations & branded PDF proposals",
  "Clients, bookings & document workspace",
];

function tierText(plan: ResolvedPlan): string {
  switch (plan.id) {
    case "starter":
      return "Core category tools";
    case "professional":
      return "Core + quoting & planning tools";
    case "business_growth":
      return "Core + quoting, planning & featured discovery";
    case "enterprise":
      return "Everything in Business Growth, tailored";
    default:
      return plan.resolvedFeatures.length > 0 ? "Category tools included" : "—";
  }
}

function boolCell(on: boolean): ReactNode {
  return on ? (
    <span className="inline-flex items-center gap-1.5 text-forest">
      <CheckIcon className="h-3.5 w-3.5 flex-none" />
      Included
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 text-muted">
      <MinusIcon className="h-3.5 w-3.5 flex-none" />
      Not included
    </span>
  );
}

export function PricingExperience({
  plans,
  defaultCycle,
  defaultCategory,
  tax,
  paymentMethods,
  contact,
  faq,
  signedIn,
}: PricingExperienceProps) {
  const [cycle, setCycle] = useState<BillingCycle>(defaultCycle);
  const [category, setCategory] = useState<ProviderCategoryId>(defaultCategory);
  const currency = plans[0]?.currency ?? "USD";
  const money = (cents: number | null | undefined) => formatCents(cents, currency);

  const resolvedPlans = useMemo(() => plans.map((plan) => resolvePlan(plan, category)), [plans, category]);
  const catMeta = categoryMeta(category);

  const maxSavingsPct = useMemo(() => {
    let max = 0;
    for (const plan of resolvedPlans) {
      const savings = annualSavings(plan);
      if (savings && savings.pct > max) max = savings.pct;
    }
    return max;
  }, [resolvedPlans]);

  const categoryTools = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const plan of resolvedPlans) {
      for (const feature of plan.resolvedFeatures) {
        const tiers = map.get(feature) ?? [];
        tiers.push(plan.name);
        map.set(feature, tiers);
      }
    }
    return Array.from(map.entries()).map(([feature, tiers]) => ({ feature, tiers }));
  }, [resolvedPlans]);

  const onboardingHref = (plan: PlanView, linkCycle: BillingCycle) => {
    const params = new URLSearchParams({
      plan: plan.id,
      category,
      billing: plan.free ? "free" : linkCycle,
    });
    return `/onboarding?${params.toString()}`;
  };

  const comparisonGroups: { title: string; rows: { label: string; hint?: string; render: (plan: ResolvedPlan) => ReactNode }[] }[] = [
    {
      title: "Allowances & promotional entitlements",
      rows: [
        { label: "Service listings", hint: "Published services you can offer", render: (p) => limitText(p.listingLimit) },
        { label: "Team accounts", hint: "Staff logins included", render: (p) => limitText(p.staffLimit) },
        {
          label: "Featured placements",
          hint: "Promotional visibility credits",
          render: (p) =>
            p.customPricing
              ? "Tailored to your portfolio"
              : p.featuredPlacements > 0
                ? `${p.featuredPlacements} included`
                : "Not included",
        },
      ],
    },
    {
      title: "Tools & workflow",
      rows: [
        { label: "Itinerary tools", hint: "Day-by-day planner", render: () => boolCell(true) },
        { label: "Quotations", hint: "Pricing, quotes & branded PDF proposals", render: () => boolCell(true) },
        { label: "Booking enquiries", hint: "Enquiry inbox & client records", render: () => boolCell(true) },
        {
          label: `Category tools — ${(catMeta?.label ?? "your category").toLowerCase()}`,
          render: (p) => tierText(p),
        },
      ],
    },
    {
      title: "Analytics, support & exclusions",
      rows: [
        { label: "Analytics", render: (p) => ANALYTICS_LABELS[p.analyticsLevel] ?? p.analyticsLevel },
        { label: "Team & support", render: (p) => SUPPORT_LABELS[p.supportLevel] ?? p.supportLevel },
        {
          label: "Not included",
          render: (p) =>
            p.excluded.length === 0 ? (
              <span className="text-muted">No plan-level exclusions</span>
            ) : (
              <span className="text-xs leading-relaxed text-muted">{p.excluded.join(" · ")}</span>
            ),
        },
      ],
    },
  ];

  return (
    <>
      {/* ───────────── 1 · Hero ───────────── */}
      <section className="border-b border-line/70">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 pb-14 pt-12 md:px-8 md:pt-20 lg:grid-cols-[1.04fr_0.96fr] lg:items-center lg:gap-14 lg:pb-24">
          <div>
            <p className="eyebrow-ink">FOR TOURISM PROFESSIONALS</p>
            <h1 className="mt-4 font-display text-[36px] leading-[1.08] text-charcoal sm:text-5xl lg:text-[56px]">
              Grow Your Tourism Business with Things To Do and Safaris.
            </h1>
            <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-charcoal/75">
              Create a professional profile, publish your services, manage booking enquiries and build itineraries — with
              plans that grow with you, from free to enterprise.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/onboarding" className="btn-gold-ink btn-lg w-full sm:w-auto">
                Become a Partner
              </Link>
              <a href="#plans" className="btn-outline btn-lg w-full sm:w-auto">
                Compare Plans
              </a>
            </div>
            <ul className="mt-8 space-y-2.5 text-sm text-charcoal/80">
              {TRUST_POINTS.map((point) => (
                <li key={point} className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-4 w-4 flex-none items-center justify-center rounded-full bg-forest text-ivory">
                    <CheckIcon className="h-2.5 w-2.5" strokeWidth={2.6} />
                  </span>
                  {point}
                </li>
              ))}
            </ul>
          </div>

          <div className="relative">
            <div className="overflow-hidden rounded-2xl border border-line shadow-lift">
              <picture>
                <source media="(max-width: 640px)" srcSet="/images/pricing-hero-800.jpg" width={800} height={457} />
                <img
                  src="/images/pricing-hero.jpg"
                  alt="An acacia tree on the Tanzanian savannah at golden hour"
                  width={1600}
                  height={914}
                  fetchPriority="high"
                  className="h-[250px] w-full object-cover sm:h-[320px] lg:h-[430px]"
                />
              </picture>
            </div>
            <div className="absolute -bottom-4 left-4 hidden rounded-xl border border-line bg-white/95 px-4 py-3 shadow-card backdrop-blur sm:block">
              <p className="text-[10px] font-semibold uppercase tracking-luxe text-[#7A5E33]">Tanzania · East Africa</p>
              <p className="mt-1 font-display text-sm text-charcoal">Built for the people who host the journey.</p>
            </div>
          </div>
        </div>
      </section>

      {/* ───────────── 2 · Trust & value ───────────── */}
      <section className="bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 md:px-8 md:py-20">
          <div className="max-w-2xl">
            <p className="eyebrow-ink">Why partners choose the marketplace</p>
            <h2 className="mt-3 text-3xl leading-tight text-charcoal md:text-4xl">
              One professional home for every part of your tourism business.
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-muted">
              From first impression to confirmed booking, the marketplace brings your profile, services, itineraries and
              client conversations together in one refined workspace.
            </p>
          </div>
          <div className="mt-10 grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-5">
            {VALUE_PILLARS.map((pillar, index) => (
              <div key={pillar.title} className="bg-white p-6">
                <span className="tabular font-display text-sm text-gold">0{index + 1}</span>
                <h3 className="mt-3 font-display text-lg leading-snug text-charcoal">{pillar.title}</h3>
                <p className="mt-2 text-[13px] leading-relaxed text-muted">{pillar.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ───────────── 3 + 4 · Plans ───────────── */}
      <section id="plans" className="border-t border-line/70">
        <div className="mx-auto max-w-7xl px-4 py-16 md:px-8 md:py-20">
          <div className="max-w-2xl">
            <p className="eyebrow-ink">Plans &amp; pricing</p>
            <h2 className="mt-3 text-3xl leading-tight text-charcoal md:text-4xl">Choose the plan that fits your ambition.</h2>
            <p className="mt-4 text-[15px] leading-relaxed text-muted">
              Every plan includes your professional profile, enquiry inbox and itinerary tools. Paid plans add reach,
              listings, team seats and support.
            </p>
          </div>

          <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted" id="billing-label">
                Billing period
              </p>
              <div role="group" aria-labelledby="billing-label" className="inline-flex rounded-full border border-line bg-white p-1 shadow-card">
                {BILLING_CYCLES.map((item) => {
                  const active = cycle === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setCycle(item.id)}
                      aria-pressed={active}
                      className={clsx(
                        "inline-flex min-h-[40px] items-center gap-2 rounded-full px-5 text-sm font-medium transition-colors",
                        active ? "bg-forest text-ivory" : "text-charcoal/75 hover:text-forest",
                      )}
                    >
                      {item.label}
                      {item.id === "annual" && maxSavingsPct > 0 ? (
                        <span
                          className={clsx(
                            "rounded-full px-1.5 py-0.5 text-[10px] font-semibold",
                            active ? "bg-gold-soft/90 text-forest-deep" : "bg-gold-pale text-[#7A5E33]",
                          )}
                        >
                          save up to {maxSavingsPct}%
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:text-right">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted" id="category-label">
                Pricing for
              </p>
              <div role="group" aria-labelledby="category-label" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-wrap lg:justify-end lg:px-0">
                {PROVIDER_CATEGORIES.map((item) => {
                  const active = category === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setCategory(item.id)}
                      aria-pressed={active}
                      className={clsx(
                        "min-h-[38px] flex-none rounded-full border px-4 text-[13px] font-medium transition-colors",
                        active
                          ? "border-forest bg-forest text-ivory"
                          : "border-line bg-white text-charcoal/80 hover:border-forest/40 hover:text-forest",
                      )}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-4 xl:items-stretch">
            {resolvedPlans.map((plan) => (
              <PlanCard key={plan.id} plan={plan} cycle={cycle} category={category} money={money} href={onboardingHref(plan, cycle)} />
            ))}
          </div>

          <div className="mt-7 flex flex-col gap-2.5 rounded-2xl border border-line bg-white/70 px-5 py-4 text-sm text-charcoal/80 sm:flex-row sm:items-center sm:justify-between">
            <span className="flex items-start gap-2.5">
              <ShieldIcon className="mt-0.5 h-4 w-4 flex-none text-forest" />
              {paymentMethods.length > 0 ? (
                <span>
                  Payment methods: <strong className="font-medium text-charcoal">{paymentMethods.map((m) => m.label).join(" · ")}</strong>
                </span>
              ) : (
                <span>No online payment method is configured yet — start on the free plan or contact our team to arrange payment.</span>
              )}
            </span>
            <span className="text-xs text-muted">
              {tax.configured
                ? `Prices exclude ${tax.label} (${tax.ratePct}%), calculated at checkout.`
                : `Prices in ${currency}. No automatic renewal — every plan is prepaid.`}
            </span>
          </div>
          <p className="mt-3 text-xs text-muted">
            Showing prices for <span className="font-medium text-charcoal">{catMeta?.label ?? category}</span>. A
            subscription gives you tools and visibility — it never guarantees bookings or revenue.
          </p>
        </div>
      </section>

      {/* ───────────── 5 · Comparison table ───────────── */}
      <section id="compare" className="border-t border-line/70 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 md:px-8 md:py-20">
          <div className="max-w-2xl">
            <p className="eyebrow-ink">Compare plans</p>
            <h2 className="mt-3 text-3xl leading-tight text-charcoal md:text-4xl">The details, side by side.</h2>
            <p className="mt-4 text-[15px] leading-relaxed text-muted">
              Listing limits, tools, analytics, team accounts, support and promotional entitlements for{" "}
              {(catMeta?.label ?? "your category").toLowerCase()} — updated with the billing period and category you chose
              above.
            </p>
          </div>

          <div className="mt-10 hidden overflow-hidden rounded-2xl border border-line bg-white shadow-card lg:block">
            <table className="w-full border-collapse text-sm">
              <caption className="sr-only">Feature comparison across plans</caption>
              <thead>
                <tr className="border-b border-line">
                  <th scope="col" className="w-[24%] px-5 py-4 text-left text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                    Feature
                  </th>
                  {resolvedPlans.map((plan) => (
                    <th
                      key={plan.id}
                      scope="col"
                      className={clsx("px-4 py-4 text-left align-bottom", plan.recommended && "bg-gold-pale/40")}
                    >
                      <span className="block font-display text-lg font-normal text-charcoal">{plan.name}</span>
                      <span className="mt-1 block text-xs font-normal text-muted">{priceSummary(plan, cycle, money)}</span>
                      {plan.recommended ? (
                        <span className="mt-2 inline-block rounded-full bg-forest-deep px-2 py-0.5 text-[9px] font-semibold uppercase tracking-luxe text-gold-soft">
                          Recommended
                        </span>
                      ) : null}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {comparisonGroups.map((group) => (
                  <Fragment key={group.title}>
                    <tr>
                      <th
                        colSpan={resolvedPlans.length + 1}
                        scope="colgroup"
                        className="border-b border-line bg-ivory/70 px-5 py-2.5 text-left text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7A5E33]"
                      >
                        {group.title}
                      </th>
                    </tr>
                    {group.rows.map((row) => (
                      <tr key={`${group.title}-${row.label}`} className="border-b border-line/60">
                        <th scope="row" className="px-5 py-3.5 text-left align-top font-medium text-charcoal">
                          {row.label}
                          {row.hint ? <span className="mt-0.5 block text-xs font-normal text-muted">{row.hint}</span> : null}
                        </th>
                        {resolvedPlans.map((plan) => (
                          <td
                            key={plan.id}
                            className={clsx(
                              "px-4 py-3.5 align-top text-[13px] text-charcoal/85",
                              plan.recommended && "bg-gold-pale/25",
                            )}
                          >
                            {row.render(plan)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile alternative: one expandable card per plan */}
          <div className="mt-8 space-y-3 lg:hidden">
            {resolvedPlans.map((plan) => (
              <details
                key={plan.id}
                className={clsx("faq-item card overflow-hidden", plan.recommended && "border-gold shadow-lift")}
              >
                <summary className="flex cursor-pointer items-center justify-between gap-3 px-4 py-4">
                  <span className="min-w-0">
                    <span className="flex flex-wrap items-center gap-2 font-display text-lg text-charcoal">
                      {plan.name}
                      {plan.recommended ? (
                        <span className="rounded-full bg-forest-deep px-2 py-0.5 font-sans text-[9px] font-semibold uppercase tracking-luxe text-gold-soft">
                          Recommended
                        </span>
                      ) : null}
                    </span>
                    <span className="mt-1 block text-xs text-muted">
                      {priceSummary(plan, cycle, money)} · {limitText(plan.listingLimit)} listings · {limitText(plan.staffLimit)} staff
                    </span>
                  </span>
                  <ChevronDownIcon className="faq-chevron h-4 w-4 flex-none text-muted transition-transform" />
                </summary>
                <div className="border-t border-line/70 px-4 pb-4 pt-2">
                  <dl className="divide-y divide-line/60">
                    {comparisonGroups.flatMap((group) =>
                      group.rows.map((row) => (
                        <div key={`${group.title}-${row.label}`} className="grid grid-cols-[44%_56%] gap-3 py-2.5 text-[13px]">
                          <dt className="text-muted">{row.label}</dt>
                          <dd className="text-charcoal">{row.render(plan)}</dd>
                        </div>
                      )),
                    )}
                  </dl>
                </div>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ───────────── 6 · Category-specific plans ───────────── */}
      <section id="categories" className="border-t border-line/70">
        <div className="mx-auto max-w-7xl px-4 py-16 md:px-8 md:py-20">
          <div className="max-w-2xl">
            <p className="eyebrow-ink">Tailored by category</p>
            <h2 className="mt-3 text-3xl leading-tight text-charcoal md:text-4xl">Plans shaped around what you actually do.</h2>
            <p className="mt-4 text-[15px] leading-relaxed text-muted">
              Choose your category to see the tools included for your kind of business and the configured prices that
              apply. Core marketplace features are shared by everyone — category tools are layered on top.
            </p>
          </div>

          <div role="group" aria-label="Provider category" className="mt-8 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {PROVIDER_CATEGORIES.map((item) => {
              const active = category === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setCategory(item.id)}
                  aria-pressed={active}
                  className={clsx(
                    "min-h-[48px] rounded-xl border px-3 py-3 text-left text-[13px] font-medium transition-colors",
                    active
                      ? "border-forest bg-forest text-ivory shadow-card"
                      : "border-line bg-white text-charcoal hover:border-forest/40 hover:text-forest",
                  )}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="mt-8 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
            <div className="card p-6 md:p-7">
              <p className="eyebrow-ink">{catMeta?.label ?? "Your category"}</p>
              <h3 className="mt-2 font-display text-2xl text-charcoal">
                {catMeta?.blurb ?? "Tools tailored to your category."}
              </h3>

              <div className="mt-6 grid gap-7 md:grid-cols-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                    Shared by every category
                  </p>
                  <ul className="mt-3 space-y-2.5 text-[13px] text-charcoal/85">
                    {SHARED_FEATURES.map((feature) => (
                      <li key={feature} className="flex items-start gap-2">
                        <CheckIcon className="mt-0.5 h-3.5 w-3.5 flex-none text-forest" />
                        {feature}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7A5E33]">
                    Specific to {catMeta?.label.toLowerCase() ?? "your category"}
                  </p>
                  <ul className="mt-3 space-y-3 text-[13px] text-charcoal/85">
                    {categoryTools.map(({ feature, tiers }) => (
                      <li key={feature} className="flex items-start gap-2">
                        <DiamondIcon className="mt-0.5 h-3.5 w-3.5 flex-none text-gold" />
                        <span>
                          {feature}
                          <span className="mt-0.5 block text-[11px] text-muted">
                            {tiers.length === resolvedPlans.length ? "All plans" : tiers.join(" · ")}
                          </span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            <div className="card flex flex-col p-6 md:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Configured prices</p>
                  <h3 className="mt-1 font-display text-xl text-charcoal">{catMeta?.label ?? "Your category"}</h3>
                </div>
                <div role="group" aria-label="Billing period" className="inline-flex rounded-full border border-line bg-ivory p-0.5">
                  {BILLING_CYCLES.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setCycle(item.id)}
                      aria-pressed={cycle === item.id}
                      className={clsx(
                        "min-h-[34px] rounded-full px-3.5 text-xs font-medium transition-colors",
                        cycle === item.id ? "bg-forest text-ivory" : "text-charcoal/70 hover:text-forest",
                      )}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <table className="table-base mt-5">
                <thead>
                  <tr>
                    <th scope="col">Plan</th>
                    <th scope="col" className={clsx("text-right", cycle === "monthly" && "text-forest")}>
                      Monthly
                    </th>
                    <th scope="col" className={clsx("text-right", cycle === "annual" && "text-forest")}>
                      Annual
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {resolvedPlans.map((plan) => {
                    const monthly = plan.customPricing ? "Custom" : plan.free ? "Free" : money(plan.effectiveMonthlyCents);
                    const annual = plan.customPricing ? "Custom" : plan.free ? "Free" : money(plan.effectiveAnnualCents);
                    return (
                      <tr key={plan.id}>
                        <th scope="row" className="text-left font-medium text-charcoal">
                          {plan.name}
                          {plan.recommended ? (
                            <span className="ml-2 rounded-full bg-gold-pale px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-[#7A5E33]">
                              Recommended
                            </span>
                          ) : null}
                        </th>
                        <td className={clsx("tabular text-right", cycle === "monthly" ? "font-semibold text-forest" : "text-muted")}>{monthly}</td>
                        <td className={clsx("tabular text-right", cycle === "annual" ? "font-semibold text-forest" : "text-muted")}>{annual}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              <div className="mt-auto pt-5">
                {catMeta ? (
                  <p className="text-xs leading-relaxed text-muted">
                    Prices shown are the configured {catMeta.label.toLowerCase()} rates for each plan; where a category has
                    no dedicated rate the standard plan price applies. Annual billing is prepaid for twelve months.
                  </p>
                ) : null}
                <Link href={onboardingHref(resolvedPlans.find((p) => p.recommended) ?? resolvedPlans[0], cycle)} className="btn-primary mt-4 w-full">
                  Start as a {catMeta?.singular.toLowerCase() ?? "partner"}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ───────────── 7 · How it works ───────────── */}
      <section id="how-it-works" className="border-t border-line/70 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 md:px-8 md:py-20">
          <div className="max-w-2xl">
            <p className="eyebrow-ink">How it works</p>
            <h2 className="mt-3 text-3xl leading-tight text-charcoal md:text-4xl">Five steps from sign-up to your first enquiry.</h2>
          </div>
          <ol className="mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-5">
            {HOW_IT_WORKS_STEPS.map((step, index) => (
              <li key={step.title} className="relative">
                <div className="flex items-center gap-3">
                  <span className="tabular flex h-9 w-9 flex-none items-center justify-center rounded-full border border-gold/50 bg-gold-pale/60 font-display text-sm text-forest-deep">
                    {index + 1}
                  </span>
                  <span className="hidden h-px flex-1 bg-line lg:block" aria-hidden="true" />
                </div>
                <h3 className="mt-4 font-display text-lg leading-snug text-charcoal">{step.title}</h3>
                <p className="mt-2 text-[13px] leading-relaxed text-muted">{step.body}</p>
              </li>
            ))}
          </ol>
          <div className="mt-10">
            <Link href="/onboarding" className="btn-primary">
              Start step one
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ───────────── 8 · FAQ ───────────── */}
      <section id="faq" className="border-t border-line/70">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 md:px-8 md:py-20 lg:grid-cols-[0.82fr_1.18fr]">
          <div>
            <p className="eyebrow-ink">Frequently asked questions</p>
            <h2 className="mt-3 text-3xl leading-tight text-charcoal md:text-4xl">Questions, answered plainly.</h2>
            <p className="mt-4 text-[15px] leading-relaxed text-muted">
              Everything about registration, verification, billing and what happens when a plan ends. Can’t find what you
              need? Our team is happy to help.
            </p>
            <div className="card mt-8 p-5">
              <p className="font-display text-lg text-charcoal">Still deciding?</p>
              <p className="mt-1 text-sm text-muted">Talk to a real person before you choose a plan.</p>
              <div className="mt-4 space-y-1.5 text-sm">
                {contact.email ? (
                  <p>
                    <span className="text-muted">Email: </span>
                    <a href={`mailto:${contact.email}`} className="link-quiet">
                      {contact.email}
                    </a>
                  </p>
                ) : null}
                {contact.phone ? (
                  <p>
                    <span className="text-muted">Phone: </span>
                    <a href={`tel:${contact.phone.replace(/\s+/g, "")}`} className="link-quiet">
                      {contact.phone}
                    </a>
                  </p>
                ) : null}
                {contact.hours ? <p className="text-muted">{contact.hours}</p> : null}
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link href="/help" className="btn-outline btn-sm">
                  Help centre
                </Link>
                <Link href="/contact" className="btn-primary btn-sm">
                  Contact our team
                </Link>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {faq.map((item, index) => (
              <details key={item.id} id={`faq-${item.id}`} className="faq-item card overflow-hidden" open={index === 0}>
                <summary className="flex cursor-pointer items-center justify-between gap-4 px-5 py-4">
                  <h3 className="font-display text-[17px] leading-snug text-charcoal">{item.question}</h3>
                  <ChevronDownIcon className="faq-chevron h-4 w-4 flex-none text-muted transition-transform" />
                </summary>
                <p className="border-t border-line/70 px-5 py-4 text-sm leading-relaxed text-charcoal/80">{item.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ───────────── 9 · Final conversion ───────────── */}
      <section className="relative overflow-hidden bg-forest-deep text-ivory">
        <div
          className="pointer-events-none absolute -right-32 -top-40 h-[420px] w-[420px] rounded-full border border-gold/20"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-48 -left-24 h-[440px] w-[440px] rounded-full border border-gold/10"
          aria-hidden="true"
        />
        <div className="relative mx-auto max-w-4xl px-4 py-20 text-center md:px-8 md:py-24">
          <p className="text-[11px] font-semibold uppercase tracking-luxe text-gold-soft">
            {signedIn ? "Your workspace awaits" : "Begin today"}
          </p>
          <h2 className="mt-4 font-display text-3xl leading-[1.12] sm:text-4xl md:text-[46px]">
            Your Next Chapter in Tourism Starts Here.
          </h2>
          <p className="mx-auto mt-5 max-w-2xl text-[15px] leading-relaxed text-ivory/75">
            Join as a tourism professional — set up your profile in a few guided steps, start free, and choose a plan
            when you are ready to grow.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row sm:gap-6">
            <Link href="/onboarding" className="btn-gold-ink btn-lg w-full sm:w-auto">
              Create Your Professional Account
            </Link>
            <Link
              href="/contact"
              className="inline-flex min-h-[44px] items-center gap-2 text-[15px] font-medium text-ivory underline decoration-gold-soft/50 underline-offset-4 transition-colors hover:decoration-gold-soft"
            >
              Contact Our Team
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
          </div>
          <p className="mt-6 text-xs text-ivory/50">
            Free plan available · No automatic renewal · Verification keeps the marketplace trusted
          </p>
        </div>
      </section>
    </>
  );
}

function priceSummary(plan: ResolvedPlan, cycle: BillingCycle, money: (cents: number | null | undefined) => string): string {
  if (plan.customPricing) return "Custom pricing";
  if (plan.free) return "Free forever";
  if (cycle === "monthly") return `${money(plan.effectiveMonthlyCents)} / month`;
  return `${money(plan.effectiveAnnualCents)} / year`;
}

function PlanCard({
  plan,
  cycle,
  category,
  money,
  href,
}: {
  plan: ResolvedPlan;
  cycle: BillingCycle;
  category: ProviderCategoryId;
  money: (cents: number | null | undefined) => string;
  href: string;
}) {
  const quote = planQuote(plan, cycle);
  const savings = annualSavings(plan);
  const priceKey = `${plan.id}-${cycle}-${category}-${plan.effectiveMonthlyCents ?? "x"}-${plan.effectiveAnnualCents ?? "x"}`;
  const override = plan.categories.find((c) => c.category === category);
  const tailored =
    Boolean(override) &&
    (override?.monthlyPriceCents !== plan.monthlyPriceCents || override?.annualPriceCents !== plan.annualPriceCents);
  const catLabelPlural = categoryMeta(category)?.label ?? "your category";
  const featuredDisplay = plan.customPricing
    ? "Tailored"
    : plan.featuredPlacements > 0
      ? String(plan.featuredPlacements)
      : "None";

  return (
    <article
      className={clsx(
        "relative flex h-full flex-col rounded-2xl bg-white p-6",
        plan.recommended
          ? "border-2 border-gold shadow-lift xl:-mt-3 xl:mb-[-12px] xl:pb-9"
          : "border border-line shadow-card",
      )}
      aria-label={`${plan.name} plan`}
    >
      {plan.recommended ? (
        <p className="absolute -top-3 left-6 rounded-full bg-forest-deep px-3 py-1 text-[10px] font-semibold uppercase tracking-luxe text-gold-soft">
          Recommended
        </p>
      ) : null}

      <div>
        <h3 className="font-display text-2xl text-charcoal">{plan.name}</h3>
        <p className="mt-1 text-[13px] text-muted">{plan.tagline}</p>
      </div>

      <div key={priceKey} className="fade-swap mt-5">
        {plan.free ? (
          <>
            <p className="tabular flex items-baseline gap-1.5">
              <span className="font-display text-[40px] leading-none text-charcoal">{money(0)}</span>
              <span className="text-sm text-muted">forever</span>
            </p>
            <p className="mt-2 text-xs text-muted">Free plan · no card required</p>
          </>
        ) : plan.customPricing ? (
          <>
            <p className="font-display text-[40px] leading-none text-charcoal">Custom</p>
            <p className="mt-2 text-xs text-muted">Tailored to your operation — speak with our team</p>
          </>
        ) : quote ? (
          cycle === "monthly" ? (
            <>
              <p className="tabular flex items-baseline gap-1.5">
                <span className="font-display text-[40px] leading-none text-charcoal">{money(plan.effectiveMonthlyCents)}</span>
                <span className="text-sm text-muted">/ month</span>
              </p>
              <p className="mt-2 text-xs text-muted">Billed monthly · prepaid, no auto-renewal</p>
            </>
          ) : (
            <>
              <p className="tabular flex items-baseline gap-1.5">
                <span className="font-display text-[40px] leading-none text-charcoal">{money(plan.effectiveAnnualCents)}</span>
                <span className="text-sm text-muted">/ year</span>
              </p>
              <p className="mt-2 text-xs text-muted">
                Billed annually · {money(quote.monthlyEquivalentCents)}/mo equivalent
              </p>
              {savings ? (
                <p className="mt-2 inline-flex flex-wrap items-center gap-1.5 rounded-full bg-gold-pale px-2.5 py-1 text-[11px] font-medium text-[#5E4722]">
                  <span className="tabular line-through decoration-[#5E4722]/50">{money((plan.effectiveMonthlyCents ?? 0) * 12)}</span>
                  <span>Save {money(savings.cents)} a year{savings.monthsFree >= 1 ? ` (${savings.monthsFree} months free)` : ""}</span>
                </p>
              ) : null}
            </>
          )
        ) : (
          <>
            <p className="font-display text-[40px] leading-none text-charcoal">—</p>
            <p className="mt-2 text-xs text-muted">Pricing for this plan is not configured yet.</p>
          </>
        )}
        {tailored ? (
          <p className="mt-2 text-[11px] font-medium text-[#7A5E33]">Tailored {catLabelPlural.toLowerCase()} pricing applied</p>
        ) : null}
      </div>

      <p className="mt-4 text-[13px] leading-relaxed text-muted">{plan.description}</p>

      <dl className="mt-5 grid grid-cols-3 gap-2 rounded-xl border border-line/80 bg-ivory/60 p-3 text-center">
        <div>
          <dt className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">Listings</dt>
          <dd className="tabular mt-1 font-display text-[17px] leading-tight text-forest">{limitText(plan.listingLimit)}</dd>
        </div>
        <div>
          <dt className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">Staff</dt>
          <dd className="tabular mt-1 font-display text-[17px] leading-tight text-forest">{limitText(plan.staffLimit)}</dd>
        </div>
        <div>
          <dt className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">Featured</dt>
          <dd className="mt-1 font-display text-[17px] leading-tight text-forest">{featuredDisplay}</dd>
        </div>
      </dl>

      <ul className="mt-5 space-y-2 text-[13px]">
        {plan.features.map((feature) =>
          feature.startsWith("Everything in") ? (
            <li key={feature} className="text-[12px] font-medium text-muted">
              {feature}
            </li>
          ) : (
            <li key={feature} className="flex items-start gap-2">
              <CheckIcon className="mt-0.5 h-3.5 w-3.5 flex-none text-forest" />
              <span className="text-charcoal/85">{feature}</span>
            </li>
          ),
        )}
      </ul>

      {plan.resolvedFeatures.length > 0 ? (
        <div className="mt-4 rounded-lg bg-gold-pale/50 px-3 py-3">
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7A5E33]">
            For {catLabelPlural.toLowerCase()}
          </p>
          <ul className="mt-2 space-y-1.5 text-xs text-charcoal/80">
            {plan.resolvedFeatures.map((feature) => (
              <li key={feature} className="flex items-start gap-2">
                <DiamondIcon className="mt-0.5 h-3 w-3 flex-none text-gold" />
                {feature}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {plan.excluded.length > 0 ? (
        <div className="mt-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">Not included</p>
          <ul className="mt-1.5 space-y-1 text-xs text-muted">
            {plan.excluded.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <MinusIcon className="mt-0.5 h-3 w-3 flex-none" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="mt-auto pt-6">
        {plan.customPricing ? (
          <Link
            href={`/contact?plan=${encodeURIComponent(plan.name)}&category=${category}`}
            className={clsx("w-full", plan.recommended ? "btn-gold-ink" : "btn-outline")}
          >
            Talk to our team
          </Link>
        ) : (
          <Link href={href} className={clsx("w-full", plan.recommended ? "btn-gold-ink" : "btn-primary")}>
            {plan.free ? "Start free" : `Choose ${plan.name}`}
          </Link>
        )}
        <p className="mt-2 text-center text-[11px] text-muted">
          {plan.free
            ? "No card required · upgrade anytime"
            : plan.customPricing
              ? "Tailored proposal and invoice"
              : cycle === "annual"
                ? "Prepaid for 12 months"
                : "Prepaid for 1 month"}
        </p>
      </div>
    </article>
  );
}
