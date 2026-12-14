"use client";

import { useActionState } from "react";
import { FormMessage } from "@/components/ui";
import { createClient, updateClient } from "@/app/(app)/clients/actions";
import type { ClientState } from "@/app/(app)/clients/actions";

const initial: ClientState = {};

export function CreateClientForm() {
  const [state, formAction, pending] = useActionState(createClient, initial);
  return (
    <form action={formAction} className="card p-5">
      <h2 className="font-display text-xl text-charcoal">Add a client</h2>
      <div className="mt-4 grid gap-3 md:grid-cols-5">
        <div className="md:col-span-2">
          <label className="label">Name *</label>
          <input className="input" name="name" required minLength={2} placeholder="Traveller or agency" />
        </div>
        <div className="md:col-span-2">
          <label className="label">Email</label>
          <input className="input" name="email" type="email" placeholder="client@email.com" />
        </div>
        <div>
          <label className="label">Phone</label>
          <input className="input" name="phone" />
        </div>
        <div>
          <label className="label">Country</label>
          <input className="input" name="country" />
        </div>
        <div className="md:col-span-4">
          <label className="label">Notes</label>
          <input className="input" name="notes" placeholder="Preferences, repeat guest, dietary notes…" />
        </div>
        <div className="flex items-end md:col-span-1">
          <button type="submit" className="btn-primary w-full" disabled={pending}>
            {pending ? "Saving…" : "Add client"}
          </button>
        </div>
        <div className="md:col-span-5">
          <FormMessage error={state.error} success={state.success} />
        </div>
      </div>
    </form>
  );
}

export function ClientEditor({
  client,
}: {
  client: { id: string; name: string; email: string | null; phone: string | null; country: string | null; notes: string | null };
}) {
  const [state, formAction, pending] = useActionState(updateClient.bind(null, client.id), initial);
  return (
    <form action={formAction} className="mt-3 grid gap-3 rounded-xl border border-line bg-ivory/60 p-4 md:grid-cols-5">
      <div className="md:col-span-2">
        <label className="label">Name</label>
        <input className="input" name="name" defaultValue={client.name} required minLength={2} />
      </div>
      <div>
        <label className="label">Email</label>
        <input className="input" name="email" type="email" defaultValue={client.email ?? ""} />
      </div>
      <div>
        <label className="label">Phone</label>
        <input className="input" name="phone" defaultValue={client.phone ?? ""} />
      </div>
      <div>
        <label className="label">Country</label>
        <input className="input" name="country" defaultValue={client.country ?? ""} />
      </div>
      <div className="md:col-span-4">
        <label className="label">Notes</label>
        <input className="input" name="notes" defaultValue={client.notes ?? ""} />
      </div>
      <div className="flex items-end">
        <button type="submit" className="btn-primary w-full" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </button>
      </div>
      <div className="md:col-span-5">
        <FormMessage error={state.error} success={state.success} />
      </div>
    </form>
  );
}
