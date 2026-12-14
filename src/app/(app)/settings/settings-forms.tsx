"use client";

import { useActionState } from "react";
import { FormMessage } from "@/components/ui";
import { CURRENCIES } from "@/lib/constants";
import { updateOperatorProfile, updateWorkflowSettings } from "@/app/(app)/settings/actions";
import type { SettingsState } from "@/app/(app)/settings/actions";
import type { WorkflowConfig } from "@/lib/workflow";

const initial: SettingsState = {};

export function ProfileForm({
  operator,
}: {
  operator: {
    name: string;
    email: string | null;
    phone: string | null;
    website: string | null;
    address: string | null;
    logoUrl: string | null;
    brandColor: string;
    currency: string;
    taxRatePct: number;
    taxInclusive: boolean;
    defaultMarkupPct: number;
    depositPct: number;
    termsText: string | null;
  };
}) {
  const [state, formAction, pending] = useActionState(updateOperatorProfile, initial);
  return (
    <form action={formAction} className="card p-5">
      <h2 className="font-display text-xl text-charcoal">Company profile & defaults</h2>
      <p className="mt-1 text-xs text-muted">
        These defaults prefill new itineraries and appear on client-facing proposals and PDFs.
      </p>
      <div className="mt-4 grid gap-3 md:grid-cols-4">
        <div className="md:col-span-2">
          <label className="label">Company name *</label>
          <input className="input" name="name" defaultValue={operator.name} required minLength={2} />
        </div>
        <div>
          <label className="label">Email</label>
          <input className="input" name="email" type="email" defaultValue={operator.email ?? ""} />
        </div>
        <div>
          <label className="label">Phone</label>
          <input className="input" name="phone" defaultValue={operator.phone ?? ""} />
        </div>
        <div className="md:col-span-2">
          <label className="label">Website</label>
          <input className="input" name="website" defaultValue={operator.website ?? ""} placeholder="https://" />
        </div>
        <div className="md:col-span-2">
          <label className="label">Logo URL</label>
          <input className="input" name="logoUrl" type="url" defaultValue={operator.logoUrl ?? ""} placeholder="https://…" />
          <p className="mt-1.5 text-xs text-muted">
            Shown with the Things To Do and Safaris Marketplace mark on every PDF and proposal.
          </p>
        </div>
        <div className="md:col-span-4">
          <label className="label">Address</label>
          <input className="input" name="address" defaultValue={operator.address ?? ""} />
        </div>
        <div>
          <label className="label">Brand colour</label>
          <input className="input h-10" name="brandColor" type="color" defaultValue={operator.brandColor} />
        </div>
        <div>
          <label className="label">Currency</label>
          <select className="input" name="currency" defaultValue={operator.currency}>
            {Object.keys(CURRENCIES).map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Default markup %</label>
          <input className="input" name="defaultMarkupPct" type="number" min="0" max="500" step="0.1" defaultValue={operator.defaultMarkupPct} />
        </div>
        <div>
          <label className="label">Default deposit %</label>
          <input className="input" name="depositPct" type="number" min="0" max="100" step="0.5" defaultValue={operator.depositPct} />
        </div>
        <div>
          <label className="label">Tax rate %</label>
          <input className="input" name="taxRatePct" type="number" min="0" max="100" step="0.1" defaultValue={operator.taxRatePct} />
        </div>
        <label className="flex items-end gap-2 pb-2 text-xs md:col-span-3">
          <input
            type="checkbox"
            name="taxInclusive"
            defaultChecked={operator.taxInclusive}
            className="h-4 w-4 rounded border-line text-forest focus:ring-forest"
          />
          Prices already include tax (tax is extracted, not added)
        </label>
        <div className="md:col-span-4">
          <label className="label">Standard terms text</label>
          <textarea
            className="input"
            name="termsText"
            rows={4}
            defaultValue={operator.termsText ?? ""}
            placeholder="Your own booking terms. Only write legal/policy text you are authorised to use."
          />
        </div>
        <div className="md:col-span-4">
          <FormMessage error={state.error} success={state.success} />
        </div>
        <div className="md:col-span-4">
          <button type="submit" className="btn-primary" disabled={pending}>
            {pending ? "Saving…" : "Save company profile"}
          </button>
        </div>
      </div>
    </form>
  );
}

export function WorkflowForm({ workflow }: { workflow: WorkflowConfig }) {
  const [state, formAction, pending] = useActionState(updateWorkflowSettings, initial);
  return (
    <form action={formAction} className="card p-5">
      <h2 className="font-display text-xl text-charcoal">Proposal & booking workflow</h2>
      <div className="mt-4 grid gap-3">
        <label className="flex items-start gap-3 text-sm">
          <input
            type="checkbox"
            name="acceptanceCreatesBooking"
            defaultChecked={workflow.acceptanceCreatesBooking}
            className="mt-0.5 h-4 w-4 rounded border-line text-forest focus:ring-forest"
          />
          <span>
            <span className="font-medium text-charcoal">Acceptance creates a booking</span>
            <span className="mt-0.5 block text-xs text-muted">
              When a traveller accepts the proposal online, create a pending booking automatically.
            </span>
          </span>
        </label>
        <label className="flex items-start gap-3 text-sm">
          <input
            type="checkbox"
            name="requiresDepositBeforeConfirm"
            defaultChecked={workflow.requiresDepositBeforeConfirm}
            className="mt-0.5 h-4 w-4 rounded border-line text-forest focus:ring-forest"
          />
          <span>
            <span className="font-medium text-charcoal">Require recorded deposit before confirming</span>
            <span className="mt-0.5 block text-xs text-muted">
              Blocks “Confirm booking” until paid payments cover the deposit amount.
            </span>
          </span>
        </label>
        <div>
          <label className="label">Proposal validity (days)</label>
          <input
            className="input max-w-[160px]"
            name="proposalValidityDays"
            type="number"
            min={1}
            max={365}
            defaultValue={workflow.proposalValidityDays}
          />
          <p className="mt-1 text-[11px] text-muted">Shown to clients as the review window for issued proposals.</p>
        </div>
        <FormMessage error={state.error} success={state.success} />
        <div>
          <button type="submit" className="btn-primary btn-sm" disabled={pending}>
            {pending ? "Saving…" : "Save workflow"}
          </button>
        </div>
      </div>
    </form>
  );
}
