import type { ReactNode } from "react";

function BrandMark({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <svg width="34" height="34" viewBox="0 0 34 34" fill="none" aria-hidden="true">
        <circle cx="17" cy="17" r="15.5" stroke="#B08D57" strokeWidth="1" />
        <circle cx="17" cy="17" r="5" fill="#B08D57" />
        <path d="M17 1.5v6M17 26.5v6M1.5 17h6M26.5 17h6" stroke="#B08D57" strokeWidth="1" strokeLinecap="round" />
      </svg>
      <div className="leading-none">
        <p className="font-display text-lg text-ivory">Safari Atelier</p>
        <p className="mt-1 text-[10px] uppercase tracking-luxe text-gold-soft">Itinerary Studio</p>
      </div>
    </div>
  );
}

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[46%_54%]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-forest p-12 text-ivory lg:flex">
        <div
          className="pointer-events-none absolute -right-40 -top-40 h-[480px] w-[480px] rounded-full border border-gold/20"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-52 -left-24 h-[520px] w-[520px] rounded-full border border-gold/10"
          aria-hidden="true"
        />
        <BrandMark />
        <div className="relative max-w-md">
          <p className="mb-4 text-[11px] uppercase tracking-luxe text-gold-soft">
            For Things To Do &amp; Safaris
          </p>
          <h1 className="font-display text-4xl leading-[1.15]">
            Itineraries that read like the journey feels.
          </h1>
          <p className="mt-5 text-sm leading-relaxed text-ivory/70">
            Build multi-day safaris, price them precisely, send branded proposals, and turn
            approvals into confirmed bookings — all in one refined workspace.
          </p>
          <ul className="mt-8 space-y-3 text-sm text-ivory/80">
            {[
              "Day-by-day builder with reusable supplier library",
              "Margin-aware pricing with tax and deposit rules",
              "Client proposals with secure approval links",
              "Professional PDFs for every stage of the sale",
            ].map((line) => (
              <li key={line} className="flex items-start gap-3">
                <span className="mt-1.5 h-1.5 w-1.5 flex-none rounded-full bg-gold" />
                {line}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-ivory/40">
          A private workspace for tour operators. Crafted for East African journeys.
        </p>
      </aside>
      <main className="flex items-center justify-center bg-ivory px-6 py-14">{children}</main>
    </div>
  );
}
