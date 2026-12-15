"use client";

import { useState } from "react";
import { deleteItinerary } from "@/app/(app)/itineraries/[id]/actions";

export function DeleteItineraryControl({
  itineraryId,
  reference,
}: {
  itineraryId: string;
  reference: string;
}) {
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <button
        type="button"
        className="btn-outline btn-sm flex-none text-red-700 hover:bg-red-50"
        onClick={() => setConfirming(true)}
      >
        Delete itinerary
      </button>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Confirm itinerary deletion">
      <span className="text-xs font-medium text-charcoal">Delete {reference} permanently?</span>
      <form action={deleteItinerary.bind(null, itineraryId)}>
        <button type="submit" className="btn-danger btn-sm">
          Yes, delete itinerary
        </button>
      </form>
      <button type="button" className="btn-outline btn-sm" onClick={() => setConfirming(false)}>
        Keep itinerary
      </button>
    </div>
  );
}
