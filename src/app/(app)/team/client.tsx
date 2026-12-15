"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { FormMessage } from "@/components/ui";
import { addStaffAction, removeStaffAction, type TeamState } from "./actions";

const INITIAL: TeamState = {};

export function AddStaffForm() {
  const [state, formAction, pending] = useActionState(addStaffAction, INITIAL);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  useEffect(() => {
    if (state.success) {
      setName("");
      setEmail("");
      setPassword("");
    }
  }, [state.success]);

  return (
    <form action={formAction} className="space-y-4">
      <FormMessage error={state.error} success={state.success} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="staff-name" className="label">
            Full name
          </label>
          <input
            id="staff-name"
            name="name"
            className="input"
            autoComplete="off"
            required
            minLength={2}
            maxLength={120}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </div>
        <div>
          <label htmlFor="staff-email" className="label">
            Work email
          </label>
          <input
            id="staff-email"
            name="email"
            type="email"
            className="input"
            autoComplete="off"
            required
            maxLength={200}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>
        <div className="sm:col-span-2 sm:max-w-sm">
          <label htmlFor="staff-password" className="label">
            Temporary password
          </label>
          <input
            id="staff-password"
            name="password"
            type="text"
            className="input"
            autoComplete="off"
            required
            minLength={8}
            maxLength={200}
            aria-describedby="staff-password-hint"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          <p id="staff-password-hint" className="hint">
            At least 8 characters. Share it securely — they’ll use it to sign in.
          </p>
        </div>
      </div>
      <button type="submit" className="btn-primary" disabled={pending}>
        {pending ? "Adding…" : "Add staff account"}
      </button>
    </form>
  );
}

export function RemoveStaffButton({ memberId, memberName }: { memberId: string; memberName: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleRemove() {
    setBusy(true);
    setError(null);
    const res = await removeStaffAction(memberId);
    setBusy(false);
    if (!res.ok) {
      setError(res.error ?? "We couldn’t remove this team member.");
      return;
    }
    setConfirming(false);
    router.refresh();
  }

  if (!confirming) {
    return (
      <button
        type="button"
        className="rounded-full p-2 text-muted transition-colors hover:bg-red-50 hover:text-red-700"
        onClick={() => setConfirming(true)}
        aria-label={`Remove ${memberName}`}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    );
  }

  return (
    <div className="flex flex-col items-end gap-1.5">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <span className="text-xs text-charcoal">Remove {memberName}?</span>
        <button
          type="button"
          className="rounded-lg bg-red-600 px-2.5 py-1 text-xs font-medium text-white transition-colors hover:bg-red-700 disabled:opacity-60"
          onClick={handleRemove}
          disabled={busy}
        >
          {busy ? "Removing…" : "Remove"}
        </button>
        <button
          type="button"
          className="btn-ghost btn-sm"
          onClick={() => setConfirming(false)}
          disabled={busy}
        >
          Cancel
        </button>
      </div>
      {error ? (
        <p className="text-xs font-medium text-red-700" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
