import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { TUTORIAL_DEFAULT_LANGUAGE } from "@/lib/tutorial/catalog";
import { maxTutorialSequence } from "@/lib/tutorial/service";
import { getPlans } from "@/lib/subscription/plans";
import { TutorialEditor, type TutorialDraftValues } from "../tutorial-admin-client";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "New lesson · Tutorials · Admin · Things To Do and Safaris",
};

export default async function AdminTutorialNewPage() {
  const [plans, topSequence] = await Promise.all([getPlans(), maxTutorialSequence()]);
  const initial: TutorialDraftValues = {
    title: "",
    slug: "",
    category: "getting-started",
    level: "BEGINNER",
    summary: "",
    language: TUTORIAL_DEFAULT_LANGUAGE,
    durationMinutes: "8",
    youtubeUrl: "",
    comingSoon: true,
    access: "FREE",
    planIds: [],
    featured: false,
    sequence: String(topSequence + 10),
    objectivesText: "",
    stepsText: "",
    checklistText: "",
    tipsText: "",
    mistakesText: "",
    appPath: "",
    appLabel: "",
    relatedSlugsText: "",
  };

  return (
    <div>
      <p className="mb-3">
        <Link href="/admin/tutorials" className="text-xs font-medium text-muted transition-colors hover:text-forest">
          ← Tutorial management
        </Link>
      </p>
      <PageHeader
        eyebrow="Platform admin"
        title="Add a video lesson"
        description="Draft the lesson first: it stays hidden from partners until you publish it. A lesson can be published with a written guide alone and is then labelled video coming soon."
        actions={
          <Link href="/admin/tutorials" className="btn-outline btn-sm">
            Lesson list
          </Link>
        }
      />
      <TutorialEditor initial={initial} plans={plans.map((plan) => ({ id: plan.id, name: plan.name }))} />
    </div>
  );
}
