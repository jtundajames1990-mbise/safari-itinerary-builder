import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { getPlans } from "@/lib/subscription/plans";
import { GuideEditor } from "../help-admin-client";

export const metadata: Metadata = {
  title: "New help guide · Admin · Things To Do and Safaris",
};

export const dynamic = "force-dynamic";

export default async function AdminHelpNewPage() {
  const plans = await getPlans();

  return (
    <div>
      <p className="mb-3">
        <Link href="/admin/help" className="text-xs font-medium text-muted transition-colors hover:text-forest">
          ← Help &amp; Training Center admin
        </Link>
      </p>
      <PageHeader
        eyebrow="Platform admin"
        title="New help guide"
        description="New guides start as drafts and are hidden from partners until you publish them. Only verified platform admins can create or publish guides."
      />
      <GuideEditor mode="new" plans={plans.map((plan) => ({ id: plan.id, name: plan.name }))} />
    </div>
  );
}
