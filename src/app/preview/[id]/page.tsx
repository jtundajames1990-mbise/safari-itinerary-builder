import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { buildProposalSnapshot } from "@/lib/proposal";
import { ProposalView } from "@/components/proposal-view";

export const dynamic = "force-dynamic";

export default async function PreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;

  const itinerary = await db.itinerary.findFirst({
    where: { id, operatorId: user.operatorId },
    include: {
      operator: true,
      client: true,
      days: { include: { activities: { orderBy: { sortOrder: "asc" } } }, orderBy: { dayNumber: "asc" } },
      costItems: true,
      proposals: { orderBy: { version: "desc" }, take: 1 },
    },
  });
  if (!itinerary) notFound();

  const version = itinerary.proposals[0]?.version ?? 1;
  const { snapshot } = buildProposalSnapshot(
    {
      itinerary,
      days: itinerary.days,
      costItems: itinerary.costItems,
      client: itinerary.client,
      operator: itinerary.operator,
    },
    version,
  );

  return (
    <div>
      <div className="no-print sticky top-0 z-30 border-b border-line bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-8">
          <div className="flex items-center gap-3 text-sm">
            <Link href={`/itineraries/${itinerary.id}`} className="text-muted hover:text-forest">
              ← Back to builder
            </Link>
            <span className="text-xs text-muted">Live preview · {itinerary.reference}</span>
          </div>
          <div className="flex gap-2">
            <a href={`/api/pdf/quotation/${itinerary.id}`} target="_blank" className="btn-outline btn-sm">
              Quotation PDF
            </a>
            <a href={`/api/pdf/itinerary/${itinerary.id}`} target="_blank" className="btn-outline btn-sm">
              Itinerary PDF
            </a>
            <a href={`/api/pdf/summary/${itinerary.id}`} target="_blank" className="btn-outline btn-sm">
              Summary PDF
            </a>
          </div>
        </div>
      </div>
      <ProposalView snapshot={snapshot} preview />
    </div>
  );
}
