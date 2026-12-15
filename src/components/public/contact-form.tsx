"use client";

import Link from "next/link";
import { useActionState } from "react";
import clsx from "clsx";
import { submitEnquiry, type EnquiryState } from "@/app/contact/actions";
import { PROVIDER_CATEGORIES } from "@/lib/subscription/catalog";
import { ArrowRightIcon, CheckIcon } from "./icons";

const initialState: EnquiryState = { status: "idle" };

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1 text-xs font-medium text-red-700" role="alert">
      {message}
    </p>
  );
}

export function ContactForm({
  defaultCategory = "",
  defaultPlan = "",
}: {
  defaultCategory?: string;
  defaultPlan?: string;
}) {
  const [state, formAction, pending] = useActionState(submitEnquiry, initialState);

  if (state.status === "success") {
    return (
      <div className="card p-7 text-center" role="status">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-forest-mist text-forest">
          <CheckIcon className="h-5 w-5" strokeWidth={2.2} />
        </div>
        <h2 className="mt-4 font-display text-2xl text-charcoal">Message received</h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">{state.message}</p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link href="/pricing" className="btn-primary">
            Explore plans
          </Link>
          <Link href="/help" className="btn-outline">
            Visit the help centre
          </Link>
        </div>
      </div>
    );
  }

  const v = state.values ?? {};
  const f = state.fields ?? {};
  const categoryValue = v.category ?? defaultCategory;
  const planValue = v.planInterest ?? defaultPlan;

  return (
    <form action={formAction} className="card p-6 md:p-7" noValidate>
      <h2 className="font-display text-2xl text-charcoal">Send us a message</h2>
      <p className="mt-1.5 text-sm text-muted">
        Tell us about your business and what you need — plan advice, Enterprise pricing or help getting started.
      </p>

      {state.status === "error" && state.message ? (
        <div className="mt-5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700" role="alert">
          {state.message}
        </div>
      ) : null}

      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="contact-name">
            Full name
          </label>
          <input
            className={clsx("input", f.name && "border-red-300")}
            id="contact-name"
            name="name"
            autoComplete="name"
            defaultValue={v.name ?? ""}
            aria-invalid={Boolean(f.name)}
            aria-describedby={f.name ? "contact-name-error" : undefined}
          />
          <FieldError id="contact-name-error" message={f.name} />
        </div>
        <div>
          <label className="label" htmlFor="contact-email">
            Email
          </label>
          <input
            className={clsx("input", f.email && "border-red-300")}
            id="contact-email"
            name="email"
            type="email"
            autoComplete="email"
            defaultValue={v.email ?? ""}
            aria-invalid={Boolean(f.email)}
            aria-describedby={f.email ? "contact-email-error" : undefined}
          />
          <FieldError id="contact-email-error" message={f.email} />
        </div>
        <div>
          <label className="label" htmlFor="contact-company">
            Business name <span className="normal-case tracking-normal text-muted/80">(optional)</span>
          </label>
          <input className="input" id="contact-company" name="company" autoComplete="organization" defaultValue={v.company ?? ""} />
        </div>
        <div>
          <label className="label" htmlFor="contact-category">
            Provider category
          </label>
          <select
            className={clsx("input", f.category && "border-red-300")}
            id="contact-category"
            name="category"
            defaultValue={categoryValue}
            aria-invalid={Boolean(f.category)}
            aria-describedby={f.category ? "contact-category-error" : undefined}
          >
            <option value="">I’m not sure yet</option>
            {PROVIDER_CATEGORIES.map((category) => (
              <option key={category.id} value={category.id}>
                {category.singular}
              </option>
            ))}
          </select>
          <FieldError id="contact-category-error" message={f.category} />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="contact-plan">
            Plan of interest <span className="normal-case tracking-normal text-muted/80">(optional)</span>
          </label>
          <input
            className="input"
            id="contact-plan"
            name="planInterest"
            placeholder="e.g. Enterprise, Business Growth"
            defaultValue={planValue}
          />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="contact-message">
            Message
          </label>
          <textarea
            className={clsx("input min-h-[140px] resize-y", f.message && "border-red-300")}
            id="contact-message"
            name="message"
            defaultValue={v.message ?? ""}
            aria-invalid={Boolean(f.message)}
            aria-describedby={f.message ? "contact-message-error" : undefined}
          />
          <FieldError id="contact-message-error" message={f.message} />
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-relaxed text-muted">
          We use your details only to answer your enquiry. See our{" "}
          <Link href="/policies/privacy" className="link-quiet">
            privacy policy
          </Link>
          .
        </p>
        <button type="submit" className="btn-primary btn-lg w-full sm:w-auto" disabled={pending}>
          {pending ? (
            <>
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-ivory/40 border-t-ivory" aria-hidden="true" />
              Sending…
            </>
          ) : (
            <>
              Send message
              <ArrowRightIcon className="h-4 w-4" />
            </>
          )}
        </button>
      </div>
    </form>
  );
}
