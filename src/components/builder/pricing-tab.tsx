"use client";

import { useActionState, useMemo, useState } from "react";
import { FormMessage } from "@/components/ui";
import { BASIS_LABELS, BASIS_TYPES, CATEGORY_LABELS, COST_CATEGORIES } from "@/lib/constants";
import { formatMoney } from "@/lib/format";
import { computePricing } from "@/lib/pricing";
import type { CostCategory } from "@/lib/constants";
import {
  addCostItem,
  deleteCostItem,
  updateCostItem,
  updatePricingSettings,
} from "@/app/(app)/itineraries/[id]/actions";
import type { ActionState } from "@/app/(app)/itineraries/[id]/actions";
import type { CostItemDTO, PricingSettingsDTO } from "./types";

const initial: ActionState = {};

function CostItemEditor({ itineraryId, item }: { itineraryId: string; item: CostItemDTO }) {
  const [state, formAction, pending] = useActionState(updateCostItem.bind(null, itineraryId, item.id), initial);
  return (
    <form action={formAction} className="grid gap-2 rounded-lg border border-line bg-white p-3 md:grid-cols-8">
      <div className="md:col-span-2">
        <label className="label">Label</label>
        <input className="input" name="label" defaultValue={item.label} required />
      </div>
      <div>
        <label className="label">Category</label>
        <select className="input" name="category" defaultValue={item.category}>
          {COST_CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {CATEGORY_LABELS[category]}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="label">Basis</label>
        <select className="input" name="basis" defaultValue={item.basis}>
          {BASIS_TYPES.map((basis) => (
            <option key={basis} value={basis}>
              {BASIS_LABELS[basis]}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="label">Unit price</label>
        <input className="input" name="unitPrice" type="number" min={0} step="0.01" defaultValue={item.unitPrice} />
      </div>
      <div>
        <label className="label">Qty</label>
        <input className="input" name="quantity" type="number" min={0} step="0.01" defaultValue={item.quantity ?? ""} />
      </div>
      <div>
        <label className="label">Nights</label>
        <input className="input" name="nights" type="number" min={0} step="1" defaultValue={item.nights ?? ""} />
      </div>
      <div>
        <label className="label">Days</label>
        <input className="input" name="days" type="number" min={0} step="1" defaultValue={item.days ?? ""} />
      </div>
      <div className="md:col-span-4">
        <label className="label">Notes</label>
        <input className="input" name="notes" defaultValue={item.notes ?? ""} />
      </div>
      <label className="flex items-center gap-2 text-xs md:col-span-2 md:pt-5">
        <input type="checkbox" name="optional" defaultChecked={item.optional} className="h-4 w-4 rounded border-line text-forest focus:ring-forest" />
        Optional extra
      </label>
      <div className="flex items-center gap-2 md:col-span-2 md:justify-end">
        <button type="submit" className="btn-primary btn-sm" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </button>
      </div>
      <div className="md:col-span-8">
        <FormMessage error={state.error} success={state.success} />
      </div>
    </form>
  );
}

function NumInput({
  label,
  value,
  onChange,
  step = "1",
  suffix,
  hint,
}: {
  label: string;
  value: number | "";
  onChange: (value: number) => void;
  step?: string;
  suffix?: string;
  hint?: string;
}) {
  return (
    <div>
      <label className="label">
        {label}
        {suffix ? ` (${suffix})` : ""}
      </label>
      <input
        className="input"
        type="number"
        min={0}
        step={step}
        value={value === "" ? "" : value}
        onChange={(event) => onChange(event.target.value === "" ? 0 : Number(event.target.value))}
      />
      {hint ? <p className="hint">{hint}</p> : null}
    </div>
  );
}

export function PricingTab({
  itineraryId,
  currency,
  adults,
  childCount,
  tripDays,
  tripNights,
  items,
  settings,
}: {
  itineraryId: string;
  currency: string;
  adults: number;
  childCount: number;
  tripDays: number;
  tripNights: number;
  items: CostItemDTO[];
  settings: PricingSettingsDTO;
}) {
  const [state, formAction, pending] = useActionState(updatePricingSettings.bind(null, itineraryId), initial);
  const [addState, addAction, addPending] = useActionState(addCostItem.bind(null, itineraryId), initial);

  const [markupPct, setMarkupPct] = useState(settings.markupPct);
  const [taxRatePct, setTaxRatePct] = useState(settings.taxRatePct);
  const [taxInclusive, setTaxInclusive] = useState(settings.taxInclusive);
  const [depositPct, setDepositPct] = useState(settings.depositPct);
  const [discountType, setDiscountType] = useState(settings.discountType || "PERCENT");
  const [discountValue, setDiscountValue] = useState(settings.discountValue);
  const [feeRatePct, setFeeRatePct] = useState(settings.feeRatePct);
  const [fixedFee, setFixedFee] = useState(settings.fixedFee);
  const [perPersonFee, setPerPersonFee] = useState(settings.perPersonFee);
  const [singleSupplement, setSingleSupplement] = useState(settings.singleSupplement);
  const [singleTravelers, setSingleTravelers] = useState(settings.singleTravelers);
  const [overrideTotal, setOverrideTotal] = useState<number | null>(settings.overrideTotal);
  const [overrideReason, setOverrideReason] = useState(settings.overrideReason);

  const pricing = useMemo(
    () =>
      computePricing(
        {
          currency,
          adults,
          children: childCount,
          tripDays,
          tripNights,
          markupPct,
          taxRatePct,
          taxInclusive,
          depositPct,
          discount: discountValue > 0 ? { type: discountType === "FIXED" ? "fixed" : "percent", value: discountValue } : null,
          feeRatePct,
          fixedFee,
          perPersonFee,
          singleSupplement,
          singleTravelers,
          override:
            overrideTotal !== null && overrideReason.trim().length > 0
              ? { amount: overrideTotal, reason: overrideReason }
              : null,
        },
        items.map((item) => ({
          id: item.id,
          label: item.label,
          category: item.category,
          basis: item.basis,
          unitPrice: item.unitPrice,
          quantity: item.quantity,
          nights: item.nights,
          days: item.days,
          optional: item.optional,
        })),
      ),
    [
      currency,
      adults,
      childCount,
      tripDays,
      tripNights,
      markupPct,
      taxRatePct,
      taxInclusive,
      depositPct,
      discountType,
      discountValue,
      feeRatePct,
      fixedFee,
      perPersonFee,
      singleSupplement,
      singleTravelers,
      overrideTotal,
      overrideReason,
      items,
    ],
  );

  return (
    <div className="grid gap-6 xl:grid-cols-[1.65fr_1fr]">
      <div className="space-y-6">
        <section className="card p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-xl text-charcoal">Cost breakdown</h2>
              <p className="mt-1 text-sm text-muted">Internal supplier costs — never shown to clients.</p>
            </div>
            <span className="chip border-line bg-ivory text-muted">{items.length} items</span>
          </div>

          {items.length === 0 ? (
            <p className="py-4 text-sm text-muted">No cost items yet. Add accommodation, park fees, vehicles and guides below.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="table-base min-w-[640px]">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Basis</th>
                    <th className="text-right">Units</th>
                    <th className="text-right">Unit price</th>
                    <th className="text-right">Cost</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {pricing.lines.concat(pricing.optionalLines).map((line) => {
                    const source = items.find((item) => item.id === line.id);
                    return (
                      <tr key={line.id}>
                        <td>
                          <p className="font-medium text-charcoal">{line.label}</p>
                          <p className="text-xs text-muted">
                            {CATEGORY_LABELS[line.category] ?? line.category}
                            {line.optional ? " · Optional" : ""}
                          </p>
                        </td>
                        <td className="text-xs text-muted">{BASIS_LABELS[line.basis] ?? line.basis}</td>
                        <td className="text-right text-sm">{line.units}</td>
                        <td className="text-right text-sm">{formatMoney(line.unitPrice, currency)}</td>
                        <td className="text-right text-sm font-medium">{formatMoney(line.cost, currency)}</td>
                        <td>
                          <div className="flex items-center justify-end gap-1">
                            {source ? (
                              <details className="relative">
                                <summary className="btn-ghost btn-sm cursor-pointer list-none">Edit</summary>
                                <div className="absolute right-0 z-20 mt-2 w-[640px] max-w-[80vw] rounded-xl border border-line bg-white p-2 shadow-lift">
                                  <CostItemEditor itineraryId={itineraryId} item={source} />
                                </div>
                              </details>
                            ) : null}
                            <form action={deleteCostItem.bind(null, itineraryId, line.id)}>
                              <button type="submit" className="btn-ghost btn-sm text-red-700 hover:bg-red-50">
                                Delete
                              </button>
                            </form>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="card p-5">
          <h2 className="font-display text-xl text-charcoal">Add cost item</h2>
          <p className="mt-1 text-sm text-muted">
            Quantities: rooms (per room/night), vehicles (per vehicle/day) or participants (per activity / custom).
            Leave quantity, nights or days empty to inherit trip totals.
          </p>
          <form action={addAction} className="mt-4 grid gap-3 md:grid-cols-4">
            <div className="md:col-span-2">
              <label className="label">Label *</label>
              <input className="input" name="label" placeholder="e.g. Seronera lodge — 3 nights" required />
            </div>
            <div>
              <label className="label">Category</label>
              <select className="input" name="category" defaultValue="ACCOMMODATION">
                {COST_CATEGORIES.map((category: CostCategory) => (
                  <option key={category} value={category}>
                    {CATEGORY_LABELS[category]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Basis</label>
              <select className="input" name="basis" defaultValue="PER_GROUP">
                {BASIS_TYPES.map((basis) => (
                  <option key={basis} value={basis}>
                    {BASIS_LABELS[basis]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Unit price</label>
              <input className="input" name="unitPrice" type="number" min={0} step="0.01" required />
            </div>
            <div>
              <label className="label">Quantity</label>
              <input className="input" name="quantity" type="number" min={0} step="0.01" placeholder="optional" />
            </div>
            <div>
              <label className="label">Nights</label>
              <input className="input" name="nights" type="number" min={0} step="1" placeholder="optional" />
            </div>
            <div>
              <label className="label">Days</label>
              <input className="input" name="days" type="number" min={0} step="1" placeholder="optional" />
            </div>
            <div className="md:col-span-2">
              <label className="label">Notes</label>
              <input className="input" name="notes" placeholder="Supplier, reference or assumptions" />
            </div>
            <label className="flex items-center gap-2 text-xs md:col-span-1 md:pt-5">
              <input type="checkbox" name="optional" className="h-4 w-4 rounded border-line text-forest focus:ring-forest" />
              Optional add-on
            </label>
            <div className="flex items-end md:col-span-1">
              <button type="submit" className="btn-outline w-full" disabled={addPending}>
                {addPending ? "Adding…" : "Add item"}
              </button>
            </div>
            <div className="md:col-span-4">
              <FormMessage error={addState.error} success={addState.success} />
            </div>
          </form>
        </section>

        <section className="card p-5">
          <h2 className="font-display text-xl text-charcoal">Pricing rules</h2>
          <p className="mt-1 text-sm text-muted">
            Markup applies to cost; margin is derived. No tax rate is assumed — set yours, or leave at zero.
          </p>
          <form action={formAction} className="mt-4 space-y-5">
            <div className="grid gap-3 md:grid-cols-3">
              <NumInput label="Markup" value={markupPct} onChange={setMarkupPct} suffix="%" step="0.1" hint="Selling = cost × (1 + markup)" />
              <div>
                <label className="label">Discount type</label>
                <select
                  className="input"
                  name="discountType"
                  value={discountType}
                  onChange={(event) => setDiscountType(event.target.value)}
                >
                  <option value="PERCENT">Percentage</option>
                  <option value="FIXED">Fixed amount</option>
                </select>
              </div>
              <NumInput label="Discount" value={discountValue} onChange={setDiscountValue} step="0.01" hint="Applied to selling price" />
              <NumInput label="Tax rate" value={taxRatePct} onChange={setTaxRatePct} suffix="%" step="0.1" />
              <label className="flex items-end gap-2 pb-2 text-xs text-charcoal md:col-span-1">
                <input
                  type="checkbox"
                  name="taxInclusive"
                  checked={taxInclusive}
                  onChange={(event) => setTaxInclusive(event.target.checked)}
                  className="h-4 w-4 rounded border-line text-forest focus:ring-forest"
                />
                Prices include tax
              </label>
              <NumInput label="Deposit" value={depositPct} onChange={setDepositPct} suffix="%" step="1" />
            </div>

            <div className="grid gap-3 md:grid-cols-4">
              <NumInput label="Percentage fee" value={feeRatePct} onChange={setFeeRatePct} suffix="%" step="0.1" />
              <NumInput label="Fixed fee" value={fixedFee} onChange={setFixedFee} step="0.01" />
              <NumInput label="Per-person fee" value={perPersonFee} onChange={setPerPersonFee} step="0.01" />
              <NumInput label="Single supplement" value={singleSupplement} onChange={setSingleSupplement} step="0.01" />
              <NumInput label="Single travellers" value={singleTravelers} onChange={setSingleTravelers} step="1" />
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
              <p className="text-sm font-medium text-amber-900">Authorized price override</p>
              <p className="mt-1 text-xs text-amber-800">
                Replaces the pre-tax selling price. A reason is mandatory and recorded in the audit trail.
              </p>
              <div className="mt-3 grid gap-3 md:grid-cols-3">
                <div>
                  <label className="label">Override total ({currency})</label>
                  <input
                    className="input"
                    name="overrideTotal"
                    type="number"
                    min={0}
                    step="0.01"
                    value={overrideTotal ?? ""}
                    onChange={(event) => setOverrideTotal(event.target.value === "" ? null : Number(event.target.value))}
                    placeholder="Leave empty to disable"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="label">Reason *</label>
                  <input
                    className="input"
                    name="overrideReason"
                    value={overrideReason}
                    onChange={(event) => setOverrideReason(event.target.value)}
                    placeholder="e.g. Negotiated rate agreed with repeat client"
                  />
                </div>
              </div>
              {overrideTotal !== null && !overrideReason.trim() ? (
                <p className="mt-2 text-xs font-medium text-amber-900">
                  Override will be ignored until a reason is provided.
                </p>
              ) : null}
            </div>

            <input type="hidden" name="markupPct" value={markupPct} />
            <input type="hidden" name="taxRatePct" value={taxRatePct} />
            <input type="hidden" name="depositPct" value={depositPct} />
            <input type="hidden" name="discountValue" value={discountValue} />
            <input type="hidden" name="feeRatePct" value={feeRatePct} />
            <input type="hidden" name="fixedFee" value={fixedFee} />
            <input type="hidden" name="perPersonFee" value={perPersonFee} />
            <input type="hidden" name="singleSupplement" value={singleSupplement} />
            <input type="hidden" name="singleTravelers" value={singleTravelers} />

            <div className="flex items-center gap-3">
              <button type="submit" className="btn-primary" disabled={pending}>
                {pending ? "Saving…" : "Save pricing rules"}
              </button>
              <FormMessage error={state.error} success={state.success} />
            </div>
          </form>
        </section>
      </div>

      <aside className="space-y-4 xl:sticky xl:top-6 xl:self-start">
        <div className="card overflow-hidden">
          <div className="bg-forest px-5 py-4 text-ivory">
            <p className="text-[10px] uppercase tracking-luxe text-gold-soft">Selling price</p>
            <p className="mt-1 font-display text-3xl">{formatMoney(pricing.totalSelling, currency)}</p>
            <p className="mt-1 text-xs text-ivory/60">
              {formatMoney(pricing.perTravelerSelling, currency)} per traveller · {pricing.travelers} travelling
            </p>
          </div>
          <div className="space-y-1.5 p-5 text-sm">
            <Row label="Total cost" value={formatMoney(pricing.totalCost, currency)} />
            <Row label="Cost per traveller" value={formatMoney(pricing.perTravelerCost, currency)} />
            <Row label="Base selling (after markup)" value={formatMoney(pricing.baseSelling, currency)} />
            {pricing.discountAmount > 0 ? <Row label="Discount" value={`− ${formatMoney(pricing.discountAmount, currency)}`} /> : null}
            {pricing.fees.total > 0 ? <Row label="Fees" value={formatMoney(pricing.fees.total, currency)} /> : null}
            {pricing.supplements > 0 ? <Row label="Single supplements" value={formatMoney(pricing.supplements, currency)} /> : null}
            <Row
              label={pricing.taxInclusive ? `Tax (${pricing.taxRatePct}% incl.)` : `Tax (${pricing.taxRatePct}% excl.)`}
              value={formatMoney(pricing.taxAmount, currency)}
            />
            <Row label="Deposit" value={formatMoney(pricing.depositAmount, currency)} />
            <Row label="Balance" value={formatMoney(pricing.balance, currency)} />
            {pricing.optionalCost > 0 ? (
              <Row label="Optional extras (cost)" value={formatMoney(pricing.optionalCost, currency)} />
            ) : null}
          </div>
          <div className="border-t border-line bg-ivory px-5 py-4 text-sm">
            <div className="flex items-baseline justify-between">
              <span className="text-muted">Gross profit</span>
              <span className="font-display text-xl text-forest">{formatMoney(pricing.grossProfit, currency)}</span>
            </div>
            <div className="mt-1 flex items-baseline justify-between text-xs text-muted">
              <span>Margin</span>
              <span>
                {pricing.marginPct}% margin · {pricing.effectiveMarkupPct}% realised markup
              </span>
            </div>
            {pricing.overrideApplied ? (
              <p className="mt-2 rounded-md bg-amber-100 px-2 py-1 text-xs text-amber-900">
                Selling price overridden — reason recorded.
              </p>
            ) : null}
          </div>
        </div>
        <p className="px-1 text-xs leading-relaxed text-muted">
          The client proposal shows only the selling summary above (per traveller, total, deposit and balance).
          Supplier costs, fees and margins stay internal.
        </p>
        <div className="card p-4 text-xs text-muted">
          <p className="font-medium text-charcoal">Tax & rounding</p>
          <p className="mt-1">
            Tax-exclusive: tax is added on top. Tax-inclusive: tax is extracted from the quoted amount. Rounding
            follows {currency} conventions ({pricing.decimals} decimal places).
          </p>
        </div>
      </aside>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-line/50 py-1 text-xs last:border-b-0">
      <span className="text-muted">{label}</span>
      <span className="font-medium text-charcoal">{value}</span>
    </div>
  );
}
