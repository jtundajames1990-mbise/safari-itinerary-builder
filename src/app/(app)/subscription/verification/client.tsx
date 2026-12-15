"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  VERIFICATION_DOCUMENTS,
  VERIFICATION_STATUS_LABELS,
  isProviderCategory,
  type ProviderCategoryId,
} from "@/lib/subscription/catalog";
import { Dropzone, type UploadValue } from "@/components/partner/dropzone";
import { saveVerificationAction } from "@/app/onboarding/actions";

type DocDef = { type: string; label: string; required: boolean; hint?: string };

export function VerificationClient({
  category,
  initialDocuments,
  initialStatus,
}: {
  category: string;
  initialDocuments: Record<string, UploadValue>;
  initialStatus: string;
}) {
  const router = useRouter();
  const defs: DocDef[] = isProviderCategory(category) ? VERIFICATION_DOCUMENTS[category as ProviderCategoryId] : [];
  const [documents, setDocuments] = useState<Record<string, UploadValue | undefined>>({ ...initialDocuments });
  const [status, setStatus] = useState(initialStatus);
  const [busy, setBusy] = useState<"submit" | "later" | null>(null);
  const [uploadBusy, setUploadBusy] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const anyBusy = busy !== null || uploadBusy > 0;
  const missingRequired = defs.filter((doc) => doc.required && !documents[doc.type]);

  async function handle(mode: "submit" | "later") {
    setError(null);
    setSuccess(null);
    if (mode === "submit" && missingRequired.length > 0) {
      setError(`Please upload: ${missingRequired.map((doc) => doc.label).join(", ")}. You can also save your uploads without submitting.`);
      return;
    }
    const allowed = new Set(defs.map((doc) => doc.type));
    const payload = Object.entries(documents)
      .filter((entry): entry is [string, UploadValue] => Boolean(entry[1]) && allowed.has(entry[0]))
      .map(([type, value]) => ({ type, uploadId: value.id }));
    setBusy(mode);
    const res = await saveVerificationAction({ mode, documents: payload });
    setBusy(null);
    if (!res.ok) {
      setError(res.error ?? "We couldn’t save your documents. Please try again.");
      return;
    }
    const nextStatus = res.data?.verificationStatus ?? status;
    setStatus(nextStatus);
    setSuccess(
      res.data?.submitted
        ? "Documents submitted for review. We’ll notify you as soon as our team has reviewed them."
        : "Your uploads are saved. Submit them for review whenever you’re ready.",
    );
    router.refresh();
  }

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-line bg-ivory/70 px-5 py-4 text-[13px] leading-relaxed text-charcoal/80">
        <p>
          Current verification status:{" "}
          <span className="font-semibold text-charcoal">{VERIFICATION_STATUS_LABELS[status] ?? status}</span>
        </p>
        <p className="mt-1 text-xs text-muted">
          {status === "VERIFIED"
            ? "Your business is verified. If something changes, you can upload updated documents — resubmitting sends them for review again."
            : status === "PENDING"
              ? "Our team is reviewing your submission. Uploading new files and submitting again replaces your current submission."
              : status === "REJECTED"
                ? "Please replace the documents that need attention and submit again."
                : "Upload every required document, then submit for review. Documents are stored privately and reviewed by our team."}
        </p>
      </div>

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] font-medium text-red-800" role="alert">
          {error}
        </div>
      ) : null}
      {success ? (
        <div className="rounded-xl border border-forest/25 bg-forest-mist px-4 py-3 text-[13px] font-medium text-forest-deep" role="status">
          {success}
        </div>
      ) : null}

      <div className="card p-5 md:p-6">
        <div className="space-y-4">
          {defs.map((def) => (
            <Dropzone
              key={def.type}
              kind="document"
              label={`${def.label}${def.required ? " *" : ""}`}
              hint={`${def.required ? "Required" : "Optional"}${def.hint ? ` · ${def.hint}` : ""} · PDF, JPG or PNG · up to 5 MB`}
              value={documents[def.type] ?? null}
              onChange={(value) => {
                setError(null);
                setSuccess(null);
                setDocuments((prev) => ({ ...prev, [def.type]: value ?? undefined }));
              }}
              onBusyChange={(b) => setUploadBusy((c) => Math.max(0, c + (b ? 1 : -1)))}
              compact
            />
          ))}
        </div>

        <div className="mt-6 flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-end">
          <button type="button" className="btn-outline w-full sm:w-auto" onClick={() => handle("later")} disabled={anyBusy}>
            {busy === "later" ? "Saving…" : "Save uploads"}
          </button>
          <button type="button" className="btn-primary w-full sm:w-auto" onClick={() => handle("submit")} disabled={anyBusy}>
            {busy === "submit" ? "Submitting…" : uploadBusy > 0 ? "Waiting for uploads…" : "Submit for review"}
          </button>
        </div>
        <p className="mt-3 text-xs text-muted sm:text-right">
          Required documents are marked with an asterisk. Optional documents strengthen your application.
        </p>
      </div>
    </div>
  );
}
