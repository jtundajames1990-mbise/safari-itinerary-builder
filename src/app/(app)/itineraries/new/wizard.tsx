"use client";

import { useActionState, useRef, useState, type FormEvent } from "react";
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

function validateStep(step: number, fd: FormData): Record<string, string> {
  const errors: Record<string, string> = {};
  const text = (name: string) => String(fd.get(name) ?? "").trim();
  if (step === 0) {
    if (text("title").length < 2) errors.title = "Itinerary title is required.";
    const email = text("clientEmail");
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.clientEmail = "Enter a valid client email.";
  }
  if (step === 1) {
    const adults = Number(text("adults"));
    if (!Number.isInteger(adults) || adults < 1 || adults > 60) errors.adults = "Adults must be between 1 and 60.";
    const childrenRaw = text("children");
    const children = childrenRaw === "" ? 0 : Number(childrenRaw);
    if (!Number.isInteger(children) || children < 0 || children > 40) errors.children = "Children must be between 0 and 40.";
    const startDate = text("startDate");
    const endDate = text("endDate");
    if (!startDate) errors.startDate = "Arrival date is required.";
    if (!endDate) errors.endDate = "Departure date is required.";
    else if (startDate && endDate < startDate) errors.endDate = "Departure date cannot be before arrival.";
    if (text("country").length < 2) errors.country = "Destination country is required.";
    if (Number.isInteger(children) && children > 0) {
      const ages = text("childrenAges").split(",").map((s) => s.trim()).filter(Boolean);
      if (ages.length !== children) errors.childrenAges = "Provide an age for each child (comma-separated).";
      else if (ages.some((a) => !/^\d{1,2}$/.test(a) || Number(a) > 17)) errors.childrenAges = "Child ages must be 0–17.";
    }
  }
  if (step === 2) {
    const hero = text("heroImageUrl");
    if (hero) {
      try {
        const parsed = new URL(hero);
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") throw new Error("protocol");
      } catch {
        errors.heroImageUrl = "Enter a valid image URL (https://…).";
      }
    }
  }
  return errors;
}

function FieldError({ name, message }: { name: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={`${name}-error`} className="mt-1 text-xs font-medium text-red-700" role="alert">
      {message}
    </p>
  );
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
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [clientError, setClientError] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const duration = durationLabel(start, end);

  const inputStyle = "input";

  function goNext() {
    if (!formRef.current) return;
    const nextErrors = validateStep(step, new FormData(formRef.current));
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setClientError("Please complete the highlighted fields before continuing.");
      return;
    }
    setClientError(null);
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    const fd = new FormData(event.currentTarget);
    for (const index of STEPS.keys()) {
      const stepErrors = validateStep(index, fd);
      if (Object.keys(stepErrors).length > 0) {
        event.preventDefault();
        setErrors(stepErrors);
        setStep(index);
        setClientError("Please complete the highlighted fields before creating the itinerary.");
        return;
      }
    }
    setErrors({});
    setClientError(null);
  }

  function clearError(event: FormEvent<HTMLFormElement>) {
    const name = (event.target as HTMLElement).getAttribute("name");
    if (!name || !(name in errors)) return;
    setErrors((prev) => {
      const next = { ...prev };
      delete next[name];
      return next;
    });
  }

  return (
    <form ref={formRef} action={formAction} onSubmit={handleSubmit} onInput={clearError} noValidate className="space-y-6">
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
                aria-invalid={errors.title ? true : undefined}
                aria-describedby={errors.title ? "title-error" : undefined}
                placeholder="e.g. Seven Days Across the Northern Circuit"
              />
              <FieldError name="title" message={errors.title} />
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
              <input
                className={inputStyle}
                id="clientEmail"
                name="clientEmail"
                type="email"
                aria-invalid={errors.clientEmail ? true : undefined}
                aria-describedby={errors.clientEmail ? "clientEmail-error" : undefined}
                placeholder="client@email.com"
              />
              <FieldError name="clientEmail" message={errors.clientEmail} />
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
              <input
                className={inputStyle}
                id="adults"
                name="adults"
                type="number"
                min={1}
                max={60}
                defaultValue={2}
                required
                aria-invalid={errors.adults ? true : undefined}
                aria-describedby={errors.adults ? "adults-error" : undefined}
              />
              <FieldError name="adults" message={errors.adults} />
            </div>
            <div>
              <label className="label" htmlFor="children">
                Children
              </label>
              <input
                className={inputStyle}
                id="children"
                name="children"
                type="number"
                min={0}
                max={40}
                defaultValue={0}
                aria-invalid={errors.children ? true : undefined}
                aria-describedby={errors.children ? "children-error" : undefined}
              />
              <FieldError name="children" message={errors.children} />
            </div>
            <div>
              <label className="label" htmlFor="childrenAges">
                Children&apos;s ages
              </label>
              <input
                className={inputStyle}
                id="childrenAges"
                name="childrenAges"
                aria-invalid={errors.childrenAges ? true : undefined}
                aria-describedby={errors.childrenAges ? "childrenAges-error" : undefined}
                placeholder="e.g. 6, 9"
              />
              <p className="hint">One age per child, comma-separated.</p>
              <FieldError name="childrenAges" message={errors.childrenAges} />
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
                aria-invalid={errors.startDate ? true : undefined}
                aria-describedby={errors.startDate ? "startDate-error" : undefined}
              />
              <FieldError name="startDate" message={errors.startDate} />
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
                aria-invalid={errors.endDate ? true : undefined}
                aria-describedby={errors.endDate ? "endDate-error" : undefined}
              />
              <FieldError name="endDate" message={errors.endDate} />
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
              <input
                className={inputStyle}
                id="country"
                name="country"
                list="country-options"
                defaultValue="Tanzania"
                required
                aria-invalid={errors.country ? true : undefined}
                aria-describedby={errors.country ? "country-error" : undefined}
              />
              <FieldError name="country" message={errors.country} />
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
                aria-invalid={errors.heroImageUrl ? true : undefined}
                aria-describedby={errors.heroImageUrl ? "heroImageUrl-error" : undefined}
                placeholder="https://… (used on the proposal cover and PDF)"
              />
              <FieldError name="heroImageUrl" message={errors.heroImageUrl} />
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

      <FormMessage error={clientError ?? state.error} />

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
          <button type="button" className="btn-primary" onClick={goNext}>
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
