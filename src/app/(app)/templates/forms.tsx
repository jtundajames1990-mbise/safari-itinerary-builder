"use client";

import { useActionState } from "react";
import { FormMessage } from "@/components/ui";
import { createFromTemplate, deleteTemplate, saveAsTemplate } from "@/app/(app)/templates/actions";
import type { TemplateState } from "@/app/(app)/templates/actions";

const initial: TemplateState = {};

export function SaveTemplateForm({
  itineraries,
}: {
  itineraries: { id: string; title: string; reference: string }[];
}) {
  const [state, formAction, pending] = useActionState(saveAsTemplate, initial);
  return (
    <form action={formAction} className="card p-5">
      <h2 className="font-display text-xl text-charcoal">Save an itinerary as a template</h2>
      <p className="mt-1 text-xs text-muted">
        Templates copy days, activities, costs, pricing rules and policies. Dates are dropped — travellers choose new dates
        when you start from the template.
      </p>
      <div className="mt-4 grid gap-3 md:grid-cols-5">
        <div className="md:col-span-2">
          <label className="label">Itinerary</label>
          <select className="input" name="itineraryId" required defaultValue="">
            <option value="" disabled>
              Select an itinerary
            </option>
            {itineraries.map((itinerary) => (
              <option key={itinerary.id} value={itinerary.id}>
                {itinerary.title} · {itinerary.reference}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-2">
          <label className="label">Template name</label>
          <input className="input" name="name" placeholder="e.g. 7-day Northern Circuit — classic" />
        </div>
        <div className="flex items-end">
          <button type="submit" className="btn-primary w-full" disabled={pending}>
            {pending ? "Saving…" : "Save template"}
          </button>
        </div>
        <div className="md:col-span-5">
          <label className="label">Description (optional)</label>
          <input className="input" name="description" placeholder="Who is this package for?" />
        </div>
        <div className="md:col-span-5">
          <FormMessage error={state.error} success={state.success} />
        </div>
      </div>
    </form>
  );
}

export function StartFromTemplate({
  template,
}: {
  template: { id: string; name: string; durationDays: number | null };
}) {
  const [state, formAction, pending] = useActionState(createFromTemplate.bind(null, template.id), initial);
  return (
    <details className="mt-3">
      <summary className="btn-outline btn-sm cursor-pointer list-none">Start an itinerary</summary>
      <form action={formAction} className="mt-3 grid gap-3 rounded-xl border border-line bg-ivory/60 p-4">
        <div>
          <label className="label">Trip title</label>
          <input className="input" name="title" placeholder={template.name} />
        </div>
        <div>
          <label className="label">Start date *</label>
          <input className="input" name="startDate" type="date" required />
          {template.durationDays ? (
            <p className="mt-1 text-[11px] text-muted">The template spans {template.durationDays} days.</p>
          ) : null}
        </div>
        <button type="submit" className="btn-primary btn-sm" disabled={pending}>
          {pending ? "Creating…" : "Create itinerary"}
        </button>
        <FormMessage error={state.error} success={state.success} />
      </form>
    </details>
  );
}

export function DeleteTemplateButton({ id }: { id: string }) {
  return (
    <form action={deleteTemplate.bind(null, id)}>
      <button type="submit" className="btn-ghost btn-sm text-xs text-muted hover:text-red-700">
        Delete
      </button>
    </form>
  );
}
