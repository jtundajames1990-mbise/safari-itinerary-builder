import Image from "next/image";
import type { ReactNode } from "react";
import type { ProposalSnapshot } from "@/lib/proposal";
import { formatDate, formatMoney } from "@/lib/format";

function initials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function Block({
  title,
  children,
  italic,
}: {
  title: string;
  children: ReactNode;
  italic?: boolean;
}) {
  return (
    <section className="border-t border-line/80 py-6">
      <h3 className="eyebrow mb-3">{title}</h3>
      <div className={italic ? "text-sm leading-relaxed text-muted" : "text-sm leading-relaxed text-charcoal"}>{children}</div>
    </section>
  );
}

export function ProposalView({
  snapshot,
  actions,
  banner,
  preview = false,
}: {
  snapshot: ProposalSnapshot;
  actions?: ReactNode;
  banner?: ReactNode;
  preview?: boolean;
}) {
  const { operator, pricing } = snapshot;
  const destinations = snapshot.itineraryDays.map((day) => day.destination).filter((d): d is string => Boolean(d));
  const totalKm = snapshot.itineraryDays.reduce((sum, day) => sum + (day.driveKm ?? 0), 0);
  const totalMinutes = snapshot.itineraryDays.reduce((sum, day) => sum + (day.driveMinutes ?? 0), 0);

  const policyBlocks: { title: string; body: string | null }[] = [
    { title: "Accommodation & meal plan", body: snapshot.accommodationSummary },
    { title: "Transport arrangements", body: snapshot.transportSummary },
    { title: "Park fees", body: snapshot.parkFeesNote },
    { title: "Booking conditions", body: snapshot.bookingConditions },
    { title: "Payment schedule", body: snapshot.paymentSchedule },
    { title: "Cancellation & refunds", body: snapshot.cancellationPolicy },
    { title: "Child policy", body: snapshot.childPolicy },
    { title: "Luggage guidance", body: snapshot.luggageGuidance },
    { title: "Clothing & equipment", body: snapshot.clothingEquipment },
    { title: "Health & preparation", body: snapshot.healthInfo },
    { title: "Important notes", body: snapshot.importantNotes },
    { title: "Emergency contact", body: snapshot.emergencyContact },
  ].filter((block) => block.body && block.body.trim().length > 0);

  return (
    <div className="bg-ivory">
      <article className="mx-auto max-w-5xl px-4 py-8 md:px-8 md:py-12">
        {banner}

        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {operator.logoUrl ? (
              <Image
                src={operator.logoUrl}
                alt={operator.name}
                width={48}
                height={48}
                unoptimized
                className="h-12 w-12 rounded-full border border-line object-cover"
              />
            ) : (
              <span
                className="flex h-12 w-12 items-center justify-center rounded-full font-display text-lg text-ivory"
                style={{ backgroundColor: operator.brandColor }}
              >
                {initials(operator.name)}
              </span>
            )}
            <div>
              <p className="font-display text-lg text-charcoal">{operator.name}</p>
              <p className="text-[11px] uppercase tracking-luxe text-muted">Proposal · {snapshot.reference}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 text-xs text-muted">
            {preview ? (
              <span className="chip border-gold/40 bg-gold-pale text-[#7A5E33]">Operator preview</span>
            ) : null}
            <span className="chip border-line bg-white text-muted">Version {snapshot.version}</span>
            <span className="chip border-line bg-white text-muted">Issued {formatDate(snapshot.issuedAt)}</span>
          </div>
        </div>

        <header className="relative overflow-hidden rounded-2xl">
          {snapshot.heroImageUrl ? (
            <div className="absolute inset-0">
              <Image src={snapshot.heroImageUrl} alt="" fill unoptimized className="object-cover" sizes="100vw" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0d1f18] via-[#0d1f18]/55 to-transparent" />
            </div>
          ) : (
            <div
              className="absolute inset-0"
              style={{
                background: `linear-gradient(140deg, ${operator.brandColor} 0%, #0d1f18 80%)`,
              }}
            />
          )}
          <div className="relative flex min-h-[22rem] flex-col justify-end p-6 md:min-h-[26rem] md:p-10">
            <p className="text-[11px] uppercase tracking-luxe text-gold-soft">
              {snapshot.country}
              {snapshot.regions.length > 0 ? ` · ${snapshot.regions.join(" · ")}` : ""}
            </p>
            <h1 className="mt-3 max-w-3xl font-display text-4xl leading-[1.08] text-ivory md:text-5xl">
              {snapshot.title}
            </h1>
            <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-ivory/85">
              <span>
                {formatDate(snapshot.startDate)} — {formatDate(snapshot.endDate)}
              </span>
              <span>
                {snapshot.days} days · {snapshot.nights} nights
              </span>
              <span>
                {snapshot.pricing.adults} adult{snapshot.pricing.adults === 1 ? "" : "s"}
                {snapshot.pricing.children > 0 ? ` · ${snapshot.pricing.children} child${snapshot.pricing.children === 1 ? "" : "ren"}` : ""}
              </span>
              <span className="capitalize">{snapshot.travelStyle} travel</span>
            </div>
          </div>
        </header>

        {snapshot.client ? (
          <p className="mt-4 text-sm text-muted">
            Prepared for <span className="font-medium text-charcoal">{snapshot.client.name}</span>
            {snapshot.client.email ? ` · ${snapshot.client.email}` : ""}
          </p>
        ) : null}

        <section className="mt-8 grid gap-8 md:grid-cols-[1fr_1.3fr]">
          <div>
            <h2 className="font-display text-2xl text-charcoal">Journey highlights</h2>
            {snapshot.highlights.length > 0 ? (
              <ul className="mt-4 space-y-2.5 text-sm text-charcoal">
                {snapshot.highlights.map((highlight) => (
                  <li key={highlight} className="flex items-start gap-3">
                    <span className="mt-2 h-1.5 w-1.5 flex-none rounded-full bg-gold" />
                    {highlight}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-sm text-muted">Highlights will appear here once destinations are planned.</p>
            )}
          </div>
          <div>
            <h2 className="font-display text-2xl text-charcoal">The journey</h2>
            <p className="mt-4 text-[15px] leading-relaxed text-charcoal/90">
              {snapshot.introduction ||
                "Your day-by-day programme is set out below, from arrival to farewell."}
            </p>
          </div>
        </section>

        <section className="mt-8 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-line bg-white p-5">
            <p className="text-[10px] uppercase tracking-luxe text-muted">Per traveller</p>
            <p className="mt-1 font-display text-2xl text-forest">
              {formatMoney(pricing.perTravelerSelling, pricing.currency)}
            </p>
            <p className="mt-1 text-[11px] text-muted">All travellers, shared basis</p>
          </div>
          <div className="rounded-xl border border-line bg-white p-5">
            <p className="text-[10px] uppercase tracking-luxe text-muted">Total for the party</p>
            <p className="mt-1 font-display text-2xl text-forest">
              {formatMoney(pricing.totalSelling, pricing.currency)}
            </p>
            <p className="mt-1 text-[11px] text-muted">Prices in {pricing.currency}</p>
          </div>
          <div className="rounded-xl border border-gold/40 bg-gold-pale/60 p-5">
            <p className="text-[10px] uppercase tracking-luxe text-[#7A5E33]">Deposit to confirm</p>
            <p className="mt-1 font-display text-2xl text-[#6B5328]">
              {formatMoney(pricing.depositAmount, pricing.currency)}
            </p>
            <p className="mt-1 text-[11px] text-[#7A5E33]/80">{pricing.depositPct}% of total</p>
          </div>
        </section>

        {actions ? <div className="mt-6">{actions}</div> : null}

        {destinations.length > 0 ? (
          <section className="mt-8 rounded-2xl border border-line bg-white p-6">
            <h2 className="font-display text-xl text-charcoal">Route at a glance</h2>
            <p className="mt-3 text-sm leading-relaxed text-charcoal/90">
              {destinations.join("  →  ")}
            </p>
            <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted">
              {totalKm > 0 ? <span>{Math.round(totalKm)} km overland</span> : null}
              {totalMinutes > 0 ? <span>{Math.round(totalMinutes / 60)} hours driving</span> : null}
              <span>{snapshot.days} days</span>
            </div>
          </section>
        ) : null}

        <section className="mt-10">
          <h2 className="font-display text-2xl text-charcoal">Day by day</h2>
          <ol className="mt-5 space-y-5">
            {snapshot.itineraryDays.map((day) => (
              <li key={day.dayNumber} className="relative rounded-xl border border-line bg-white p-5 md:p-6">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-luxe text-gold">
                      Day {day.dayNumber} {day.date ? `· ${formatDate(day.date)}` : ""}
                    </p>
                    <h3 className="mt-1 font-display text-xl text-charcoal">{day.title || "Programme"}</h3>
                    {day.destination ? <p className="mt-0.5 text-sm text-muted">{day.destination}</p> : null}
                  </div>
                  {day.driveKm || day.driveMinutes ? (
                    <span className="chip border-line bg-ivory text-muted">
                      {day.driveKm ? `${day.driveKm} km` : ""}
                      {day.driveKm && day.driveMinutes ? " · " : ""}
                      {day.driveMinutes ? `${Math.floor(day.driveMinutes / 60)}h ${day.driveMinutes % 60}m` : ""}
                    </span>
                  ) : null}
                </div>

                {day.routeDescription ? (
                  <p className="mt-2 text-xs uppercase tracking-[0.08em] text-muted">{day.routeDescription}</p>
                ) : null}
                {day.description ? (
                  <p className="mt-3 text-sm leading-relaxed text-charcoal/90">{day.description}</p>
                ) : null}

                {day.activities.length > 0 ? (
                  <ul className="mt-4 grid gap-2 text-sm text-charcoal sm:grid-cols-2">
                    {day.activities.map((activity, index) => (
                      <li key={`${activity.name}-${index}`} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 flex-none rounded-full bg-forest/60" />
                        <span>
                          {activity.time ? <span className="text-muted">{activity.time} · </span> : null}
                          {activity.name}
                          {activity.durationMinutes ? <span className="text-muted"> ({activity.durationMinutes} min)</span> : null}
                          {activity.optional ? <span className="chip ml-2 border-gold/40 bg-gold-pale text-[#7A5E33]">Optional</span> : null}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : null}

                <div className="mt-4 grid gap-2 border-t border-line/70 pt-4 text-xs text-muted sm:grid-cols-2 lg:grid-cols-4">
                  {day.accommodation ? (
                    <p>
                      <span className="block text-[10px] uppercase tracking-wider">Accommodation</span>
                      <span className="text-charcoal">{day.accommodation}</span>
                      {day.roomType ? ` · ${day.roomType}` : ""}
                    </p>
                  ) : (
                    <p>
                      <span className="block text-[10px] uppercase tracking-wider">Accommodation</span>
                      Not applicable
                    </p>
                  )}
                  <p>
                    <span className="block text-[10px] uppercase tracking-wider">Meals</span>
                    <span className="text-charcoal">{day.meals.length > 0 ? day.meals.join(", ") : day.mealPlan || "As arranged"}</span>
                  </p>
                  {day.vehicle ? (
                    <p>
                      <span className="block text-[10px] uppercase tracking-wider">Transport</span>
                      <span className="text-charcoal">{day.vehicle}</span>
                    </p>
                  ) : null}
                  {day.guide ? (
                    <p>
                      <span className="block text-[10px] uppercase tracking-wider">Guide</span>
                      <span className="text-charcoal">{day.guide}</span>
                    </p>
                  ) : null}
                </div>

                {day.images.length > 0 ? (
                  <div className="mt-4 grid grid-cols-3 gap-2">
                    {day.images.slice(0, 3).map((image) => (
                      <div key={image} className="relative aspect-[4/3] overflow-hidden rounded-lg">
                        <Image src={image} alt="" fill unoptimized className="object-cover" sizes="33vw" />
                      </div>
                    ))}
                  </div>
                ) : null}

                {day.travelerNotes ? (
                  <p className="mt-3 rounded-lg bg-ivory px-3 py-2 text-xs text-muted">{day.travelerNotes}</p>
                ) : null}
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-10 grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-line bg-white p-6">
            <h2 className="font-display text-xl text-charcoal">Included</h2>
            {snapshot.inclusions.length > 0 ? (
              <ul className="mt-3 space-y-2 text-sm text-charcoal">
                {snapshot.inclusions.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="mt-1 text-forest">✓</span>
                    {item}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-muted">Inclusions to be confirmed by your operator.</p>
            )}
          </div>
          <div className="rounded-2xl border border-line bg-white p-6">
            <h2 className="font-display text-xl text-charcoal">Not included</h2>
            {snapshot.exclusions.length > 0 ? (
              <ul className="mt-3 space-y-2 text-sm text-charcoal">
                {snapshot.exclusions.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="mt-1 text-muted">—</span>
                    {item}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-muted">Exclusions to be confirmed by your operator.</p>
            )}
          </div>
        </section>

        <section className="mt-8 rounded-2xl border border-line bg-white p-6">
          <h2 className="font-display text-xl text-charcoal">Price summary</h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between gap-4 border-b border-line/60 pb-2">
              <dt className="text-muted">Per traveller</dt>
              <dd className="font-medium">{formatMoney(pricing.perTravelerSelling, pricing.currency)}</dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-line/60 pb-2">
              <dt className="text-muted">
                Total ({pricing.adults} adults{pricing.children > 0 ? `, ${pricing.children} children` : ""})
              </dt>
              <dd className="font-medium">{formatMoney(pricing.totalSelling, pricing.currency)}</dd>
            </div>
            {pricing.discountAmount > 0 ? (
              <div className="flex justify-between gap-4 border-b border-line/60 pb-2">
                <dt className="text-muted">Discount applied</dt>
                <dd className="font-medium">− {formatMoney(pricing.discountAmount, pricing.currency)}</dd>
              </div>
            ) : null}
            {pricing.taxAmount > 0 ? (
              <div className="flex justify-between gap-4 border-b border-line/60 pb-2">
                <dt className="text-muted">
                  Tax ({pricing.taxRatePct}% {pricing.taxInclusive ? "included" : "added"})
                </dt>
                <dd className="font-medium">{formatMoney(pricing.taxAmount, pricing.currency)}</dd>
              </div>
            ) : null}
            <div className="flex justify-between gap-4 border-b border-line/60 pb-2">
              <dt className="text-muted">Deposit ({pricing.depositPct}%)</dt>
              <dd className="font-medium">{formatMoney(pricing.depositAmount, pricing.currency)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Balance</dt>
              <dd className="font-medium">{formatMoney(pricing.balance, pricing.currency)}</dd>
            </div>
          </dl>
          {pricing.optionalServices.length > 0 ? (
            <div className="mt-4 rounded-lg bg-ivory px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">Optional extras</p>
              <ul className="mt-2 space-y-1 text-sm">
                {pricing.optionalServices.map((extra) => (
                  <li key={extra.label} className="flex justify-between gap-4">
                    <span>{extra.label}</span>
                    <span className="font-medium">{formatMoney(extra.price, pricing.currency)}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <p className="mt-3 text-[11px] text-muted">
            Quotation valid as issued. Amounts shown in {pricing.currency}. Payment terms are set out in the booking
            conditions below.
          </p>
        </section>

        {policyBlocks.length > 0 ? (
          <section className="mt-8 rounded-2xl border border-line bg-white px-6 py-2">
            {policyBlocks.map((block) => (
              <Block key={block.title} title={block.title}>
                <p className="whitespace-pre-line">{block.body}</p>
              </Block>
            ))}
          </section>
        ) : null}

        <footer className="mt-10 border-t border-line/80 pt-6 text-xs text-muted">
          <p className="font-display text-lg text-charcoal">{operator.name}</p>
          <p className="mt-1">
            {[operator.address, operator.phone, operator.email, operator.website].filter(Boolean).join(" · ")}
          </p>
          <p className="mt-3">
            {snapshot.reference} · Version {snapshot.version} · Prepared with Things To Do and Safaris Marketplace
          </p>
        </footer>
      </article>
    </div>
  );
}
