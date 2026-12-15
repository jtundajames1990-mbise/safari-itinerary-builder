import type { Metadata } from "next";
import Link from "next/link";
import { PublicShell } from "@/components/public/public-shell";
import { ContactForm } from "@/components/public/contact-form";
import { getContactConfig } from "@/lib/subscription/config";
import { isProviderCategory } from "@/lib/subscription/catalog";
import { ClockIcon, MailIcon, PhoneIcon, ShieldIcon } from "@/components/public/icons";

export const metadata: Metadata = {
  title: "Contact Our Team · Things To Do and Safaris Marketplace",
  description: "Speak with the Things To Do and Safaris Marketplace team about partner plans, Enterprise arrangements, verification or your account.",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function ContactPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const plan = typeof sp.plan === "string" ? sp.plan.slice(0, 80) : "";
  const category = typeof sp.category === "string" && isProviderCategory(sp.category) ? sp.category : "";
  const contact = getContactConfig();

  return (
    <PublicShell>
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 md:px-8 md:py-20 lg:grid-cols-[0.88fr_1.12fr] lg:gap-14">
        <div>
          <p className="eyebrow-ink">Contact our team</p>
          <h1 className="mt-3 font-display text-4xl leading-tight text-charcoal md:text-[44px]">
            Let’s talk about your tourism business.
          </h1>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-muted">
            Questions about which plan fits, an Enterprise arrangement, verification documents or an existing order?
            Send a message and a member of our team will reply by email.
          </p>

          <ul className="mt-8 space-y-4 text-sm">
            {contact.email ? (
              <li className="flex items-start gap-3">
                <span className="mt-0.5 flex h-8 w-8 flex-none items-center justify-center rounded-full bg-forest-mist text-forest">
                  <MailIcon className="h-4 w-4" />
                </span>
                <span>
                  <span className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Email</span>
                  <a href={`mailto:${contact.email}`} className="link-quiet font-medium">
                    {contact.email}
                  </a>
                </span>
              </li>
            ) : null}
            {contact.phone ? (
              <li className="flex items-start gap-3">
                <span className="mt-0.5 flex h-8 w-8 flex-none items-center justify-center rounded-full bg-forest-mist text-forest">
                  <PhoneIcon className="h-4 w-4" />
                </span>
                <span>
                  <span className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Phone</span>
                  <a href={`tel:${contact.phone.replace(/\s+/g, "")}`} className="link-quiet font-medium">
                    {contact.phone}
                  </a>
                </span>
              </li>
            ) : null}
            {contact.hours ? (
              <li className="flex items-start gap-3">
                <span className="mt-0.5 flex h-8 w-8 flex-none items-center justify-center rounded-full bg-forest-mist text-forest">
                  <ClockIcon className="h-4 w-4" />
                </span>
                <span>
                  <span className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Hours</span>
                  <span className="font-medium text-charcoal">{contact.hours}</span>
                </span>
              </li>
            ) : null}
            {!contact.email && !contact.phone && !contact.hours ? (
              <li className="flex items-start gap-3">
                <span className="mt-0.5 flex h-8 w-8 flex-none items-center justify-center rounded-full bg-forest-mist text-forest">
                  <MailIcon className="h-4 w-4" />
                </span>
                <span className="text-muted">
                  Public phone and email details are being finalised — use the form and we will reply by email.
                </span>
              </li>
            ) : null}
          </ul>

          <div className="mt-8 rounded-2xl border border-line bg-white/70 p-5">
            <p className="flex items-center gap-2 text-sm font-medium text-charcoal">
              <ShieldIcon className="h-4 w-4 text-forest" />
              Enterprise &amp; multi-property groups
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">
              Tell us about your portfolio and we will prepare a tailored proposal with unlimited listings, a dedicated
              account manager and guided onboarding.
            </p>
            <div className="mt-3 flex flex-wrap gap-3 text-sm">
              <Link href="/pricing" className="link-quiet font-medium">
                Compare plans
              </Link>
              <Link href="/help" className="link-quiet font-medium">
                Help centre
              </Link>
            </div>
          </div>
        </div>

        <ContactForm defaultCategory={category} defaultPlan={plan} />
      </div>
    </PublicShell>
  );
}
