import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { EmptyState, PageHeader } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { parseTemplateSnapshot } from "@/lib/templates";
import { DeleteTemplateButton, SaveTemplateForm, StartFromTemplate } from "./forms";

export const dynamic = "force-dynamic";

export default async function TemplatesPage() {
  const user = await requireUser();

  const [templates, itineraries] = await Promise.all([
    db.template.findMany({ where: { operatorId: user.operatorId }, orderBy: { updatedAt: "desc" } }),
    db.itinerary.findMany({
      where: { operatorId: user.operatorId },
      orderBy: { updatedAt: "desc" },
      take: 50,
      select: { id: true, title: true, reference: true },
    }),
  ]);

  return (
    <div>
      <PageHeader
        eyebrow="Reusable packages"
        title="Templates"
        description="Turn a proven itinerary into a starting point. New trips inherit days, activities, costs, pricing rules and policies — then diverge for each client."
      />

      <div className="mb-6">
        {itineraries.length > 0 ? (
          <SaveTemplateForm itineraries={itineraries} />
        ) : (
          <div className="card p-5 text-sm text-muted">
            Create and build an itinerary first — then you can save it here as a template.
          </div>
        )}
      </div>

      {templates.length === 0 ? (
        <EmptyState
          title="No templates yet"
          description="Save a signature itinerary above to reuse it for future travellers."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {templates.map((template) => {
            const snapshot = parseTemplateSnapshot(template.snapshotJson);
            const destinations = snapshot
              ? Array.from(
                  new Set(
                    snapshot.days
                      .map((day) => day.destination)
                      .filter((value): value is string => Boolean(value)),
                  ),
                )
              : [];
            return (
              <div key={template.id} className="card flex flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-display text-lg text-charcoal">{template.name}</p>
                    <p className="mt-0.5 text-xs text-muted">
                      {template.durationDays ?? snapshot?.days.length ?? "—"} days
                      {destinations.length > 0 ? ` · ${destinations.slice(0, 3).join(", ")}` : ""}
                    </p>
                  </div>
                  <span className="chip border-gold/30 bg-gold-pale/40 text-gold">Template</span>
                </div>
                {template.description ? <p className="mt-2 text-sm text-muted">{template.description}</p> : null}
                {snapshot ? (
                  <ul className="mt-3 space-y-1 text-xs text-muted">
                    {snapshot.days.slice(0, 3).map((day, index) => (
                      <li key={index} className="flex gap-2">
                        <span className="text-gold">Day {index + 1}</span>
                        <span className="truncate">{day.title || day.destination || "Open day"}</span>
                      </li>
                    ))}
                    {snapshot.days.length > 3 ? <li className="text-muted/70">+ {snapshot.days.length - 3} more days</li> : null}
                  </ul>
                ) : (
                  <p className="mt-3 text-xs text-red-700">Template data could not be read.</p>
                )}
                <p className="mt-3 text-[11px] text-muted">Saved {formatDate(template.createdAt)}</p>
                <div className="mt-auto pt-3">
                  <StartFromTemplate template={{ id: template.id, name: template.name, durationDays: template.durationDays }} />
                  <div className="mt-2 flex justify-end">
                    <DeleteTemplateButton id={template.id} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
