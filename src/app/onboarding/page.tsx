import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getPlans } from "@/lib/subscription/plans";
import { getPaymentMethods, getTaxConfig } from "@/lib/subscription/config";
import { isBillingCycle, isProviderCategory, ONBOARDING_STEPS } from "@/lib/subscription/catalog";
import { PublicShell } from "@/components/public/public-shell";
import type { UploadValue } from "@/components/partner/dropzone";
import { OnboardingWizard, type OnboardingWizardProps } from "./wizard";

export const metadata: Metadata = {
  title: "Partner onboarding · Things To Do and Safaris",
  description: "Create your professional tourism account, build your public profile and choose a plan.",
};

export const dynamic = "force-dynamic";

function parseLanguages(raw: string | null | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(/[,;]/)
    .map((value) => value.trim())
    .filter(Boolean);
}

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
  const planParam = first(sp.plan)?.trim() || null;
  const categoryParam = first(sp.category)?.trim() || null;
  const billingParam = first(sp.billing)?.trim() || null;

  const session = await getSession();
  const [plans, tax, paymentMethods] = await Promise.all([getPlans(), Promise.resolve(getTaxConfig()), Promise.resolve(getPaymentMethods())]);

  const presetPlan = planParam ? plans.find((p) => p.id === planParam && !p.customPricing) ?? null : null;
  const initialCycle = isBillingCycle(billingParam) ? billingParam : "monthly";
  const initialCategory = isProviderCategory(categoryParam) ? categoryParam : null;

  let signedIn = false;
  let operator: { id: string; name: string; website: string | null } | null = null;
  let user: { name: string; email: string } | null = null;
  let profile: Awaited<ReturnType<typeof loadProfile>> = null;
  let subscription: { planId: string; category: string; billingCycle: string } | null = null;

  if (session) {
    const [op, usr, prof, sub] = await Promise.all([
      db.operator.findUnique({ where: { id: session.operatorId }, select: { id: true, name: true, website: true } }),
      db.user.findUnique({ where: { id: session.id }, select: { name: true, email: true } }),
      loadProfile(session.operatorId),
      db.subscription.findUnique({
        where: { operatorId: session.operatorId },
        select: { planId: true, category: true, billingCycle: true },
      }),
    ]);
    if (op && usr) {
      signedIn = true;
      operator = op;
      user = usr;
      profile = prof;
      subscription = sub;
    }
  }

  const isChangingPlan = Boolean(signedIn && subscription && presetPlan);
  if (signedIn && profile?.onboardingCompletedAt && !planParam) {
    redirect("/subscription");
  }

  let initialStep = 0;
  if (signedIn) {
    if (presetPlan) {
      initialStep = 5;
    } else {
      const serverStep = profile?.onboardingStep ?? 1;
      // Onboarding progress is 1-based and always counts the account step as done for signed-in users.
      initialStep = Math.min(Math.max(serverStep, 2), ONBOARDING_STEPS.length) - 1;
    }
  }

  const docUploads: Record<string, UploadValue> = {};
  if (profile) {
    for (const doc of profile.documents) {
      docUploads[doc.type] = { id: doc.upload.id, fileName: doc.upload.fileName, sizeBytes: doc.upload.sizeBytes };
    }
  }

  const currentPlan = subscription ? plans.find((p) => p.id === subscription.planId) ?? null : null;

  const wizardProps: OnboardingWizardProps = {
    signedIn,
    initialStep,
    account: { name: user?.name ?? "", email: user?.email ?? "" },
    businessName: operator?.name ?? "",
    profile: {
      category: profile?.category ?? null,
      headline: profile?.headline ?? "",
      bio: profile?.bio ?? "",
      city: profile?.city ?? "",
      region: profile?.region ?? "",
      languages: parseLanguages(profile?.languages),
      website: operator?.website ?? "",
      logo: profile?.logo ?? null,
      cover: profile?.cover ?? null,
      verificationStatus: profile?.verificationStatus ?? "NOT_SUBMITTED",
      verificationNote: profile?.verificationNote ?? null,
      documents: docUploads,
    },
    plans,
    initialPlanId: presetPlan?.id ?? null,
    initialCycle,
    initialCategory,
    tax,
    paymentMethods,
    currentSubscription:
      subscription && currentPlan
        ? {
            planId: subscription.planId,
            category: subscription.category,
            billingCycle: subscription.billingCycle,
            planName: currentPlan.name,
          }
        : null,
  };

  return (
    <PublicShell signedIn={signedIn} hideCta>
      <section className="border-b border-line bg-ivory">
        <div className="mx-auto max-w-6xl px-5 pb-9 pt-10 sm:px-8 md:pb-11 md:pt-14">
          <p className="eyebrow-ink">{isChangingPlan ? "Change your plan" : "Partner registration"}</p>
          <h1 className="mt-3 max-w-2xl font-display text-4xl leading-[1.08] text-charcoal md:text-5xl">
            {isChangingPlan ? "Choose a new plan for your business." : "Join as a tourism professional."}
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-charcoal/75">
            {isChangingPlan
              ? "Pick the plan that fits where your business is heading. Your current plan stays active until the new order is confirmed."
              : "Seven short steps: your account, your category, your public profile, verification documents, a preview, your plan and a final review. It takes about ten minutes."}
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8 md:py-10">
        <OnboardingWizard {...wizardProps} />
      </div>
    </PublicShell>
  );
}

async function loadProfile(operatorId: string) {
  const profile = await db.partnerProfile.findUnique({
    where: { operatorId },
    include: {
      documents: {
        include: { upload: { select: { id: true, fileName: true, sizeBytes: true } } },
        orderBy: { createdAt: "asc" },
      },
    },
  });
  if (!profile) return null;

  const uploadIds = [profile.logoUploadId, profile.coverUploadId].filter((id): id is string => Boolean(id));
  const uploads = uploadIds.length
    ? await db.upload.findMany({
        where: { id: { in: uploadIds }, operatorId },
        select: { id: true, fileName: true, sizeBytes: true, kind: true },
      })
    : [];
  const byId = new Map(uploads.map((u) => [u.id, u]));

  const logoRow = profile.logoUploadId ? byId.get(profile.logoUploadId) : undefined;
  const coverRow = profile.coverUploadId ? byId.get(profile.coverUploadId) : undefined;

  return {
    category: profile.category,
    headline: profile.headline,
    bio: profile.bio,
    city: profile.city,
    region: profile.region,
    languages: profile.languages,
    verificationStatus: profile.verificationStatus,
    verificationNote: profile.verificationNote,
    onboardingStep: profile.onboardingStep,
    onboardingCompletedAt: profile.onboardingCompletedAt,
    documents: profile.documents,
    logo: logoRow ? { id: logoRow.id, fileName: logoRow.fileName, sizeBytes: logoRow.sizeBytes } : null,
    cover: coverRow ? { id: coverRow.id, fileName: coverRow.fileName, sizeBytes: coverRow.sizeBytes } : null,
  };
}
