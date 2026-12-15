"use client";

import { useActionState, useState } from "react";
import clsx from "clsx";
import { FormMessage } from "@/components/ui";
import { LIBRARY_CATEGORIES, CATEGORY_LABELS } from "@/lib/constants";
import { formatDate, formatMoney } from "@/lib/format";
import {
  addActivity,
  addActivityFromLibrary,
  addDay,
  copyDayFromItinerary,
  deleteActivity,
  deleteDay,
  duplicateDay,
  moveDay,
  updateDay,
} from "@/app/(app)/itineraries/[id]/actions";
import type { ActionState } from "@/app/(app)/itineraries/[id]/actions";
import type { CopySourceDTO, DayDTO, LibraryItemDTO } from "./types";

const initial: ActionState = {};

function DayCard({
  itineraryId,
  day,
  libraryItems,
  currency,
}: {
  itineraryId: string;
  day: DayDTO;
  libraryItems: LibraryItemDTO[];
  currency: string;
}) {
  const [open, setOpen] = useState(day.dayNumber === 1);
  const [state, formAction, pending] = useActionState(updateDay.bind(null, itineraryId, day.id), initial);
  const [activityState, activityAction, activityPending] = useActionState(
    addActivity.bind(null, itineraryId, day.id),
    initial,
  );

  const meals = [
    day.breakfast ? "Breakfast" : null,
    day.lunch ? "Lunch" : null,
    day.dinner ? "Dinner" : null,
    day.packedLunch ? "Packed lunch" : null,
  ].filter(Boolean);

  return (
    <div className="card">
      <div className="flex flex-col gap-3 p-4 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex min-w-0 items-start gap-3 text-left sm:flex-1"
          aria-expanded={open}
        >
          <span className="mt-0.5 flex h-11 w-11 flex-none flex-col items-center justify-center rounded-xl border border-gold/40 bg-gold-pale/60">
            <span className="text-[9px] font-semibold uppercase tracking-wider text-[#7A5E33]">Day</span>
            <span className="font-display text-lg leading-none text-charcoal">{day.dayNumber}</span>
          </span>
          <span className="min-w-0">
            <span className="block truncate font-display text-lg text-charcoal">
              {day.title || <span className="text-muted">Untitled day</span>}
            </span>
            <span className="mt-0.5 block truncate text-xs text-muted">
              {formatDate(day.date)}
              {day.destination ? ` · ${day.destination}` : " · No destination"}
              {day.accommodation ? ` · ${day.accommodation}` : ""}
              {meals.length > 0 ? ` · ${meals.join(", ")}` : ""}
            </span>
          </span>
        </button>

        <div className="flex flex-wrap items-center gap-1 sm:flex-none">
          <form action={moveDay.bind(null, itineraryId, day.id, "up")}>
            <button type="submit" className="btn-outline btn-sm" aria-label={`Move day ${day.dayNumber} up`}>
              ↑
            </button>
          </form>
          <form action={moveDay.bind(null, itineraryId, day.id, "down")}>
            <button type="submit" className="btn-outline btn-sm" aria-label={`Move day ${day.dayNumber} down`}>
              ↓
            </button>
          </form>
          <form action={duplicateDay.bind(null, itineraryId, day.id)}>
            <button type="submit" className="btn-outline btn-sm" title="Duplicate day">
              Duplicate
            </button>
          </form>
          <form
            action={deleteDay.bind(null, itineraryId, day.id)}
            onSubmit={(event) => {
              if (!window.confirm(`Delete day ${day.dayNumber}? Days after it will be renumbered.`)) {
                event.preventDefault();
              }
            }}
          >
            <button type="submit" className="btn-danger btn-sm">
              Delete
            </button>
          </form>
          <button type="button" className="btn-ghost btn-sm" onClick={() => setOpen((v) => !v)}>
            {open ? "Close" : "Edit"}
          </button>
        </div>
      </div>

      {open ? (
        <div className="space-y-6 border-t border-line p-4 md:p-5">
          <form action={formAction}>
            <div className="grid gap-3 md:grid-cols-3">
              <div className="md:col-span-2">
                <label className="label">Day title</label>
                <input className="input" name="title" defaultValue={day.title} placeholder="e.g. Into the Serengeti" />
              </div>
              <div>
                <label className="label">Destination</label>
                <input className="input" name="destination" defaultValue={day.destination ?? ""} />
              </div>
              <div className="md:col-span-3">
                <label className="label">Route</label>
                <input
                  className="input"
                  name="routeDescription"
                  defaultValue={day.routeDescription ?? ""}
                  placeholder="Arusha → Tarangire, via Makuyuni gate"
                />
              </div>
              <div className="md:col-span-3">
                <label className="label">Daily description</label>
                <textarea className="input" name="description" rows={3} defaultValue={day.description ?? ""} />
              </div>

              <div>
                <label className="label">Start time</label>
                <input className="input" name="startTime" type="time" defaultValue={day.startTime ?? ""} />
              </div>
              <div>
                <label className="label">End time</label>
                <input className="input" name="endTime" type="time" defaultValue={day.endTime ?? ""} />
              </div>
              <div>
                <label className="label">Meal plan</label>
                <input className="input" name="mealPlan" defaultValue={day.mealPlan ?? ""} placeholder="Full board" />
              </div>

              <div>
                <label className="label">Accommodation</label>
                <input className="input" name="accommodation" defaultValue={day.accommodation ?? ""} />
              </div>
              <div>
                <label className="label">Room type</label>
                <input className="input" name="roomType" defaultValue={day.roomType ?? ""} placeholder="Twin / double" />
              </div>
              <div>
                <label className="label">Vehicle</label>
                <input className="input" name="vehicle" defaultValue={day.vehicle ?? ""} placeholder="4x4 Land Cruiser" />
              </div>

              <div>
                <label className="label">Guide / tour leader</label>
                <input className="input" name="guide" defaultValue={day.guide ?? ""} />
              </div>
              <div>
                <label className="label">Driving distance (km)</label>
                <input className="input" name="driveKm" type="number" min={0} step="1" defaultValue={day.driveKm ?? ""} />
              </div>
              <div>
                <label className="label">Driving duration (min)</label>
                <input
                  className="input"
                  name="driveMinutes"
                  type="number"
                  min={0}
                  step="1"
                  defaultValue={day.driveMinutes ?? ""}
                />
              </div>

              <div>
                <label className="label">Park visits</label>
                <input className="input" name="parkVisits" defaultValue={day.parkVisits ?? ""} />
              </div>
              <div>
                <label className="label">Optional activities</label>
                <input className="input" name="optionalActivities" defaultValue={day.optionalActivities ?? ""} />
              </div>
              <div>
                <label className="label">Images (one URL per line)</label>
                <textarea className="input" name="images" rows={3} defaultValue={day.images.join("\n")} placeholder="https://…" />
              </div>

              <div>
                <label className="label">Included services</label>
                <textarea className="input" name="includedServices" rows={2} defaultValue={day.includedServices ?? ""} />
              </div>
              <div>
                <label className="label">Excluded services</label>
                <textarea className="input" name="excludedServices" rows={2} defaultValue={day.excludedServices ?? ""} />
              </div>
              <div>
                <label className="label">Traveller notes</label>
                <textarea className="input" name="travelerNotes" rows={2} defaultValue={day.travelerNotes ?? ""} />
              </div>

              <div className="md:col-span-3">
                <span className="label">Meals included</span>
                <div className="flex flex-wrap gap-4 text-sm text-charcoal">
                  {[
                    { key: "breakfast", label: "Breakfast", checked: day.breakfast },
                    { key: "lunch", label: "Lunch", checked: day.lunch },
                    { key: "dinner", label: "Dinner", checked: day.dinner },
                    { key: "packedLunch", label: "Packed lunch", checked: day.packedLunch },
                  ].map((meal) => (
                    <label key={meal.key} className="flex items-center gap-2">
                      <input type="checkbox" name={meal.key} defaultChecked={meal.checked} className="h-4 w-4 rounded border-line text-forest focus:ring-forest" />
                      {meal.label}
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button type="submit" className="btn-primary btn-sm" disabled={pending}>
                {pending ? "Saving…" : "Save day"}
              </button>
              <FormMessage error={state.error} success={state.success} />
            </div>
          </form>

          <div className="rounded-xl border border-line bg-ivory/70 p-4">
            <h4 className="font-display text-base text-charcoal">Activities & experiences</h4>
            {day.activities.length === 0 ? (
              <p className="mt-2 text-sm text-muted">No activities yet for this day.</p>
            ) : (
              <ul className="mt-3 divide-y divide-line/70">
                {day.activities.map((activity) => (
                  <li key={activity.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-charcoal">
                        {activity.name}
                        {activity.optional ? <span className="chip ml-2 border-gold/40 bg-gold-pale text-[#7A5E33]">Optional</span> : null}
                      </p>
                      <p className="text-xs text-muted">
                        {[activity.time, activity.durationMinutes ? `${activity.durationMinutes} min` : null, activity.location]
                          .filter(Boolean)
                          .join(" · ") || "No timing set"}
                      </p>
                    </div>
                    <div className="flex flex-none items-center gap-3">
                      {activity.price !== null ? (
                        <span className="text-xs text-muted">
                          {formatMoney(activity.price, activity.currency ?? currency)}
                        </span>
                      ) : null}
                      <form action={deleteActivity.bind(null, itineraryId, activity.id)}>
                        <button type="submit" className="btn-ghost btn-sm text-red-700 hover:bg-red-50">
                          Remove
                        </button>
                      </form>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-4 grid gap-3 md:grid-cols-6">
              <form action={activityAction} className="contents">
                <div className="md:col-span-2">
                  <label className="label">Activity name</label>
                  <input className="input" name="name" placeholder="e.g. Balloon safari" required />
                </div>
                <div>
                  <label className="label">Category</label>
                  <select className="input" name="category" defaultValue="activity">
                    {LIBRARY_CATEGORIES.map((category) => (
                      <option key={category} value={category}>
                        {CATEGORY_LABELS[category]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Time</label>
                  <input className="input" name="time" type="time" />
                </div>
                <div>
                  <label className="label">Minutes</label>
                  <input className="input" name="durationMinutes" type="number" min={0} step="1" />
                </div>
                <div>
                  <label className="label">Price ({currency})</label>
                  <input className="input" name="price" type="number" min={0} step="0.01" />
                </div>
                <div className="md:col-span-2">
                  <label className="label">Location</label>
                  <input className="input" name="location" />
                </div>
                <div className="md:col-span-3">
                  <label className="label">Notes</label>
                  <input className="input" name="notes" />
                </div>
                <div className="flex items-end gap-3 md:col-span-1">
                  <label className="flex items-center gap-2 pb-2 text-xs text-charcoal">
                    <input type="checkbox" name="optional" className="h-4 w-4 rounded border-line text-forest focus:ring-forest" />
                    Optional
                  </label>
                </div>
                <div className="flex items-end md:col-span-6">
                  <button type="submit" className="btn-outline btn-sm" disabled={activityPending}>
                    {activityPending ? "Adding…" : "Add activity"}
                  </button>
                  <FormMessage error={activityState.error} success={activityState.success} />
                </div>
              </form>
            </div>

            {libraryItems.length > 0 ? (
              <form action={addActivityFromLibrary.bind(null, itineraryId, day.id)} className="mt-4 flex flex-col gap-2 border-t border-line pt-4 sm:flex-row sm:items-end">
                <div className="flex-1">
                  <label className="label">Add from your library</label>
                  <select className="input" name="libraryItemId" required defaultValue="">
                    <option value="" disabled>
                      Choose a saved experience…
                    </option>
                    {LIBRARY_CATEGORIES.map((category) => {
                      const items = libraryItems.filter((item) => item.category === category);
                      if (items.length === 0) return null;
                      return (
                        <optgroup key={category} label={CATEGORY_LABELS[category]}>
                          {items.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.name}
                              {item.price !== null ? ` · ${formatMoney(item.price, item.currency ?? currency)}` : ""}
                            </option>
                          ))}
                        </optgroup>
                      );
                    })}
                  </select>
                </div>
                <button type="submit" className="btn-outline btn-sm">
                  Add from library
                </button>
              </form>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function CopyDayForm({ itineraryId, copySources }: { itineraryId: string; copySources: CopySourceDTO[] }) {
  const [state, formAction, pending] = useActionState(copyDayFromItinerary.bind(null, itineraryId), initial);
  if (copySources.length === 0) return null;
  return (
    <form action={formAction} className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-end">
      <div className="flex-1">
        <label className="label">Copy a day from another itinerary</label>
        <select className="input" name="sourceDayId" defaultValue="" required>
          <option value="" disabled>
            Choose a day…
          </option>
          {copySources.map((source) => (
            <option key={source.id} value={source.id}>
              {source.label}
            </option>
          ))}
        </select>
      </div>
      <button type="submit" className="btn-outline" disabled={pending}>
        {pending ? "Copying…" : "Copy to end"}
      </button>
      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

export function DaysTab({
  itineraryId,
  days,
  libraryItems,
  copySources,
  currency,
}: {
  itineraryId: string;
  days: DayDTO[];
  libraryItems: LibraryItemDTO[];
  copySources: CopySourceDTO[];
  currency: string;
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          {days.length} day{days.length === 1 ? "" : "s"} · {Math.max(days.length - 1, 0)} night
          {days.length - 1 === 1 ? "" : "s"}
        </p>
        <form action={addDay.bind(null, itineraryId)}>
          <button type="submit" className="btn-primary btn-sm">
            + Add day
          </button>
        </form>
      </div>

      {days.length === 0 ? (
        <div className="card p-10 text-center text-sm text-muted">
          <p className="font-display text-lg text-charcoal">No days yet</p>
          <p className="mt-2">Add a day or adjust the trip dates to generate day cards.</p>
        </div>
      ) : (
        days.map((day) => (
          <DayCard key={day.id} itineraryId={itineraryId} day={day} libraryItems={libraryItems} currency={currency} />
        ))
      )}

      <div className="flex flex-wrap gap-3">
        <form action={addDay.bind(null, itineraryId)}>
          <button type="submit" className="btn-outline btn-sm">
            + Add another day
          </button>
        </form>
        <span className={clsx("text-xs text-muted", "self-center")}>
          Rest days, arrival and departure days are all just days — leave fields empty where not applicable.
        </span>
      </div>

      <CopyDayForm itineraryId={itineraryId} copySources={copySources} />
    </div>
  );
}
