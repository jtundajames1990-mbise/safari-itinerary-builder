"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import clsx from "clsx";
import { COUNTRIES } from "@/lib/subscription/catalog";
import type { PublicPaymentMethod } from "@/lib/subscription/config";
import { cancelOrderAction, startCheckoutAction } from "@/app/checkout/actions";
import { AlertIcon } from "@/components/public/icons";

export interface BillingDefaults {
  billingName: string;
  billingEmail: string;
  billingPhone: string;
  billingCompany: string;
  billingAddress: string;
  billingCountry: string;
  billingTaxId: string;
}

function Field({
  id,
  label,
  error,
  optional,
  children,
  className,
}: {
  id: string;
  label: string;
  error?: string;
  optional?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className="label">
        {label}
        {optional ? <span className="ml-1 font-normal normal-case tracking-normal text-muted/80">(optional)</span> : null}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-1 text-xs font-medium text-red-700" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function CheckoutClient({
  orderId,
  planId,
  methods,
  defaults,
  totalText,
  supportEmail,
}: {
  orderId: string;
  planId: string;
  methods: PublicPaymentMethod[];
  defaults: BillingDefaults;
  totalText: string;
  supportEmail: string | null;
}) {
  const router = useRouter();
  const [method, setMethod] = useState<string>(methods[0]?.id ?? "");
  const [billing, setBilling] = useState<BillingDefaults>(defaults);
  const [terms, setTerms] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [topError, setTopError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"pay" | "cancel" | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);

  function setField<K extends keyof BillingDefaults>(key: K, value: string) {
    setBilling((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: "" }));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setErrors({});
    setTopError(null);
    if (!method) {
      setTopError("No payment method is configured right now. Please contact our team to arrange payment.");
      return;
    }
    if (!terms) {
      setTopError("Please accept the terms and renewal conditions to continue.");
      return;
    }
    setBusy("pay");
    const res = await startCheckoutAction(orderId, { method, termsAccepted: terms, ...billing });
    if (!res.ok) {
      setBusy(null);
      setErrors(res.fieldErrors ?? {});
      setTopError(res.error ?? "We couldn’t start the payment. Please try again.");
      return;
    }
    if (res.redirectUrl) {
      if (res.redirectUrl.startsWith("/")) {
        router.push(res.redirectUrl);
        router.refresh();
      } else {
        window.location.assign(res.redirectUrl);
      }
      return;
    }
    setBusy(null);
    router.refresh();
  }

  async function handleCancel() {
    setBusy("cancel");
    setCancelError(null);
    const res = await cancelOrderAction(orderId);
    setBusy(null);
    if (!res.ok) {
      setCancelError(res.error ?? "We couldn’t cancel the order. Please try again.");
      return;
    }
    router.refresh();
  }

  if (methods.length === 0) {
    return (
      <div className="rounded-2xl border border-[#C79A45]/40 bg-gold-pale/50 p-5" role="status">
        <div className="flex items-start gap-3">
          <AlertIcon className="mt-0.5 h-4 w-4 flex-none text-[#8A6A2F]" />
          <div className="text-[13px] leading-relaxed text-[#5E4722]">
            <p className="font-semibold">No payment method is available in this environment yet.</p>
            <p className="mt-1">
              Nothing has been charged and your order is saved. Our team can arrange payment manually
              {supportEmail ? (
                <>
                  {" "}— email{" "}
                  <a href={`mailto:${supportEmail}?subject=${encodeURIComponent(`Subscription order payment`)}`} className="font-medium underline underline-offset-2">
                    {supportEmail}
                  </a>
                </>
              ) : (
                <>
                  {" "}—{" "}
                  <Link href="/contact" className="font-medium underline underline-offset-2">
                    send us a message
                  </Link>
                </>
              )}
              , or come back once a payment method is switched on.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link href="/subscription" className="btn-outline btn-sm">
                Go to subscription dashboard
              </Link>
              <Link href="/help" className="btn-ghost btn-sm">
                Visit help centre
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const isStripe = method === "stripe";

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {topError ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] font-medium leading-relaxed text-red-800" role="alert">
          {topError}
        </div>
      ) : null}

      {/* Payment method */}
      <fieldset className="card p-5 md:p-6">
        <legend className="sr-only">Payment method</legend>
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-display text-xl text-charcoal">Payment method</h2>
          <span className="text-[11px] text-muted">Only methods available right now are shown</span>
        </div>
        <div className="mt-4 space-y-3">
          {methods.map((m) => (
            <label
              key={m.id}
              className={clsx(
                "flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors focus-within:ring-2 focus-within:ring-gold/70",
                method === m.id ? "border-forest bg-forest-mist/50" : "border-line bg-white hover:border-forest/40",
              )}
            >
              <input
                type="radio"
                name="payment-method"
                value={m.id}
                checked={method === m.id}
                onChange={() => setMethod(m.id)}
                className="mt-1 h-4 w-4 flex-none accent-[#1E3A2F]"
              />
              <span className="min-w-0">
                <span className="block text-sm font-medium text-charcoal">{m.label}</span>
                <span className="mt-0.5 block text-xs leading-relaxed text-muted">{m.description}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {/* Billing details */}
      <fieldset className="card p-5 md:p-6">
        <legend className="sr-only">Billing details</legend>
        <h2 className="font-display text-xl text-charcoal">Billing details</h2>
        <p className="mt-1 text-xs leading-relaxed text-muted">
          These appear on your invoice and receipt. Use the name and address your finance team expects.
        </p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field id="billingName" label="Full name" error={errors.billingName}>
            <input
              id="billingName"
              className={clsx("input", errors.billingName && "border-red-300")}
              value={billing.billingName}
              onChange={(e) => setField("billingName", e.target.value)}
              autoComplete="name"
              aria-invalid={Boolean(errors.billingName)}
              aria-describedby={errors.billingName ? "billingName-error" : undefined}
            />
          </Field>
          <Field id="billingName-company" label="Company" optional error={errors.billingCompany}>
            <input
              id="billingName-company"
              className={clsx("input", errors.billingCompany && "border-red-300")}
              value={billing.billingCompany}
              onChange={(e) => setField("billingCompany", e.target.value)}
              autoComplete="organization"
              aria-invalid={Boolean(errors.billingCompany)}
            />
          </Field>
          <Field id="billingEmail" label="Billing email" error={errors.billingEmail}>
            <input
              id="billingEmail"
              type="email"
              className={clsx("input", errors.billingEmail && "border-red-300")}
              value={billing.billingEmail}
              onChange={(e) => setField("billingEmail", e.target.value)}
              autoComplete="email"
              aria-invalid={Boolean(errors.billingEmail)}
              aria-describedby={errors.billingEmail ? "billingEmail-error" : undefined}
            />
          </Field>
          <Field id="billingPhone" label="Phone" optional error={errors.billingPhone}>
            <input
              id="billingPhone"
              type="tel"
              className={clsx("input", errors.billingPhone && "border-red-300")}
              value={billing.billingPhone}
              onChange={(e) => setField("billingPhone", e.target.value)}
              autoComplete="tel"
            />
          </Field>
          <Field id="billingAddress" label="Billing address" optional error={errors.billingAddress} className="sm:col-span-2">
            <input
              id="billingAddress"
              className={clsx("input", errors.billingAddress && "border-red-300")}
              value={billing.billingAddress}
              onChange={(e) => setField("billingAddress", e.target.value)}
              autoComplete="street-address"
              placeholder="Street, town / city, postal code"
            />
          </Field>
          <Field id="billingCountry" label="Country" error={errors.billingCountry}>
            <select
              id="billingCountry"
              className={clsx("input", errors.billingCountry && "border-red-300")}
              value={billing.billingCountry}
              onChange={(e) => setField("billingCountry", e.target.value)}
              autoComplete="country-name"
              aria-invalid={Boolean(errors.billingCountry)}
              aria-describedby={errors.billingCountry ? "billingCountry-error" : undefined}
            >
              <option value="">Select a country</option>
              {COUNTRIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </Field>
          <Field id="billingTaxId" label="Tax / VAT / TIN number" optional error={errors.billingTaxId}>
            <input
              id="billingTaxId"
              className={clsx("input", errors.billingTaxId && "border-red-300")}
              value={billing.billingTaxId}
              onChange={(e) => setField("billingTaxId", e.target.value)}
            />
          </Field>
        </div>
      </fieldset>

      {/* Terms */}
      <div className="rounded-2xl border border-line bg-white p-5">
        <label className="flex cursor-pointer items-start gap-3 text-[13px] leading-relaxed text-charcoal/85">
          <input
            type="checkbox"
            checked={terms}
            onChange={(e) => setTerms(e.target.checked)}
            className="mt-0.5 h-4 w-4 flex-none accent-[#1E3A2F]"
          />
          <span>
            I agree to the{" "}
            <Link href="/policies/terms" target="_blank" className="link-quiet">
              Terms of Service
            </Link>{" "}
            and{" "}
            <Link href="/policies/refund" target="_blank" className="link-quiet">
              Refund Policy
            </Link>
            . I understand this subscription is prepaid for the billing period chosen, does not renew automatically,
            and does not guarantee bookings or revenue.
          </span>
        </label>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          className="btn-ghost order-2 sm:order-1"
          onClick={() => router.push(`/onboarding?plan=${encodeURIComponent(planId)}`)}
          disabled={busy !== null}
        >
          Change plan
        </button>
        <button type="submit" className="btn-gold-ink btn-lg order-1 w-full sm:order-2 sm:w-auto" disabled={busy !== null}>
          {busy === "pay" ? (
            <>
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-forest-deep/30 border-t-forest-deep" aria-hidden="true" />
              Preparing…
            </>
          ) : isStripe ? (
            `Continue to secure payment · ${totalText}`
          ) : (
            `Confirm order · ${totalText}`
          )}
        </button>
      </div>

      {/* Cancel order */}
      <div className="border-t border-line pt-5">
        {!confirmCancel ? (
          <button
            type="button"
            className="text-xs text-muted underline underline-offset-4 transition-colors hover:text-charcoal"
            onClick={() => setConfirmCancel(true)}
          >
            Cancel this order
          </button>
        ) : (
          <div className="rounded-xl border border-line bg-ivory/60 p-4">
            <p className="text-[13px] font-medium text-charcoal">Cancel this order?</p>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Nothing has been charged. The order and its invoice will be voided. You can start a new order at any time.
            </p>
            {cancelError ? (
              <p className="mt-2 text-xs font-medium text-red-700" role="alert">
                {cancelError}
              </p>
            ) : null}
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className="btn-outline btn-sm" onClick={handleCancel} disabled={busy !== null}>
                {busy === "cancel" ? "Cancelling…" : "Yes, cancel order"}
              </button>
              <button type="button" className="btn-ghost btn-sm" onClick={() => setConfirmCancel(false)} disabled={busy !== null}>
                Keep my order
              </button>
            </div>
          </div>
        )}
      </div>
    </form>
  );
}
