import Link from "next/link";
import type { Prisma } from "@prisma/client";
import Image from "next/image";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { EmptyState, PageHeader } from "@/components/ui";
import { CATEGORY_LABELS, LIBRARY_CATEGORIES } from "@/lib/constants";
import { formatMoney } from "@/lib/format";
import { toggleLibraryItem } from "./actions";
import { CreateLibraryItemForm, LibraryItemEditor } from "./library-forms";

export const dynamic = "force-dynamic";

export default async function LibraryPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const category = LIBRARY_CATEGORIES.includes((params.category ?? "") as (typeof LIBRARY_CATEGORIES)[number])
    ? params.category!
    : "";
  const q = (params.q ?? "").trim();

  const operator = await db.operator.findUniqueOrThrow({ where: { id: user.operatorId } });

  const where: Prisma.LibraryItemWhereInput = {
    OR: [{ operatorId: user.operatorId }, { isPublic: true }],
    active: true,
  };
  if (category) where.category = category;
  if (q) where.name = { contains: q };

  const items = await db.libraryItem.findMany({
    where,
    orderBy: [{ isPublic: "asc" }, { name: "asc" }],
  });

  const baseHref = (nextCategory: string) => {
    const search = new URLSearchParams();
    if (nextCategory) search.set("category", nextCategory);
    if (q) search.set("q", q);
    return `/library${search.toString() ? `?${search}` : ""}`;
  };

  return (
    <div>
      <PageHeader
        eyebrow="Reusable inventory"
        title="Destination & activity library"
        description="Keep the destinations, activities, stays and transport you sell again and again. Pull any item into a day while building an itinerary."
      />

      <div className="mb-6">
        <CreateLibraryItemForm defaultCurrency={operator.currency} />
      </div>

      <div className="mb-5 flex flex-wrap items-center gap-2">
        <Link href={baseHref("")} className={!category ? "chip bg-forest text-ivory" : "chip border-line bg-white text-muted"}>
          All
        </Link>
        {LIBRARY_CATEGORIES.map((value) => (
          <Link
            key={value}
            href={baseHref(value)}
            className={category === value ? "chip bg-forest text-ivory" : "chip border-line bg-white text-muted"}
          >
            {CATEGORY_LABELS[value]}
          </Link>
        ))}
        <form method="get" className="ml-auto flex gap-2">
          {category ? <input type="hidden" name="category" value={category} /> : null}
          <input className="input max-w-xs" name="q" defaultValue={q} placeholder="Search library" />
          <button type="submit" className="btn-outline btn-sm">
            Search
          </button>
        </form>
      </div>

      {items.length === 0 ? (
        <EmptyState
          title="Nothing in this category yet"
          description="Add your first reusable item above. Public marketplace items will also appear here."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => {
            const owned = item.operatorId === user.operatorId;
            return (
              <div key={item.id} className="card overflow-hidden p-0">
                {item.imageUrl ? (
                  <div className="relative h-32 w-full bg-sand">
                    <Image src={item.imageUrl} alt="" fill className="object-cover" sizes="(min-width: 1280px) 33vw, 50vw" />
                  </div>
                ) : null}
                <div className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-display text-lg text-charcoal">{item.name}</p>
                      <p className="mt-0.5 text-xs text-muted">
                        {CATEGORY_LABELS[item.category as keyof typeof CATEGORY_LABELS] ?? item.category}
                        {item.location ? ` · ${item.location}` : ""}
                      </p>
                    </div>
                    <span className={owned ? "chip border-forest/20 bg-forest/5 text-forest" : "chip border-gold/30 bg-gold-pale/40 text-gold"}>
                      {owned ? (item.active ? "Active" : "Hidden") : "Marketplace"}
                    </span>
                  </div>
                  {item.description ? <p className="mt-2 line-clamp-2 text-sm text-muted">{item.description}</p> : null}
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted">
                    {item.price != null ? (
                      <span className="font-medium text-charcoal">
                        {formatMoney(item.price, item.currency ?? operator.currency)}
                      </span>
                    ) : null}
                    {item.durationMinutes ? <span>· {Math.round(item.durationMinutes / 60 * 10) / 10} hr</span> : null}
                    {item.supplierName ? <span>· {item.supplierName}</span> : null}
                  </div>
                  {owned ? (
                    <>
                      <div className="mt-3 flex items-center gap-2">
                        <form action={toggleLibraryItem.bind(null, item.id)}>
                          <button type="submit" className="btn-ghost btn-sm">
                            {item.active ? "Hide" : "Show"}
                          </button>
                        </form>
                        <details className="flex-1">
                          <summary className="btn-outline btn-sm cursor-pointer list-none">Edit</summary>
                          <LibraryItemEditor
                            item={{
                              id: item.id,
                              name: item.name,
                              category: item.category,
                              description: item.description,
                              location: item.location,
                              imageUrl: item.imageUrl,
                              durationMinutes: item.durationMinutes,
                              price: item.price,
                              currency: item.currency,
                              supplierName: item.supplierName,
                              supplierContact: item.supplierContact,
                              inclusions: item.inclusions,
                              notes: item.notes,
                              active: item.active,
                            }}
                            defaultCurrency={operator.currency}
                          />
                        </details>
                      </div>
                    </>
                  ) : (
                    <p className="mt-3 rounded-lg bg-ivory px-3 py-2 text-xs text-muted">
                      Public marketplace item. Add it to a day and it becomes part of your itinerary.
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
