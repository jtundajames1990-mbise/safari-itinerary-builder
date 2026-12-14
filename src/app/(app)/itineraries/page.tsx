import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { EmptyState, PageHeader, Pagination, StatusBadge } from "@/components/ui";
import { ITINERARY_STATUSES, STATUS_LABELS } from "@/lib/constants";
import { formatDate, formatMoney } from "@/lib/format";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 10;

interface SearchParams {
  q?: string;
  status?: string;
  sort?: string;
  page?: string;
}

export default async function ItinerariesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const q = (params.q ?? "").trim();
  const status = ITINERARY_STATUSES.includes((params.status ?? "") as (typeof ITINERARY_STATUSES)[number])
    ? (params.status as string)
    : "";
  const sort = params.sort === "travel" ? "travel" : params.sort === "value" ? "value" : "recent";
  const page = Math.max(Number(params.page ?? "1") || 1, 1);

  const where: Prisma.ItineraryWhereInput = { operatorId: user.operatorId };
  if (status) where.status = status;
  if (q) {
    where.OR = [
      { title: { contains: q } },
      { reference: { contains: q } },
      { regions: { contains: q } },
      { country: { contains: q } },
      { client: { is: { name: { contains: q } } } },
    ];
  }

  const include = {
    client: true,
    proposals: { orderBy: { version: "desc" as const }, take: 1, select: { totalSelling: true, currency: true } },
    _count: { select: { days: true } },
  };

  const orderBy: Prisma.ItineraryOrderByWithRelationInput =
    sort === "travel" ? { startDate: "asc" } : { updatedAt: "desc" };

  type Row = Prisma.ItineraryGetPayload<{ include: typeof include }>;
  let rows: Row[] = [];
  let total = 0;
  let totalPages = 1;

  if (sort === "value") {
    const all = await db.itinerary.findMany({ where, include, orderBy: { updatedAt: "desc" }, take: 500 });
    all.sort((a, b) => (b.proposals[0]?.totalSelling ?? -1) - (a.proposals[0]?.totalSelling ?? -1));
    total = all.length;
    totalPages = Math.max(Math.ceil(total / PAGE_SIZE), 1);
    rows = all.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  } else {
    [rows, total] = await Promise.all([
      db.itinerary.findMany({
        where,
        include,
        orderBy,
        skip: (page - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
      }),
      db.itinerary.count({ where }),
    ]);
    totalPages = Math.max(Math.ceil(total / PAGE_SIZE), 1);
  }

  const baseParams = new URLSearchParams();
  if (q) baseParams.set("q", q);
  if (status) baseParams.set("status", status);
  if (sort !== "recent") baseParams.set("sort", sort);
  const baseHref = `/itineraries${baseParams.size > 0 ? `?${baseParams.toString()}` : ""}`;
  const hasFilters = Boolean(q || status);

  return (
    <div>
      <PageHeader
        eyebrow="Itinerary register"
        title="Itineraries"
        description="Every package your operation is building, quoting or delivering — searchable and scoped to your company."
        actions={
          <Link href="/itineraries/new" className="btn-primary">
            Create itinerary
          </Link>
        }
      />

      <form className="card mb-6 flex flex-col gap-3 p-4 md:flex-row md:items-end" method="get">
        <div className="flex-1">
          <label className="label" htmlFor="q">
            Search
          </label>
          <input
            className="input"
            id="q"
            name="q"
            defaultValue={q}
            placeholder="Title, reference, destination or client"
          />
        </div>
        <div className="md:w-48">
          <label className="label" htmlFor="status">
            Status
          </label>
          <select className="input" id="status" name="status" defaultValue={status}>
            <option value="">All statuses</option>
            {ITINERARY_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </div>
        <div className="md:w-48">
          <label className="label" htmlFor="sort">
            Sort
          </label>
          <select className="input" id="sort" name="sort" defaultValue={sort}>
            <option value="recent">Recently edited</option>
            <option value="travel">Travel date</option>
            <option value="value">Quotation value</option>
          </select>
        </div>
        <div className="flex gap-2">
          <button type="submit" className="btn-primary">
            Apply
          </button>
          {hasFilters || sort !== "recent" ? (
            <Link href="/itineraries" className="btn-ghost">
              Reset
            </Link>
          ) : null}
        </div>
      </form>

      {total === 0 ? (
        hasFilters ? (
          <EmptyState
            title="No itineraries match those filters"
            description="Try a different search term, status or sort order."
            action={
              <Link href="/itineraries" className="btn-outline">
                Clear filters
              </Link>
            }
          />
        ) : (
          <EmptyState
            title="No itineraries yet"
            description="Start with a trip brief, then build days, pricing and a client proposal."
            action={
              <Link href="/itineraries/new" className="btn-gold">
                Create your first itinerary
              </Link>
            }
          />
        )
      ) : (
        <div className="card overflow-x-auto">
          <table className="table-base min-w-[760px]">
            <thead>
              <tr>
                <th>Itinerary</th>
                <th>Client</th>
                <th>Trip</th>
                <th>Status</th>
                <th className="text-right">Latest quote</th>
                <th className="text-right">Updated</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((itinerary) => (
                <tr key={itinerary.id} className="hover:bg-ivory/60">
                  <td>
                    <Link href={`/itineraries/${itinerary.id}`} className="font-medium text-charcoal hover:text-forest">
                      {itinerary.title}
                    </Link>
                    <p className="mt-0.5 text-xs text-muted">
                      {itinerary.reference} · {itinerary._count.days} days · {itinerary.country}
                    </p>
                  </td>
                  <td className="text-sm text-charcoal">{itinerary.client?.name ?? "—"}</td>
                  <td className="text-xs text-muted">
                    {formatDate(itinerary.startDate)} — {formatDate(itinerary.endDate)}
                    <p className="mt-0.5">
                      {itinerary.adults} adults
                      {itinerary.children > 0 ? ` · ${itinerary.children} children` : ""}
                    </p>
                  </td>
                  <td>
                    <StatusBadge status={itinerary.status} />
                  </td>
                  <td className="text-right text-sm font-medium text-charcoal">
                    {itinerary.proposals[0]
                      ? formatMoney(itinerary.proposals[0].totalSelling, itinerary.proposals[0].currency)
                      : "—"}
                  </td>
                  <td className="text-right text-xs text-muted">{formatDate(itinerary.updatedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} baseHref={baseHref} />
    </div>
  );
}
