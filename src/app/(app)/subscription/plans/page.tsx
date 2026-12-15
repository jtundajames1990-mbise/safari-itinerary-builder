import type { Metadata } from "next";
import Link from "next/link";
import clsx from "clsx";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/ui";
import {
  ANALYTICS_LABELS,
  categoryLabel,
  isProviderCategory,
  SUBSCRIPTION_STATUS_LABELS,
  SUPPORT_LABELS,
} from "@/lib/subscription/catalog";
import { getPlans } from "@/lib/subscription/plans";
import { annualSavings, formatCents, limitText, resolvePlan, type ResolvedPlan } from "@/lib/subscription/pricing";
import { formatDay } from "@/lib/subscription/dates";
import { getPlanContext } from "@/lib/subscription/service";
import { getTaxConfig } from "@/lib/subscription/config";
import { CheckIcon, DiamondIcon, MinusIcon } from "@/components/public/icons";

export const metadata: Metadata = {
  title: "Choose a plan · Things To Do and Safaris",
};

export const dynamic = "force-dynamic";

function PlanColumn({
  plan,
  category,
  current,
  usable,
  currentCycle,
}: {
  plan: ResolvedPlan;
  category: string;
  current: boolean;
  usable: boolean;
  currentCycle: string | null;
}) {
  const money = (cents: number | null) => formatCents(cents, plan.currency, { alwaysDecimals: cents !== null && cents % 100 !== 0 });
  const savings = annualSavings(plan);
  const base = `/onboarding?plan=${encodeURIComponent(plan.id)}&category=${encodeURIComponent(category)}`;
  const monthlyLabel =
    current && usable && currentCycle === "monthly"
      ? "Renew monthly"
      : current && !usable
        ? "Reactivate monthly"
        : "Choose monthly";
  const annualLabel =
    current && usable && currentCycle === "annual"
      ? "Renew annual"
      : current && !usable
        ? "Reactivate annual"
        : "Choose annual";

  if (plan.customPricing) {
    return (
      <div className="flex flex-col rounded-2xl border border-dashed border-line bg-ivory/50 p-5 md:p-6">
        <p className="eyebrow-ink text-[10px]">Enterprise</p>
        <h2 className="mt-1.5 font-display text-2xl text-charcoal">{plan.name}</h2>
        <p className="mt-1 text-xs text-muted">{plan.tagline}</p>
        <p className="mt-4 font-display text-3xl text-charcoal">Custom</p>
        <p className="mt-1 text-[11px] text-muted">Tailored commercial terms</p>
        <p className="mt-3 text-[13px] leading-relaxed text-charcoal/75">{plan.description}</p>
        <ul className="mt-4 flex-1 space-y-2 text-[13px] text-charcoal/80">
          {plan.features
            .filter((f) => !f.startsWith("Everything in"))
            .map((feature) => (
              <li key={feature} className="flex items-start gap-2">
                <CheckIcon className="mt-0.5 h-3.5 w-3.5 flex-none text-forest" />
                <span>{feature}</span>
              </li>
            ))}
        </ul>
        {current ? (
          <p className="mt-4 rounded-lg bg-forest-mist/70 px-3 py-2 text-xs text-forest-deep">
            Your workspace is on tailored Enterprise terms. Contact your account manager for changes.
          </p>
        ) : (
          <Link
            href={`/contact?plan=${encodeURIComponent(plan.name)}&category=${encodeURIComponent(category)}`}
            className="btn-outline mt-5 w-full"
          >
            Talk to our team
          </Link>
        )}
      </div>
    );
  }

  return (
    <div
      className={clsx(
        "relative flex flex-col rounded-2xl border-2 bg-white p-5 md:p-6",
        plan.recommended ? "border-forest shadow-lift" : "border-line",
      )}
    >
      {plan.recommended ? (
        <span className="absolute -top-2.5 left-5 rounded-full bg-forest-deep px-2.5 py-0.5 text-[9px] font-semibold uppercase tracking-luxe text-gold-soft">
          Recommended
        </span>
      ) : null}
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="font-display text-2xl text-charcoal">{plan.name}</h2>
          <p className="mt-0.5 text-xs text-muted">{plan.tagline}</p>
        </div>
        {current ? (
          <span className="chip flex-none border border-forest/25 bg-forest-mist text-[10px] text-forest-deep">
            {usable ? "Current plan" : "Previous plan"}
          </span>
        ) : null}
      </div>

      {plan.free ? (
        <div className="mt-4">
          <p className="font-display text-3xl text-charcoal">{money(0)}</p>
          <p className="mt-0.5 text-[11px] text-muted">Free forever · no card required</p>
        </div>
      ) : (
        <div className="mt-4 space-y-1.5">
          <p className="flex items-baseline gap-1.5">
            <span className="tabular font-display text-3xl text-charcoal">{money(plan.effectiveMonthlyCents)}</span>
            <span className="text-xs text-muted">/ month</span>
          </p>
          <p className="flex flex-wrap items-baseline gap-x-1.5 text-xs text-muted">
            <span>
              or <span className="tabular font-semibold text-charcoal">{money(plan.effectiveAnnualCents)}</span> / year
            </span>
            {savings ? (
              <span className="inline-flex rounded-full bg-gold-pale px-2 py-0.5 text-[10px] font-medium text-[#5E4722]">
                save {money(savings.cents)}
                {savings.monthsFree >= 1 ? ` · ${savings.monthsFree} months free` : ` · ${savings.pct}%`}
              </span>
            ) : null}
          </p>
        </div>
      )}

      <p className="mt-3 text-[13px] leading-relaxed text-charcoal/75">{plan.description}</p>

      <dl className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-ivory/70 p-3 text-center">
        <div>
          <dt className="text-[9px] font-semibold uppercase tracking-[0.1em] text-muted">Listings</dt>
          <dd className="mt-0.5 font-display text-lg text-forest">{limitText(plan.listingLimit)}</dd>
        </div>
        <div>
          <dt className="text-[9px] font-semibold uppercase tracking-[0.1em] text-muted">Staff</dt>
          <dd className="mt-0.5 font-display text-lg text-forest">{limitText(plan.staffLimit)}</dd>
        </div>
        <div>
          <dt className="text-[9px] font-semibold uppercase tracking-[0.1em] text-muted">Featured</dt>
          <dd className="mt-0.5 font-display text-lg text-forest">{plan.featuredPlacements > 0 ? plan.featuredPlacements : "—"}</dd>
        </div>
      </dl>

      <ul className="mt-4 flex-1 space-y-2 text-[13px] text-charcoal/80">
        {plan.features
          .filter((f) => !f.startsWith("Everything in"))
          .map((feature) => (
            <li key={feature} className="flex items-start gap-2">
              <CheckIcon className="mt-0.5 h-3.5 w-3.5 flex-none text-forest" />
              <span>{feature}</span>
            </li>
          ))}
        <li className="flex items-start gap-2 text-[12px] text-muted">
          <CheckIcon className="mt-0.5 h-3.5 w-3.5 flex-none text-forest/70" />
          <span>
            {ANALYTICS_LABELS[plan.analyticsLevel] ?? plan.analyticsLevel} · {SUPPORT_LABELS[plan.supportLevel] ?? plan.supportLevel}
          </span>
        </li>
        {plan.resolvedFeatures.length > 0 ? (
          <li className="mt-3 rounded-xl bg-gold-pale/40 p-3">
            <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7A5E33]">
              <DiamondIcon className="h-3 w-3" />
              For {categoryLabel(category).toLowerCase()}
            </p>
            <ul className="mt-1.5 space-y-1 text-[12px] text-charcoal/80">
              {plan.resolvedFeatures.map((f) => (
                <li key={f}>· {f}</li>
              ))}
            </ul>
          </li>
        ) : null}
        {plan.excluded.length > 0 ? (
          <li className="mt-3 rounded-xl bg-ivory/70 p-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">Not included</p>
            <ul className="mt-1.5 space-y-1 text-[12px] text-muted">
              {plan.excluded.map((f) => (
                <li key={f} className="flex items-start gap-1.5">
                  <MinusIcon className="mt-0.5 h-3 w-3 flex-none" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          </li>
        ) : null}
      </ul>

      <div className="mt-5 space-y-2">
        {plan.free ? (
          current && usable ? (
            <p className="rounded-lg bg-forest-mist/70 px-3 py-2 text-center text-xs text-forest-deep">
              You’re on Starter — the free plan.
            </p>
          ) : (
            <Link href={`${base}&billing=monthly`} className="btn-outline w-full">
              {current ? "Return to Starter (free)" : "Switch to Starter (free)"}
            </Link>
          )
        ) : (
          <>
            <Link
              href={`${base}&billing=annual`}
              className={clsx("w-full", plan.recommended ? "btn-gold-ink" : "btn-primary")}
            >
              {annualLabel} · {money(plan.effectiveAnnualCents)}
            </Link>
            <Link href={`${base}&billing=monthly`} className="btn-outline w-full">
              {monthlyLabel} · {money(plan.effectiveMonthlyCents)}
            </Link>
            {!plan.free ? <p className="text-center text-[10px] text-muted">You’ll review the full order before paying.</p> : null}
          </>
        )}
      </div>
    </div>
  );
}

export default async function SubscriptionPlansPage() {
  const user = await requireUser();
  const [ctx, profile, plans] = await Promise.all([
    getPlanContext(user.operatorId),
    db.partnerProfile.findUnique({ where: { operatorId: user.operatorId }, select: { category: true } }),
    getPlans(),
  ]);

  const sub = ctx.subscription;
  const effStatus = ctx.effective.status;
  const usable = effStatus === "ACTIVE" || effStatus === "EXPIRING" || effStatus === "CANCELLING";
  const category = isProviderCategory(sub?.category)
    ? sub!.category
    : isProviderCategory(profile?.category)
      ? profile!.category
      : "tour_operator";
  const tax = getTaxConfig();
  const resolvedPlans = plans.map((p) => resolvePlan(p, category));
  const statusLabel = SUBSCRIPTION_STATUS_LABELS[effStatus] ?? effStatus;
  const endText = sub?.currentPeriodEnd ? formatDay(sub.currentPeriodEnd) : null;

  return (
    <div>
      <div className="mb-6">
        <Link href="/subscription" className="link-quiet text-xs font-medium">
          ← Back to subscription
        </Link>
      </div>
      <PageHeader
        eyebrow="Plans"
        title={sub ? "Renew or change your plan" : "Choose your plan"}
        description={`Pricing shown for ${categoryLabel(category)}. Every plan is prepaid for the period you choose and never renews automatically.`}
      />

      {sub ? (
        <div className="mb-6 rounded-2xl border border-line bg-ivory/70 px-5 py-4 text-[13px] leading-relaxed text-charcoal/80">
          <p>
            <span className="font-semibold text-charcoal">Right now:</span> {sub.plan.name} · {statusLabel}
            {endText ? ` · ${usable ? "active until" : "ended on"} ${endText}` : ""}
            {sub.plan.free ? " · no expiry" : ""}.
          </p>
          <ul className="mt-2 space-y-1 text-xs text-muted">
            <li>· Renewing the same plan and billing period adds the new period to your current end date.</li>
            <li>· Choosing a different plan or billing cycle starts a fresh period once payment is confirmed. Unused time on your current plan is not carried over — see our{" "}
              <Link href="/policies/refund" className="link-quiet">
                Refund Policy
              </Link>
              .
            </li>
            <li>· Starter is free and takes effect immediately. Enterprise is tailored with our team.</li>
          </ul>
        </div>
      ) : (
        <div className="mb-6 rounded-2xl border border-line bg-ivory/70 px-5 py-4 text-[13px] leading-relaxed text-charcoal/80">
          <p>
            <span className="font-semibold text-charcoal">Let’s find your fit:</span> Starter is free and activates
            immediately; paid plans activate once payment is verified; Enterprise is tailored with our team.
          </p>
        </div>
      )}

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        {resolvedPlans.map((plan) => (
          <PlanColumn
            key={plan.id}
            plan={plan}
            category={category}
            current={sub?.planId === plan.id}
            usable={usable}
            currentCycle={sub?.billingCycle ?? null}
          />
        ))}
      </div>

      <div className="mt-6 flex flex-col gap-2 text-xs leading-relaxed text-muted">
        {tax.configured ? (
          <p>
            Prices exclude {tax.label} ({tax.ratePct}%), which is calculated at checkout.
          </p>
        ) : (
          <p>Prices are shown in USD and no tax is added at checkout in this configuration.</p>
        )}
        <p>
          A subscription gives access to the plan’s tools and allowances — it does not guarantee bookings, enquiries or
          revenue. Full feature comparison is on the{" "}
          <Link href="/pricing#compare" className="link-quiet">
            pricing page
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
