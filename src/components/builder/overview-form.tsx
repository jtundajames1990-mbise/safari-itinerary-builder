"use client";

import { useActionState } from "react";
import { FormMessage } from "@/components/ui";
import { CURRENCIES, TRAVEL_STYLES } from "@/lib/constants";
import { updateOverview } from "@/app/(app)/itineraries/[id]/actions";
import type { ActionState } from "@/app/(app)/itineraries/[id]/actions";
import type { ClientOptionDTO } from "./types";

const initial: ActionState = {};

export function OverviewForm({
  itineraryId,
  initialValues,
  clients,
}: {
  itineraryId: string;
  initialValues: {
    title: string;
    clientId: string;
    adults: number;
    children: number;
    childrenAges: string;
    startDate: string;
    endDate: string;
    country: string;
    regions: string;
    travelStyle: string;
    language: string;
    currency: string;
    introduction: string;
    internalNotes: string;
    heroImageUrl: string;
  };
  clients: ClientOptionDTO[];
}) {
  const [state, formAction, pending] = useActionState(updateOverview.bind(null, itineraryId), initial);

  return (
    <form action={formAction} className="card p-6">
      <div className="mb-5">
        <h2 className="font-display text-xl text-charcoal">Trip information</h2>
        <p className="mt-1 text-sm text-muted">
          Changing the arrival date shifts every day card by the same offset and extends the trip.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="md:col-span-2">
          <label className="label" htmlFor="title">
            Itinerary title *
          </label>
          <input className="input" id="title" name="title" defaultValue={initialValues.title} required minLength={2} />
        </div>

        <div>
          <label className="label" htmlFor="clientId">
            Client
          </label>
          <select className="input" id="clientId" name="clientId" defaultValue={initialValues.clientId}>
            <option value="">— No client / add new below —</option>
            {clients.map((client) => (
              <option key={client.id} value={client.id}>
                {client.name}
              </option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="clientName">
              New client
            </label>
            <input className="input" id="clientName" name="clientName" placeholder="Only when none selected" />
          </div>
          <div>
            <label className="label" htmlFor="clientEmail">
              Email
            </label>
            <input className="input" id="clientEmail" name="clientEmail" type="email" placeholder="client@email.com" />
          </div>
        </div>

        <div>
          <label className="label" htmlFor="adults">
            Adults *
          </label>
          <input className="input" id="adults" name="adults" type="number" min={1} max={60} defaultValue={initialValues.adults} required />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="label" htmlFor="children">
              Children
            </label>
            <input className="input" id="children" name="children" type="number" min={0} max={40} defaultValue={initialValues.children} />
          </div>
          <div>
            <label className="label" htmlFor="childrenAges">
              Ages
            </label>
            <input className="input" id="childrenAges" name="childrenAges" defaultValue={initialValues.childrenAges} placeholder="6, 9" />
          </div>
        </div>

        <div>
          <label className="label" htmlFor="startDate">
            Arrival *
          </label>
          <input className="input" id="startDate" name="startDate" type="date" defaultValue={initialValues.startDate} required />
        </div>
        <div>
          <label className="label" htmlFor="endDate">
            Departure *
          </label>
          <input className="input" id="endDate" name="endDate" type="date" defaultValue={initialValues.endDate} required />
        </div>

        <div>
          <label className="label" htmlFor="country">
            Country
          </label>
          <input className="input" id="country" name="country" defaultValue={initialValues.country} />
        </div>
        <div>
          <label className="label" htmlFor="regions">
            Regions
          </label>
          <input className="input" id="regions" name="regions" defaultValue={initialValues.regions} placeholder="Serengeti, Ngorongoro" />
        </div>

        <div>
          <label className="label" htmlFor="travelStyle">
            Travel style
          </label>
          <select className="input" id="travelStyle" name="travelStyle" defaultValue={initialValues.travelStyle}>
            {TRAVEL_STYLES.map((style) => (
              <option key={style} value={style}>
                {style.charAt(0).toUpperCase() + style.slice(1)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="language">
            Language
          </label>
          <input className="input" id="language" name="language" defaultValue={initialValues.language} />
        </div>

        <div>
          <label className="label" htmlFor="currency">
            Currency
          </label>
          <select className="input" id="currency" name="currency" defaultValue={initialValues.currency}>
            {Object.entries(CURRENCIES).map(([code, meta]) => (
              <option key={code} value={code}>
                {code} · {meta.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="heroImageUrl">
            Hero photograph URL
          </label>
          <input className="input" id="heroImageUrl" name="heroImageUrl" type="url" defaultValue={initialValues.heroImageUrl} />
        </div>

        <div className="md:col-span-2">
          <label className="label" htmlFor="introduction">
            Client-facing introduction
          </label>
          <textarea className="input" id="introduction" name="introduction" rows={4} defaultValue={initialValues.introduction} />
        </div>
        <div className="md:col-span-2">
          <label className="label" htmlFor="internalNotes">
            Internal notes (never shown to clients)
          </label>
          <textarea className="input" id="internalNotes" name="internalNotes" rows={3} defaultValue={initialValues.internalNotes} />
        </div>
      </div>

      <div className="mt-5 flex items-center gap-3">
        <button type="submit" className="btn-primary" disabled={pending}>
          {pending ? "Saving…" : "Save trip details"}
        </button>
        <FormMessage error={state.error} success={state.success} />
      </div>
    </form>
  );
}
