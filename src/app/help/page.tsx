import type { Metadata } from "next";
import Link from "next/link";
import { PublicShell } from "@/components/public/public-shell";
import { getContactConfig, getPaymentMethods } from "@/lib/subscription/config";
import { pricingFaq } from "@/lib/subscription/content";
import { ArrowRightIcon, ChevronDownIcon, MailIcon, PhoneIcon } from "@/components/public/icons";

export const metadata: Metadata = {
  title: "Help Centre · Things To Do and Safaris Marketplace",
  description: "Guides and answers for tourism professionals using Things To Do and Safaris Marketplace — registration, plans, billing, verification and support.",
};

const GUIDE_LINKS = [
  {
    title: "Getting started",
    body: "Create your account, complete your profile, submit documents and choose a plan.",
    links: [
      { href: "/onboarding", label: "Start partner registration" },
      { href: "/pricing#how-it-works", label: "How it works — five steps" },
      { href: "/pricing#categories", label: "Plans by provider category" },
    ],
  },
  {
    title: "Plans & billing",
    body: "Compare allowances, understand annual billing and see when refunds apply.",
    links: [
      { href: "/pricing", label: "Plans & pricing" },
      { href: "/pricing#compare", label: "Compare plans in detail" },
      { href: "/policies/refund", label: "Refund policy" },
    ],
  },
  {
    title: "Verification & trust",
    body: "Which documents your category needs and how review works.",
    links: [
      { href: "/policies/verification", label: "Verification policy" },
      { href: "/policies/terms", label: "Terms of service" },
      { href: "/policies/privacy", label: "Privacy policy" },
    ],
  },
];

export default function HelpPage() {
  const paymentMethods = getPaymentMethods();
  const contact = getContactConfig();
  const faq = pricingFaq({
    card: paymentMethods.some((m) => m.id === "stripe"),
    bank: paymentMethods.some((m) => m.id === "bank_transfer"),
    contactEmail: contact.email,
  });

  return (
    <PublicShell>
      <div className="mx-auto max-w-7xl px-4 py-14 md:px-8 md:py-20">
        <div className="max-w-2xl">
          <p className="eyebrow-ink">Help centre</p>
          <h1 className="mt-3 font-display text-4xl leading-tight text-charcoal md:text-5xl">How can we help you grow?</h1>
          <p className="mt-4 text-[15px] leading-relaxed text-muted">
            Practical answers for partners — from opening your account to understanding a renewal, an invoice or a
            verification review.
          </p>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {GUIDE_LINKS.map((guide) => (
            <div key={guide.title} className="card flex flex-col p-6">
              <h2 className="font-display text-xl text-charcoal">{guide.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">{guide.body}</p>
              <ul className="mt-4 space-y-2 text-sm">
                {guide.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="inline-flex items-start gap-2 font-medium text-forest hover:underline underline-offset-4">
                      <ArrowRightIcon className="mt-0.5 h-3.5 w-3.5 flex-none" />
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-16 grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="eyebrow-ink">Common questions</p>
            <h2 className="mt-3 font-display text-3xl leading-tight text-charcoal">Answers before you ask.</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              The same questions partners ask most about registration, plans and payments.
            </p>
            <div className="card mt-6 p-5">
              <p className="font-display text-lg text-charcoal">Talk to our team</p>
              <ul className="mt-3 space-y-2 text-sm text-charcoal/80">
                {contact.email ? (
                  <li className="flex items-center gap-2">
                    <MailIcon className="h-4 w-4 flex-none text-forest" />
                    <a href={`mailto:${contact.email}`} className="link-quiet">
                      {contact.email}
                    </a>
                  </li>
                ) : null}
                {contact.phone ? (
                  <li className="flex items-center gap-2">
                    <PhoneIcon className="h-4 w-4 flex-none text-forest" />
                    <a href={`tel:${contact.phone.replace(/\s+/g, "")}`} className="link-quiet">
                      {contact.phone}
                    </a>
                  </li>
                ) : null}
                {contact.hours ? <li className="text-muted">{contact.hours}</li> : null}
                {!contact.email && !contact.phone ? (
                  <li className="text-muted">Send us a message and we will reply by email.</li>
                ) : null}
              </ul>
              <Link href="/contact" className="btn-primary mt-4 w-full">
                Contact our team
              </Link>
            </div>
          </div>

          <div className="space-y-3">
            {faq.map((item) => (
              <details key={item.id} className="faq-item card overflow-hidden">
                <summary className="flex cursor-pointer items-center justify-between gap-4 px-5 py-4">
                  <h3 className="font-display text-[17px] leading-snug text-charcoal">{item.question}</h3>
                  <ChevronDownIcon className="faq-chevron h-4 w-4 flex-none text-muted transition-transform" />
                </summary>
                <p className="border-t border-line/70 px-5 py-4 text-sm leading-relaxed text-charcoal/80">{item.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </PublicShell>
  );
}
