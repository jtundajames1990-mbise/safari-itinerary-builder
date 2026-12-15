import type { ReactNode } from "react";

export interface LegalSection {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
}

export function LegalPage({
  eyebrow,
  title,
  intro,
  updated = "15 December 2026",
  sections,
  children,
}: {
  eyebrow: string;
  title: string;
  intro: string;
  updated?: string;
  sections: LegalSection[];
  children?: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 md:px-8 md:py-20">
      <p className="eyebrow-ink">{eyebrow}</p>
      <h1 className="mt-3 font-display text-4xl leading-tight text-charcoal md:text-5xl">{title}</h1>
      <p className="mt-4 text-[15px] leading-relaxed text-muted">{intro}</p>
      <p className="mt-2 text-xs text-muted">Last updated: {updated}</p>

      <div className="mt-10 space-y-9">
        {sections.map((section, index) => (
          <section key={section.heading}>
            <h2 className="font-display text-2xl text-charcoal">
              {index + 1}. {section.heading}
            </h2>
            {section.paragraphs?.map((paragraph) => (
              <p key={paragraph} className="mt-3 text-[14.5px] leading-relaxed text-charcoal/80">
                {paragraph}
              </p>
            ))}
            {section.bullets ? (
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[14.5px] leading-relaxed text-charcoal/80">
                {section.bullets.map((bullet) => (
                  <li key={bullet}>{bullet}</li>
                ))}
              </ul>
            ) : null}
          </section>
        ))}
      </div>

      {children ? <div className="mt-12">{children}</div> : null}
    </div>
  );
}
