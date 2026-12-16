import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { HELP_ACCESS_LABELS, HELP_STATUS_LABELS, helpCategoryLabel } from "@/lib/help/catalog";
import { getHelpCenterSettings } from "@/lib/help/service";
import { getPlans } from "@/lib/subscription/plans";
import { HelpSettingsForm } from "./help-admin-client";

export const metadata: Metadata = {
  title: "Help & Training Center · Admin · Things To Do and Safaris",
};

export const dynamic = "force-dynamic";

const STATUS_TONES: Record<string, string> = {
  PUBLISHED: "border-forest/20 bg-forest-mist text-forest",
  DRAFT: "border-amber-200 bg-amber-50 text-amber-900",
  ARCHIVED: "border-line bg-ivory text-muted",
};

export default async function AdminHelpPage() {
  const [guides, plans, settings] = await Promise.all([
    db.helpGuide.findMany({
      include: { plans: { select: { planId: true } } },
      orderBy: [{ sortOrder: "asc" }, { updatedAt: "desc" }],
    }),
    getPlans(),
    getHelpCenterSettings(),
  ]);
  const planNames = new Map(plans.map((plan) => [plan.id, plan.name]));
  const published = guides.filter((guide) => guide.status === "PUBLISHED").length;
  const drafts = guides.filter((guide) => guide.status === "DRAFT").length;
  const archived = guides.filter((guide) => guide.status === "ARCHIVED").length;
  const totalViews = guides.reduce((sum, guide) => sum + guide.views, 0);
  const totalDownloads = guides.reduce((sum, guide) => sum + guide.downloads, 0);

  return (
    <div>
      <PageHeader
        eyebrow="Platform admin"
        title="Help & Training Center"
        description="Create and publish partner guides, attach approved PDF manuals and thumbnails, map guides to subscription plans, and configure the help center contact details. Only platform admins can manage this content."
        actions={
          <>
            <Link href="/admin/help/new" className="btn-primary btn-sm">
              New guide
            </Link>
            <Link href="/help" className="btn-outline btn-sm">
              Open help center
            </Link>
          </>
        }
      />

      <div className="mb-6 flex flex-wrap gap-2 text-xs text-muted">
        <span className="chip border-forest/20 bg-forest-mist text-forest">{published} published</span>
        <span className="chip border-amber-200 bg-amber-50 text-amber-900">{drafts} drafts</span>
        <span className="chip border-line bg-white text-muted">{archived} archived</span>
        <span className="chip border-gold/30 bg-gold-pale/60 text-[#7A5E33]">{totalViews} views</span>
        <span className="chip border-gold/30 bg-gold-pale/60 text-[#7A5E33]">{totalDownloads} PDF downloads</span>
      </div>

      {guides.length === 0 ? (
        <div className="card p-8 text-center">
          <p className="font-display text-xl text-charcoal">No guides yet</p>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
            Create your first guide, or run <code className="rounded bg-ivory px-1.5 py-0.5 text-xs">npm run db:seed</code>{" "}
            to load the starter library that ships with the platform.
          </p>
          <Link href="/admin/help/new" className="btn-primary btn-sm mt-4">
            Create a guide
          </Link>
        </div>
      ) : (
        <div className="card divide-y divide-line/70">
          {guides.map((guide) => {
            const planList = guide.plans
              .map((plan) => planNames.get(plan.planId) ?? plan.planId)
              .sort();
            return (
              <article key={guide.id} className="flex flex-col gap-3 px-4 py-4 md:flex-row md:items-center md:justify-between md:px-5">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={`chip text-[10px] ${STATUS_TONES[guide.status] ?? "border-line bg-white text-muted"}`}>
                      {HELP_STATUS_LABELS[guide.status] ?? guide.status}
                    </span>
                    <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7A5E33]">
                      {helpCategoryLabel(guide.category)}
                    </span>
                    {guide.featured ? (
                      <span className="chip border-gold/30 bg-gold-pale/60 text-[10px] text-[#7A5E33]">Featured</span>
                    ) : null}
                    {guide.videoUrl ? (
                      <span className="chip border-line bg-white text-[10px] text-muted">Video</span>
                    ) : null}
                  </div>
                  <h2 className="mt-1.5 font-display text-lg leading-snug text-charcoal">
                    <Link href={`/admin/help/${guide.id}`} className="transition-colors hover:text-forest">
                      {guide.title}
                    </Link>
                  </h2>
                  <p className="mt-0.5 text-[11px] text-muted">
                    <span className="font-mono">/help/{guide.slug}</span> ·{" "}
                    {guide.access === "PLANS"
                      ? `${HELP_ACCESS_LABELS.PLANS}${planList.length ? `: ${planList.join(", ")}` : " — no plans assigned"}`
                      : HELP_ACCESS_LABELS.FREE}{" "}
                    · {guide.pdfMode === "UPLOADED" ? "Uploaded PDF" : "Generated PDF"}
                    {guide.pdfMode === "UPLOADED" && !guide.pdfAssetId ? " (asset missing)" : ""}
                  </p>
                </div>
                <div className="flex flex-col gap-2 md:items-end">
                  <p className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted">
                    <span>v{guide.version}</span>
                    <span>{guide.views} views</span>
                    <span>{guide.downloads} downloads</span>
                    <span>Updated {formatDate(guide.updatedAt)}</span>
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/admin/help/${guide.id}`} className="btn-outline btn-sm">
                      Edit
                    </Link>
                    <a href={`/help/${guide.slug}`} target="_blank" rel="noreferrer" className="btn-outline btn-sm">
                      Preview ↗
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <div className="mt-10">
        <HelpSettingsForm
          initial={{
            contactEmail: settings.stored.contactEmail ?? "",
            contactPhone: settings.stored.contactPhone ?? "",
            contactHours: settings.stored.contactHours ?? "",
            publicFreeGuides: settings.publicFreeGuides,
          }}
          envContact={settings.envContact}
        />
      </div>
    </div>
  );
}
