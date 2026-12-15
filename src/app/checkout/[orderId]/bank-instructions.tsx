"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import clsx from "clsx";
import type { BankTransferDetails } from "@/lib/subscription/config";
import { submitBankReferenceAction } from "@/app/checkout/actions";
import { CheckIcon } from "@/components/public/icons";

function CopyRow({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setFailed(false);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setFailed(true);
    }
  }

  return (
    <div className="flex items-start justify-between gap-4 border-b border-line/70 py-3 last:border-b-0">
      <div className="min-w-0">
        <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">{label}</dt>
        <dd className="mt-0.5 break-words text-sm font-medium text-charcoal">{value}</dd>
      </div>
      <button
        type="button"
        onClick={copy}
        className="btn-outline btn-sm flex-none"
        aria-label={`Copy ${label}`}
      >
        {copied ? (
          <>
            <CheckIcon className="h-3.5 w-3.5" />
            Copied
          </>
        ) : (
          "Copy"
        )}
      </button>
      {failed ? (
        <span className="sr-only" role="status">
          Could not copy — please select the text and copy manually.
        </span>
      ) : null}
    </div>
  );
}

function ReferenceForm({
  orderId,
  existingReference,
}: {
  orderId: string;
  existingReference: string | null;
}) {
  const router = useRouter();
  const [reference, setReference] = useState(existingReference ?? "");
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setFieldError(null);
    setSaved(false);
    setBusy(true);
    const res = await submitBankReferenceAction(orderId, reference);
    setBusy(false);
    if (!res.ok) {
      setError(res.error ?? "We couldn’t save your reference. Please try again.");
      setFieldError(res.fieldErrors?.reference ?? null);
      return;
    }
    setSaved(true);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="card p-5 md:p-6">
      <h2 className="font-display text-xl text-charcoal">Sent your transfer?</h2>
      <p className="mt-1 text-xs leading-relaxed text-muted">
        Add the reference shown on your bank receipt so our team can match your payment quickly. You can update it at any
        time.
      </p>
      {existingReference && !saved ? (
        <p className="mt-3 rounded-lg bg-forest-mist/70 px-3 py-2 text-xs text-forest-deep">
          Reference currently on file: <span className="font-semibold">{existingReference}</span>
        </p>
      ) : null}
      {saved ? (
        <p className="mt-3 rounded-lg bg-forest-mist px-3 py-2 text-xs font-medium text-forest-deep" role="status">
          Reference saved. Our team will verify your transfer and activate your plan.
        </p>
      ) : null}
      {error ? (
        <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700" role="alert">
          {error}
        </p>
      ) : null}
      <div className="mt-4">
        <label htmlFor="bank-reference" className="label">
          Bank transfer reference
        </label>
        <input
          id="bank-reference"
          className={clsx("input", fieldError && "border-red-300")}
          value={reference}
          onChange={(e) => setReference(e.target.value)}
          placeholder="e.g. transaction ID or sender name"
          maxLength={140}
          aria-invalid={Boolean(fieldError)}
          aria-describedby={fieldError ? "bank-reference-error" : undefined}
        />
        {fieldError ? (
          <p id="bank-reference-error" className="mt-1 text-xs font-medium text-red-700" role="alert">
            {fieldError}
          </p>
        ) : null}
      </div>
      <button type="submit" className="btn-primary mt-4" disabled={busy}>
        {busy ? "Saving…" : existingReference ? "Update reference" : "Save reference"}
      </button>
    </form>
  );
}

export function BankTransferPanel({
  orderId,
  orderNumber,
  bank,
  existingReference,
}: {
  orderId: string;
  orderNumber: string;
  bank: BankTransferDetails | null;
  existingReference: string | null;
}) {
  if (!bank) {
    return (
      <div className="rounded-2xl border border-[#C79A45]/40 bg-gold-pale/50 p-5 text-[13px] leading-relaxed text-[#5E4722]">
        <p className="font-semibold">Bank transfer details are not available right now.</p>
        <p className="mt-1">
          Your order is reserved. Please contact our team quoting order reference{" "}
          <span className="font-semibold">{orderNumber}</span> and we will send you the payment instructions.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="card p-5 md:p-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Transfer to</p>
        <dl className="mt-2">
          <CopyRow label="Bank" value={bank.bankName} />
          <CopyRow label="Account name" value={bank.accountName} />
          <CopyRow label="Account number" value={bank.accountNumber} />
          {bank.branch ? <CopyRow label="Branch" value={bank.branch} /> : null}
          {bank.swiftCode ? <CopyRow label="SWIFT / BIC" value={bank.swiftCode} /> : null}
          <CopyRow label="Payment reference" value={orderNumber} />
        </dl>
        {bank.instructions ? (
          <div className="mt-4 rounded-xl bg-ivory px-4 py-3 text-[13px] leading-relaxed text-charcoal/80">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Instructions</p>
            <p className="mt-1 whitespace-pre-line">{bank.instructions}</p>
          </div>
        ) : null}
        <p className="mt-4 text-xs leading-relaxed text-muted">
          Please transfer the exact total shown in the order summary and quote <span className="font-medium text-charcoal">{orderNumber}</span>{" "}
          as the payment reference. Bank charges, if any, are not included in the total.
        </p>
      </div>
      <ReferenceForm orderId={orderId} existingReference={existingReference} />
    </div>
  );
}
