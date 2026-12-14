"use client";

import { useActionState } from "react";
import { FormMessage } from "@/components/ui";
import { CATEGORY_LABELS, CURRENCIES, LIBRARY_CATEGORIES } from "@/lib/constants";
import { createLibraryItem, updateLibraryItem } from "@/app/(app)/library/actions";
import type { LibraryState } from "@/app/(app)/library/actions";

const initial: LibraryState = {};

function Fields({
  item,
  defaultCurrency,
}: {
  item?: {
    name: string;
    category: string;
    description: string | null;
    location: string | null;
    imageUrl: string | null;
    durationMinutes: number | null;
    price: number | null;
    currency: string | null;
    supplierName: string | null;
    supplierContact: string | null;
    inclusions: string | null;
    notes: string | null;
    active: boolean;
  };
  defaultCurrency: string;
}) {
  return (
    <div className="grid gap-3 md:grid-cols-4">
      <div className="md:col-span-2">
        <label className="label">Name *</label>
        <input className="input" name="name" defaultValue={item?.name} required minLength={2} />
      </div>
      <div>
        <label className="label">Category</label>
        <select className="input" name="category" defaultValue={item?.category ?? "activity"}>
          {LIBRARY_CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {CATEGORY_LABELS[category]}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="label">Location</label>
        <input className="input" name="location" defaultValue={item?.location ?? ""} />
      </div>
      <div className="md:col-span-4">
        <label className="label">Description</label>
        <textarea className="input" name="description" rows={2} defaultValue={item?.description ?? ""} />
      </div>
      <div className="md:col-span-2">
        <label className="label">Image URL</label>
        <input className="input" name="imageUrl" type="url" defaultValue={item?.imageUrl ?? ""} placeholder="https://…" />
      </div>
      <div>
        <label className="label">Duration (minutes)</label>
        <input className="input" name="durationMinutes" type="number" min={0} step="1" defaultValue={item?.durationMinutes ?? ""} />
      </div>
      <label className="flex items-end gap-2 pb-2 text-xs">
        <input type="checkbox" name="active" defaultChecked={item?.active ?? true} className="h-4 w-4 rounded border-line text-forest focus:ring-forest" />
        Active
      </label>
      <div className="md:col-span-1">
        <label className="label">Suggested price</label>
        <input className="input" name="price" type="number" min={0} step="0.01" defaultValue={item?.price ?? ""} />
      </div>
      <div>
        <label className="label">Currency</label>
        <select className="input" name="currency" defaultValue={item?.currency ?? defaultCurrency}>
          {Object.keys(CURRENCIES).map((code) => (
            <option key={code} value={code}>
              {code}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="label">Supplier</label>
        <input className="input" name="supplierName" defaultValue={item?.supplierName ?? ""} />
      </div>
      <div>
        <label className="label">Supplier contact</label>
        <input className="input" name="supplierContact" defaultValue={item?.supplierContact ?? ""} />
      </div>
      <div className="md:col-span-2">
        <label className="label">Included services</label>
        <textarea className="input" name="inclusions" rows={2} defaultValue={item?.inclusions ?? ""} />
      </div>
      <div className="md:col-span-2">
        <label className="label">Operational notes</label>
        <textarea className="input" name="notes" rows={2} defaultValue={item?.notes ?? ""} />
      </div>
    </div>
  );
}

export function CreateLibraryItemForm({ defaultCurrency }: { defaultCurrency: string }) {
  const [state, formAction, pending] = useActionState(createLibraryItem, initial);
  return (
    <details className="card p-5">
      <summary className="cursor-pointer list-none font-display text-xl text-charcoal">
        + Add a library item
      </summary>
      <form action={formAction} className="mt-4">
        <Fields defaultCurrency={defaultCurrency} />
        <div className="mt-4 flex items-center gap-3">
          <button type="submit" className="btn-primary" disabled={pending}>
            {pending ? "Saving…" : "Add to library"}
          </button>
          <FormMessage error={state.error} success={state.success} />
        </div>
      </form>
    </details>
  );
}

export function LibraryItemEditor({
  item,
  defaultCurrency,
}: {
  item: {
    id: string;
    name: string;
    category: string;
    description: string | null;
    location: string | null;
    imageUrl: string | null;
    durationMinutes: number | null;
    price: number | null;
    currency: string | null;
    supplierName: string | null;
    supplierContact: string | null;
    inclusions: string | null;
    notes: string | null;
    active: boolean;
  };
  defaultCurrency: string;
}) {
  const [state, formAction, pending] = useActionState(updateLibraryItem.bind(null, item.id), initial);
  return (
    <form action={formAction} className="mt-3 rounded-xl border border-line bg-ivory/60 p-4">
      <Fields item={item} defaultCurrency={defaultCurrency} />
      <div className="mt-4 flex items-center gap-3">
        <button type="submit" className="btn-primary btn-sm" disabled={pending}>
          {pending ? "Saving…" : "Save item"}
        </button>
        <FormMessage error={state.error} success={state.success} />
      </div>
    </form>
  );
}
