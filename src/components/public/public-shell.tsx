import Link from "next/link";
import type { ReactNode } from "react";
import { getContactConfig } from "@/lib/subscription/config";

function Brand({ inverted = false }: { inverted?: boolean }) {
  return (
    <span className="flex items-center gap-3">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/things-to-do-and-safaris.png" alt="" className="h-9 w-9 flex-none" width={36} height={36} />
      <span className="leading-none">
        <span className={`block font-display text-[15px] leading-tight ${inverted ? "text-ivory" : "text-forest-deep"}`}>
          Things To Do and Safaris
        </span>
        <span className={`mt-1 block text-[8px] uppercase tracking-luxe ${inverted ? "text-gold-soft" : "text-[#7A5E33]"}`}>
          Marketplace
        </span>
      </span>
    </span>
  );
}

const PRIMARY_LINKS = [
  { href: "/pricing", label: "Pricing" },
  { href: "/pricing#categories", label: "Categories" },
  { href: "/pricing#how-it-works", label: "How it works" },
  { href: "/pricing#faq", label: "FAQ" },
  { href: "/help", label: "Help centre" },
];

export function PublicShell({
  children,
  signedIn = false,
  hideCta = false,
}: {
  children: ReactNode;
  signedIn?: boolean;
  /** Contact page hides the primary partner CTA so the enquiry form stays the focus. */
  hideCta?: boolean;
}) {
  const contact = getContactConfig();
  const partnerCta = signedIn ? "/dashboard" : "/onboarding";
  const partnerLabel = signedIn ? "Go to dashboard" : "Become a Partner";

  return (
    <div className="flex min-h-screen flex-col bg-ivory">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-forest focus:px-4 focus:py-2 focus:text-sm focus:text-ivory"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-40 border-b border-line/70 bg-ivory/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 md:px-8">
          <Link href="/pricing" aria-label="Things To Do and Safaris Marketplace — pricing" className="flex-none">
            <Brand />
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-7 text-[13.5px] font-medium text-charcoal/75 lg:flex">
            {PRIMARY_LINKS.map((item) => (
              <Link key={item.href} href={item.href} className="transition-colors hover:text-forest">
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="hidden items-center gap-2 md:flex">
            {hideCta && !signedIn ? (
              <Link href="/login" className="btn-ghost btn-sm">
                Sign in
              </Link>
            ) : null}
            {hideCta && signedIn ? (
              <Link href="/dashboard" className="btn-outline btn-sm">
                Go to dashboard
              </Link>
            ) : null}
            {!hideCta && !signedIn ? (
              <Link href="/login" className="btn-ghost btn-sm">
                Sign in
              </Link>
            ) : null}
            {!hideCta ? (
              <Link href={partnerCta} className="btn-primary btn-sm">
                {partnerLabel}
              </Link>
            ) : null}
          </div>

          <details className="relative md:hidden">
            <summary className="btn-outline btn-sm cursor-pointer list-none">Menu</summary>
            <div className="absolute right-0 top-11 w-64 rounded-xl border border-line bg-white p-2 shadow-lift">
              <nav aria-label="Mobile" className="space-y-0.5">
                {PRIMARY_LINKS.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="block rounded-lg px-3 py-2.5 text-sm text-charcoal hover:bg-forest-mist hover:text-forest"
                  >
                    {item.label}
                  </Link>
                ))}
                <Link href="/contact" className="block rounded-lg px-3 py-2.5 text-sm text-charcoal hover:bg-forest-mist hover:text-forest">
                  Contact our team
                </Link>
              </nav>
              <div className="mt-2 space-y-2 border-t border-line px-1 pt-3">
                {signedIn ? (
                  <Link href="/dashboard" className="btn-primary btn-sm w-full">
                    Go to dashboard
                  </Link>
                ) : (
                  <>
                    <Link href="/login" className="btn-outline btn-sm w-full">
                      Sign in
                    </Link>
                    {!hideCta ? (
                      <Link href="/onboarding" className="btn-primary btn-sm w-full">
                        Become a Partner
                      </Link>
                    ) : null}
                  </>
                )}
              </div>
            </div>
          </details>
        </div>
      </header>

      <main id="main" className="flex-1">
        {children}
      </main>

      <footer className="bg-forest-deep text-ivory">
        <div className="mx-auto max-w-7xl px-4 py-14 md:px-8 md:py-16">
          <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1.1fr]">
            <div>
              <Brand inverted />
              <p className="mt-4 max-w-xs text-sm leading-relaxed text-ivory/65">
                A Tanzania-first marketplace for tourism professionals — professional profiles, service discovery,
                enquiries and itinerary tools in one workspace.
              </p>
              <p className="mt-4 text-[11px] uppercase tracking-luxe text-gold-soft">Tanzania · East Africa</p>
            </div>

            <FooterCol
              title="Plans"
              links={[
                { href: "/pricing", label: "Pricing" },
                { href: "/pricing#compare", label: "Compare plans" },
                { href: "/pricing#categories", label: "Category plans" },
                { href: "/pricing#how-it-works", label: "How it works" },
                { href: "/pricing#faq", label: "FAQ" },
              ]}
            />
            <FooterCol
              title="Partners"
              links={[
                { href: "/onboarding", label: "Partner registration" },
                { href: "/policies/verification", label: "Verification policy" },
                { href: "/help", label: "Help centre" },
                { href: "/contact", label: "Contact our team" },
              ]}
            />
            <FooterCol
              title="Legal"
              links={[
                { href: "/policies/terms", label: "Terms of service" },
                { href: "/policies/privacy", label: "Privacy policy" },
                { href: "/policies/refund", label: "Refund policy" },
              ]}
            />

            <div>
              <p className="text-[11px] font-semibold uppercase tracking-luxe text-gold-soft">Contact</p>
              <ul className="mt-4 space-y-2.5 text-sm text-ivory/70">
                {contact.email ? (
                  <li>
                    <a href={`mailto:${contact.email}`} className="hover:text-ivory">
                      {contact.email}
                    </a>
                  </li>
                ) : null}
                {contact.phone ? (
                  <li>
                    <a href={`tel:${contact.phone.replace(/\s+/g, "")}`} className="hover:text-ivory">
                      {contact.phone}
                    </a>
                  </li>
                ) : null}
                {contact.hours ? <li>{contact.hours}</li> : null}
                <li>
                  <Link href="/contact" className="text-gold-soft underline decoration-gold-soft/40 underline-offset-4 hover:decoration-gold-soft">
                    Send us a message
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-12 flex flex-col gap-2 border-t border-ivory/10 pt-6 text-xs text-ivory/45 sm:flex-row sm:items-center sm:justify-between">
            <p>© {new Date().getFullYear()} Things To Do and Safaris Marketplace. All rights reserved.</p>
            <p>Subscriptions are prepaid for the period chosen and do not renew automatically.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

function FooterCol({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-luxe text-gold-soft">{title}</p>
      <ul className="mt-4 space-y-2.5 text-sm text-ivory/70">
        {links.map((link) => (
          <li key={link.href}>
            <Link href={link.href} className="transition-colors hover:text-ivory">
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
