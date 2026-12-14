"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { FormMessage } from "@/components/ui";
import { CURRENCIES, OTHER_AFRICAN_DESTINATIONS, TANZANIA_DESTINATIONS, TRAVEL_STYLES } from "@/lib/constants";
import { createItineraryAction } from "./actions";
import type { CreateState } from "./actions";

interface ClientOption {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
}

const STEPS = ["Trip & client", "Travellers & dates", "Preferences"] as const;
const initialState: CreateState = {};

function durationLabel(start: string, end: string): string | null {
  if (!start || !end) return null;
  const s = new Date(`${start}T00:00:00Z`);
  const e = new Date(`${end}T00:00:00Z`);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime()) || e < s) return null;
  const days = Math.round((e.getTime() - s.getTime()) / 86_400_000) + 1;
  return `${days} days · ${days - 1} nights`;
}

export function CreateWizard({
  clients,
  defaultCurrency,
}: {
  clients: ClientOption[];
  defaultCurrency: string;
}) {
  const [state, formAction, pending] = useActionState(createItineraryAction, initialState);
  const [step, setStep] = useState(0);
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const duration = durationLabel(start, end);

  const inputStyle = "input";

  return (
    <form action={formAction} className="space-y-6">
      <ol className="flex items-center gap-2 text-xs font-medium text-muted">
        {STEPS.map((label, index) => (
          <li key={label} className="flex items-center gap-2">
            <span
              className={`flex h-7 w-7 items-center justify-center rounded-full border text-[11px] ${
                index === step
                  ? "border-forest bg-forest text-ivory"
                  : index < step
                    ? "border-gold bg-gold-pale text-[#7A5E33]"
                    : "border-line bg-white text-muted"
              }`}
            >
              {index + 1}
            </span>
            <span className={index === step ? "text-charcoal" : ""}>{label}</span>
            {index < STEPS.length - 1 ? <span className="mx-1 h-px w-6 bg-line md:w-10" /> : null}
          </li>
        ))}
      </ol>

      <div className={step === 0 ? "block" : "hidden"}>
        <section className="card p-6">
          <h2 className="font-display text-2xl text-charcoal">Trip information</h2>
          <p className="mt-1 text-sm text-muted">
            The essentials. A package reference is generated automatically when you save.
          </p>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className="label" htmlFor="title">
                Itinerary title *
              </label>
              <input
                className={inputStyle}
                id="title"
                name="title"
                required
                minLength={2}
                placeholder="e.g. Seven Days Across the Northern Circuit"
              />
            </div>
            <div>
              <label className="label" htmlFor="clientId">
                Existing client
              </label>
              <select className={inputStyle} id="clientId" name="clientId" defaultValue="">
                <option value="">— New client —</option>
                {clients.map((client) => (
                  <option key={client.id} value={client.id}>
                    {client.name}
                  </option>
                ))}
              </select>
              <p className="hint">Choose a saved client, or add a new one below.</p>
            </div>
            <div>
              <label className="label" htmlFor="clientName">
                New client name
              </label>
              <input className={inputStyle} id="clientName" name="clientName" placeholder="Traveller or agency name" />
            </div>
            <div>
              <label className="label" htmlFor="clientEmail">
                Client email
              </label>
              <input className={inputStyle} id="clientEmail" name="clientEmail" type="email" placeholder="client@email.com" />
            </div>
            <div>
              <label className="label" htmlFor="clientPhone">
                Client phone
              </label>
              <input className={inputStyle} id="clientPhone" name="clientPhone" placeholder="+255 …" />
            </div>
            <div className="md:col-span-2">
              <label className="label" htmlFor="introduction">
                Client-facing introduction
              </label>
              <textarea
                className={inputStyle}
                id="introduction"
                name="introduction"
                rows={4}
                placeholder="A short, evocative opening for the proposal — the story of this journey."
              />
            </div>
          </div>
        </section>
      </div>

      <div className={step === 1 ? "block" : "hidden"}>
        <section className="card p-6">
          <h2 className="font-display text-2xl text-charcoal">Travellers & dates</h2>
          <p className="mt-1 text-sm text-muted">
            Duration is calculated from your travel dates. Day cards are created automatically.
          </p>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <div>
              <label className="label" htmlFor="adults">
                Adults *
              </label>
              <input className={inputStyle} id="adults" name="adults" type="number" min={1} max={60} defaultValue={2} required />
            </div>
            <div>
              <label className="label" htmlFor="children">
                Children
              </label>
              <input className={inputStyle} id="children" name="children" type="number" min={0} max={40} defaultValue={0} />
            </div>
            <div>
              <label className="label" htmlFor="childrenAges">
                Children&apos;s ages
              </label>
              <input className={inputStyle} id="childrenAges" name="childrenAges" placeholder="e.g. 6, 9" />
              <p className="hint">One age per child, comma-separated.</p>
            </div>
            <div>
              <label className="label" htmlFor="startDate">
                Arrival date *
              </label>
              <input
                className={inputStyle}
                id="startDate"
                name="startDate"
                type="date"
                required
                value={start}
                onChange={(e) => setStart(e.target.value)}
              />
            </div>
            <div>
              <label className="label" htmlFor="endDate">
                Departure date *
              </label>
              <input
                className={inputStyle}
                id="endDate"
                name="endDate"
                type="date"
                required
                value={end}
                onChange={(e) => setEnd(e.target.value)}
              />
            </div>
            <div className="flex items-end">
              <div className="w-full rounded-lg border border-gold/30 bg-gold-pale/60 px-4 py-3 text-sm text-[#6B5328]">
                {duration ?? "Select dates to see duration"}
              </div>
            </div>
            <div>
              <label className="label" htmlFor="country">
                Destination country *
              </label>
              <input className={inputStyle} id="country" name="country" list="country-options" defaultValue="Tanzania" required />
              <datalist id="country-options">
                {["Tanzania", "Kenya", "Uganda", "Rwanda", "South Africa", "Botswana", "Zimbabwe", "Namibia"].map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
            <div className="md:col-span-2">
              <label className="label" htmlFor="regions">
                Regions & destinations
              </label>
              <input
                className={inputStyle}
                id="regions"
                name="regions"
                list="region-options"
                placeholder="e.g. Serengeti, Ngorongoro, Zanzibar"
              />
              <datalist id="region-options">
                {[...TANZANIA_DESTINATIONS, ...OTHER_AFRICAN_DESTINATIONS].map((d) => (
                  <option key={d} value={d} />
                ))}
              </datalist>
            </div>
          </div>
        </section>
      </div>

      <div className={step === 2 ? "block" : "hidden"}>
        <section className="card p-6">
          <h2 className="font-display text-2xl text-charcoal">Preferences & notes</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <div>
              <label className="label" htmlFor="travelStyle">
                Travel style *
              </label>
              <select className={inputStyle} id="travelStyle" name="travelStyle" defaultValue="mid-range">
                {TRAVEL_STYLES.map((style) => (
                  <option key={style} value={style}>
                    {style.charAt(0).toUpperCase() + style.slice(1)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="language">
                Preferred language
              </label>
              <select className={inputStyle} id="language" name="language" defaultValue="English">
                {["English", "French", "German", "Spanish", "Italian", "Swahili", "Chinese"].map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="currency">
                Currency *
              </label>
              <select className={inputStyle} id="currency" name="currency" defaultValue={defaultCurrency}>
                {Object.entries(CURRENCIES).map(([code, meta]) => (
                  <option key={code} value={code}>
                    {code} · {meta.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-3">
              <label className="label" htmlFor="heroImageUrl">
                Hero photograph URL
              </label>
              <input
                className={inputStyle}
                id="heroImageUrl"
                name="heroImageUrl"
                type="url"
                placeholder="https://… (used on the proposal cover and PDF)"
              />
            </div>
            <div className="md:col-span-3">
              <label className="label" htmlFor="internalNotes">
                Internal notes
              </label>
              <textarea
                className={inputStyle}
                id="internalNotes"
                name="internalNotes"
                rows={3}
                placeholder="Never shown to clients — supplier reminders, budget constraints, special requests."
              />
            </div>
          </div>
          <div className="mt-5 rounded-xl border border-line bg-ivory px-4 py-3 text-sm text-muted">
            {duration
              ? `Trip duration: ${duration}. Drag-free day cards will be created for each date.`
              : "Tip: set arrival and departure dates on the previous step to generate day cards."}
          </div>
        </section>
      </div>

      <FormMessage error={state.error} />

      <div className="flex items-center justify-between">
        <div>
          {step > 0 ? (
            <button type="button" className="btn-outline" onClick={() => setStep((s) => Math.max(s - 1, 0))}>
              Back
            </button>
          ) : (
            <Link href="/itineraries" className="btn-ghost">
              Cancel
            </Link>
          )}
        </div>
        {step < STEPS.length - 1 ? (
          <button type="button" className="btn-primary" onClick={() => setStep((s) => Math.min(s + 1, STEPS.length - 1))}>
            Continue
          </button>
        ) : (
          <button type="submit" className="btn-gold" disabled={pending}>
            {pending ? "Creating…" : "Create itinerary"}
          </button>
        )}
      </div>
    </form>
  );
}
