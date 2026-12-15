import type { Metadata } from "next";
import clsx from "clsx";
import { PageHeader } from "@/components/ui";
import { db } from "@/lib/db";
import { categoryLabel } from "@/lib/subscription/catalog";
import { formatDayTime } from "@/lib/subscription/dates";
import { EnquiryToggleButton } from "../client";

export const metadata: Metadata = {
  title: "Enquiries · Admin · Things To Do and Safaris",
};

export const dynamic = "force-dynamic";

export default async function AdminEnquiriesPage() {
  const enquiries = await db.platformEnquiry.findMany({
    orderBy: [{ handledAt: "asc" }, { createdAt: "desc" }],
    take: 150,
  });
  const open = enquiries.filter((enquiry) => !enquiry.handledAt);

  return (
    <div>
      <PageHeader
        eyebrow="Platform admin"
        title="Partner enquiries"
        description="Messages sent from the contact page — Enterprise plan interest, partnerships and support requests. Mark an enquiry as handled once someone has replied."
      />

      <div className="mb-6 flex flex-wrap gap-2 text-xs text-muted">
        <span className="chip border-[#C79A45]/45 bg-gold-pale text-[#5E4722]">{open.length} open</span>
        <span className="chip border-line bg-white text-muted">{enquiries.length - open.length} handled</span>
      </div>

      {enquiries.length === 0 ? (
        <div className="card p-8 text-center text-sm text-muted">No enquiries have been sent yet.</div>
      ) : (
        <div className="space-y-3">
          {enquiries.map((enquiry) => {
            const handled = Boolean(enquiry.handledAt);
            return (
              <article key={enquiry.id} className={clsx("card p-5", handled && "opacity-75")}>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-lg text-charcoal">{enquiry.name}</h2>
                      <span
                        className={clsx(
                          "chip text-[10px]",
                          handled
                            ? "border-line bg-ivory text-muted"
                            : "border-[#C79A45]/45 bg-gold-pale text-[#5E4722]",
                        )}
                      >
                        {handled ? "Handled" : "Open"}
                      </span>
                      {enquiry.planInterest ? (
                        <span className="chip border-forest/20 bg-forest-mist text-[10px] text-forest-deep">
                          {enquiry.planInterest}
                        </span>
                      ) : null}
                      {enquiry.category ? (
                        <span className="chip border-line bg-white text-[10px] text-muted">{categoryLabel(enquiry.category)}</span>
                      ) : null}
                    </div>
                    <p className="mt-1 text-xs text-muted">
                      <a href={`mailto:${enquiry.email}`} className="link-quiet">
                        {enquiry.email}
                      </a>
                      {enquiry.company ? ` · ${enquiry.company}` : ""} · sent {formatDayTime(enquiry.createdAt)}
                      {enquiry.handledAt ? ` · handled ${formatDayTime(enquiry.handledAt)}` : ""}
                    </p>
                    <p className="mt-3 whitespace-pre-wrap rounded-xl bg-ivory/60 px-4 py-3 text-sm leading-relaxed text-charcoal/85">
                      {enquiry.message}
                    </p>
                  </div>
                  <EnquiryToggleButton enquiryId={enquiry.id} handled={handled} />
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
