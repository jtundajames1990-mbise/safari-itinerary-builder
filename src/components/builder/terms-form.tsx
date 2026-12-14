"use client";

import { useActionState } from "react";
import { FormMessage } from "@/components/ui";
import { updateTerms } from "@/app/(app)/itineraries/[id]/actions";
import type { ActionState } from "@/app/(app)/itineraries/[id]/actions";

const initial: ActionState = {};

const SECTIONS: { key: string; label: string; hint?: string; rows?: number }[] = [
  { key: "inclusions", label: "What's included", hint: "One per line.", rows: 5 },
  { key: "exclusions", label: "What's excluded", hint: "One per line.", rows: 5 },
  { key: "accommodationSummary", label: "Accommodation & meal plan" },
  { key: "transportSummary", label: "Transport arrangements" },
  { key: "parkFeesNote", label: "Park fees" },
  { key: "bookingConditions", label: "Booking conditions" },
  { key: "paymentSchedule", label: "Payment schedule", hint: "Deposit, due dates and balance terms you define.", rows: 4 },
  {
    key: "cancellationPolicy",
    label: "Cancellation & refund policy",
    hint: "We never invent legal text — write your own policy.",
    rows: 4,
  },
  { key: "childPolicy", label: "Child policy", rows: 3 },
  { key: "luggageGuidance", label: "Luggage guidance", rows: 3 },
  { key: "clothingEquipment", label: "Clothing & equipment", rows: 4 },
  { key: "healthInfo", label: "Health & travel preparation", rows: 4 },
  { key: "importantNotes", label: "Important travel notes", rows: 3 },
  { key: "emergencyContact", label: "Emergency contact", rows: 2 },
];

export function TermsForm({
  itineraryId,
  initialValues,
}: {
  itineraryId: string;
  initialValues: Record<string, string>;
}) {
  const [state, formAction, pending] = useActionState(updateTerms.bind(null, itineraryId), initial);

  return (
    <form action={formAction} className="card p-6">
      <div className="mb-5">
        <h2 className="font-display text-xl text-charcoal">Inclusions, exclusions & policies</h2>
        <p className="mt-1 text-sm text-muted">
          These sections appear on the client proposal and every PDF. Empty sections are simply hidden.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {SECTIONS.map((section) => (
          <div key={section.key} className={section.rows && section.rows > 3 ? "md:col-span-2" : ""}>
            <label className="label" htmlFor={section.key}>
              {section.label}
            </label>
            <textarea
              className="input"
              id={section.key}
              name={section.key}
              rows={section.rows ?? 2}
              defaultValue={initialValues[section.key] ?? ""}
            />
            {section.hint ? <p className="hint">{section.hint}</p> : null}
          </div>
        ))}
      </div>

      <div className="mt-6 flex items-center gap-3">
        <button type="submit" className="btn-primary" disabled={pending}>
          {pending ? "Saving…" : "Save inclusions & policies"}
        </button>
        <FormMessage error={state.error} success={state.success} />
      </div>
    </form>
  );
}
