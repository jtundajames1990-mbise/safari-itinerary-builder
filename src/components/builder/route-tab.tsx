"use client";

import { useActionState } from "react";
import { FormMessage } from "@/components/ui";
import { updateRoute } from "@/app/(app)/itineraries/[id]/actions";
import type { ActionState } from "@/app/(app)/itineraries/[id]/actions";
import type { DayDTO } from "./types";
import { formatDate } from "@/lib/format";

const initial: ActionState = {};

function RouteRow({
  itineraryId,
  day,
  previousDestination,
  mapConfigured,
}: {
  itineraryId: string;
  day: DayDTO;
  previousDestination: string | null;
  mapConfigured: boolean;
}) {
  const [state, formAction, pending] = useActionState(updateRoute.bind(null, itineraryId, day.id), initial);
  const mapsQuery = encodeURIComponent(
    [previousDestination, day.destination].filter(Boolean).join(" to ") || day.destination || "",
  );

  return (
    <div className="card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-gold">
            Day {day.dayNumber} · {formatDate(day.date)}
          </p>
          <h3 className="mt-1 font-display text-lg text-charcoal">
            {previousDestination ? `${previousDestination} → ` : ""}
            {day.destination || "Destination not set"}
          </h3>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted">
          <span className="chip border-line bg-ivory text-muted">
            {day.driveKm ? `${day.driveKm} km` : "Distance not set"}
          </span>
          <span className="chip border-line bg-ivory text-muted">
            {day.driveMinutes ? `${Math.floor(day.driveMinutes / 60)}h ${day.driveMinutes % 60}m` : "Duration not set"}
          </span>
        </div>
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-4">
        <form action={formAction} className="contents">
          <div className="md:col-span-1">
            <label className="label" htmlFor={`dest-${day.id}`}>
              Destination
            </label>
            <input className="input" id={`dest-${day.id}`} name="destination" defaultValue={day.destination ?? ""} />
          </div>
          <div className="md:col-span-1">
            <label className="label" htmlFor={`km-${day.id}`}>
              Distance (km)
            </label>
            <input
              className="input"
              id={`km-${day.id}`}
              name="driveKm"
              type="number"
              step="1"
              min={0}
              defaultValue={day.driveKm ?? ""}
              placeholder="Manual"
            />
          </div>
          <div className="md:col-span-1">
            <label className="label" htmlFor={`min-${day.id}`}>
              Drive time (minutes)
            </label>
            <input
              className="input"
              id={`min-${day.id}`}
              name="driveMinutes"
              type="number"
              step="1"
              min={0}
              defaultValue={day.driveMinutes ?? ""}
              placeholder="Manual"
            />
          </div>
          <div className="flex items-end md:col-span-1">
            <button type="submit" className="btn-outline w-full" disabled={pending}>
              {pending ? "Saving…" : "Save route"}
            </button>
          </div>
          <div className="md:col-span-4">
            <label className="label" htmlFor={`route-${day.id}`}>
              Route notes
            </label>
            <input
              className="input"
              id={`route-${day.id}`}
              name="routeDescription"
              defaultValue={day.routeDescription ?? ""}
              placeholder="e.g. Morning game drive en route, picnic lunch at the crater rim"
            />
          </div>
        </form>
        <div className="md:col-span-4">
          {mapsQuery ? (
            <a
              className="text-xs font-medium text-forest underline-offset-4 hover:underline"
              href={`https://www.google.com/maps/search/?api=1&query=${mapsQuery}`}
              target="_blank"
              rel="noreferrer"
            >
              Open this leg in Google Maps ↗
            </a>
          ) : null}
        </div>
      </div>

      <div className="mt-3">
        <FormMessage error={state.error} success={state.success} />
      </div>
      {!mapConfigured ? (
        <p className="mt-2 text-xs text-muted">
          Interactive map not configured — enter distances and drive times manually. Set{" "}
          <code className="rounded bg-sand px-1">GOOGLE_MAPS_API_KEY</code> server-side to enable routing data.
        </p>
      ) : null}
    </div>
  );
}

export function RouteTab({
  itineraryId,
  days,
  mapConfigured,
}: {
  itineraryId: string;
  days: DayDTO[];
  mapConfigured: boolean;
}) {
  return (
    <div className="space-y-4">
      <div className="card border-gold/30 bg-gold-pale/50 p-4 text-sm text-[#6B5328]">
        <strong className="font-semibold">Route planner.</strong> Destinations appear in itinerary order.
        Distances and drive times remain editable — we never fabricate travel times.
        {!mapConfigured ? " Without a map provider key, this tab works as a precise manual planner." : ""}
      </div>
      {days.length === 0 ? (
        <div className="card p-8 text-center text-sm text-muted">
          Add days in the Days tab to plan the route.
        </div>
      ) : (
        days.map((day, index) => (
          <RouteRow
            key={day.id}
            itineraryId={itineraryId}
            day={day}
            previousDestination={index > 0 ? days[index - 1].destination : null}
            mapConfigured={mapConfigured}
          />
        ))
      )}
    </div>
  );
}
