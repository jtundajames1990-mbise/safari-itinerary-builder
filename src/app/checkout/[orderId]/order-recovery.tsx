"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { reopenOrderAction } from "@/app/checkout/actions";

export function ReopenOrderButton({
  orderId,
  label,
  className = "btn-primary btn-lg w-full sm:w-auto",
}: {
  orderId: string;
  label: string;
  className?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handle() {
    setBusy(true);
    setError(null);
    const res = await reopenOrderAction(orderId);
    setBusy(false);
    if (!res.ok) {
      setError(res.error ?? "We couldn’t reopen this order. Please try again.");
      return;
    }
    router.refresh();
  }

  return (
    <div>
      <button type="button" className={className} onClick={handle} disabled={busy}>
        {busy ? (
          <>
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current/30 border-t-current" aria-hidden="true" />
            Preparing checkout…
          </>
        ) : (
          label
        )}
      </button>
      {error ? (
        <p className="mt-2 text-xs font-medium text-red-700" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
