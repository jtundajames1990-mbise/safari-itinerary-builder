import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { EmptyState, PageHeader, Pagination } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { CreateClientForm, ClientEditor } from "./client-forms";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 12;

export default async function ClientsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const q = (params.q ?? "").trim();
  const page = Math.max(Number(params.page ?? "1") || 1, 1);

  const where: Prisma.ClientWhereInput = { operatorId: user.operatorId };
  if (q) where.OR = [{ name: { contains: q } }, { email: { contains: q } }, { phone: { contains: q } }];

  const [clients, total] = await Promise.all([
    db.client.findMany({
      where,
      orderBy: { name: "asc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { _count: { select: { itineraries: true } } },
    }),
    db.client.count({ where }),
  ]);
  const totalPages = Math.max(Math.ceil(total / PAGE_SIZE), 1);

  return (
    <div>
      <PageHeader
        eyebrow="Client book"
        title="Clients"
        description="Contacts that belong to your company only. Attach a client when creating an itinerary."
      />

      <div className="mb-6">
        <CreateClientForm />
      </div>

      <form method="get" className="mb-5 flex gap-2">
        <input className="input max-w-sm" name="q" defaultValue={q} placeholder="Search name, email or phone" />
        <button type="submit" className="btn-outline">
          Search
        </button>
        {q ? (
          <Link href="/clients" className="btn-ghost">
            Reset
          </Link>
        ) : null}
      </form>

      {total === 0 ? (
        <EmptyState
          title={q ? "No clients match that search" : "No clients yet"}
          description={
            q
              ? "Try a different name or email."
              : "Add your first client above, or create an itinerary and enter a new client there."
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {clients.map((client) => (
            <div key={client.id} className="card p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-display text-lg text-charcoal">{client.name}</p>
                  <p className="mt-0.5 text-xs text-muted">
                    {client.email ?? "No email"}
                    {client.phone ? ` · ${client.phone}` : ""}
                    {client.country ? ` · ${client.country}` : ""}
                  </p>
                </div>
                <span className="chip border-line bg-ivory text-muted">
                  {client._count.itineraries} itinerar{client._count.itineraries === 1 ? "y" : "ies"}
                </span>
              </div>
              <p className="mt-2 text-xs text-muted">Client since {formatDate(client.createdAt)}</p>
              {client.notes ? <p className="mt-2 rounded-lg bg-ivory px-3 py-2 text-xs text-muted">{client.notes}</p> : null}
              <details className="mt-3">
                <summary className="btn-outline btn-sm cursor-pointer list-none">Edit details</summary>
                <ClientEditor
                  client={{
                    id: client.id,
                    name: client.name,
                    email: client.email,
                    phone: client.phone,
                    country: client.country,
                    notes: client.notes,
                  }}
                />
              </details>
            </div>
          ))}
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} baseHref={`/clients${q ? `?q=${encodeURIComponent(q)}` : ""}`} />
    </div>
  );
}
