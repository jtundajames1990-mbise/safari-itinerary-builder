"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import clsx from "clsx";
import {
  HELP_ACCESS_LABELS,
  HELP_CATEGORIES,
  HELP_LIMITS,
  HELP_PDF_MODES,
  guideSlugify,
  type HelpGuideBody,
  type HelpGuideSection,
} from "@/lib/help/catalog";
import {
  createGuideAction,
  deleteGuideAction,
  saveHelpSettingsAction,
  setGuideAssetAction,
  setGuideStatusAction,
  updateGuideAction,
  type HelpAdminResult,
  type HelpGuideInput,
} from "./actions";

/* ───────────────────────────── Shared bits ───────────────────────────── */

function Feedback({ result }: { result: HelpAdminResult | null }) {
  if (!result) return null;
  return (
    <p
      className={
        result.ok
          ? "rounded-lg border border-forest/25 bg-forest-mist px-3 py-2 text-xs font-medium text-forest-deep"
          : "rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800"
      }
      role={result.ok ? "status" : "alert"}
    >
      {result.ok ? result.message ?? "Done." : result.error ?? "Something went wrong."}
    </p>
  );
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/* ───────────────────────────── Structured content editor ───────────────────────────── */

let keySeq = 0;
function nextKey(): string {
  keySeq += 1;
  return `k${keySeq}`;
}

interface EditorSection {
  key: string;
  heading: string;
  paragraphsText: string;
  stepsText: string;
  checklistText: string;
  exampleTitle: string;
  exampleLinesText: string;
  troubleText: string;
  note: string;
}

interface EditorFaq {
  key: string;
  question: string;
  answer: string;
}

function blankSection(): EditorSection {
  return {
    key: nextKey(),
    heading: "",
    paragraphsText: "",
    stepsText: "",
    checklistText: "",
    exampleTitle: "",
    exampleLinesText: "",
    troubleText: "",
    note: "",
  };
}

function sectionToEditor(section: HelpGuideSection): EditorSection {
  return {
    key: nextKey(),
    heading: section.heading,
    paragraphsText: section.paragraphs.join("\n"),
    stepsText: section.steps.map((step) => (step.detail ? `${step.title} | ${step.detail}` : step.title)).join("\n"),
    checklistText: section.checklist.join("\n"),
    exampleTitle: section.example?.title ?? "",
    exampleLinesText: section.example?.lines.join("\n") ?? "",
    troubleText: section.troubleshooting.map((entry) => `${entry.problem} | ${entry.fix}`).join("\n"),
    note: section.note ?? "",
  };
}

function linesOf(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function splitPair(line: string): [string, string] {
  const index = line.indexOf("|");
  if (index === -1) return [line.trim(), ""];
  return [line.slice(0, index).trim(), line.slice(index + 1).trim()];
}

function serializeBody(
  sections: EditorSection[],
  faqs: EditorFaq[],
  relatedSlugsText: string,
  supportNote: string,
): string {
  const body = {
    sections: sections
      .map((section, index) => ({
        id: `section-${index + 1}`,
        heading: section.heading.trim(),
        paragraphs: linesOf(section.paragraphsText),
        steps: linesOf(section.stepsText)
          .map((line) => splitPair(line))
          .map(([title, detail]) => ({ title, detail }))
          .filter((step) => step.title),
        checklist: linesOf(section.checklistText),
        example: section.exampleLinesText.trim()
          ? {
              title: section.exampleTitle.trim() || "Example from the interface",
              lines: linesOf(section.exampleLinesText),
            }
          : null,
        troubleshooting: linesOf(section.troubleText)
          .map((line) => splitPair(line))
          .map(([problem, fix]) => ({ problem, fix }))
          .filter((entry) => entry.problem && entry.fix),
        note: section.note.trim() || null,
      }))
      .filter(
        (section) =>
          section.heading || section.paragraphs.length || section.steps.length || section.checklist.length,
      ),
    faqs: faqs
      .map((faq) => ({ question: faq.question.trim(), answer: faq.answer.trim() }))
      .filter((faq) => faq.question && faq.answer),
    relatedSlugs: relatedSlugsText
      .split(/[,\s]+/)
      .map((slug) => slug.trim().toLowerCase())
      .filter(Boolean),
    supportNote: supportNote.trim() || null,
  };
  return JSON.stringify(body);
}

/* ───────────────────────────── Guide editor ───────────────────────────── */

export interface GuideEditorPlan {
  id: string;
  name: string;
}

export interface GuideEditorAsset {
  fileName: string;
  sizeBytes: number;
}

export interface GuideEditorData {
  id: string;
  slug: string;
  title: string;
  category: string;
  summary: string;
  language: string;
  access: string;
  planIds: string[];
  featured: boolean;
  sortOrder: number;
  videoUrl: string;
  videoTitle: string;
  pdfMode: string;
  status: string;
  version: number;
  body: HelpGuideBody;
  pdfAsset: GuideEditorAsset | null;
  thumbnailAsset: GuideEditorAsset | null;
}

export function GuideEditor({
  mode,
  plans,
  guide,
}: {
  mode: "new" | "edit";
  plans: GuideEditorPlan[];
  guide?: GuideEditorData;
}) {
  const router = useRouter();
  const [title, setTitle] = useState(guide?.title ?? "");
  const [slug, setSlug] = useState(guide?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(mode === "edit");
  const [category, setCategory] = useState(guide?.category ?? HELP_CATEGORIES[0].id);
  const [summary, setSummary] = useState(guide?.summary ?? "");
  const [language, setLanguage] = useState(guide?.language ?? "English");
  const [access, setAccess] = useState(guide?.access ?? "FREE");
  const [planIds, setPlanIds] = useState<string[]>(guide?.planIds ?? []);
  const [featured, setFeatured] = useState(Boolean(guide?.featured));
  const [sortOrder, setSortOrder] = useState(String(guide?.sortOrder ?? 0));
  const [videoUrl, setVideoUrl] = useState(guide?.videoUrl ?? "");
  const [videoTitle, setVideoTitle] = useState(guide?.videoTitle ?? "");
  const [sections, setSections] = useState<EditorSection[]>(() =>
    guide && guide.body.sections.length > 0 ? guide.body.sections.map(sectionToEditor) : [blankSection()],
  );
  const [faqs, setFaqs] = useState<EditorFaq[]>(() =>
    (guide?.body.faqs ?? []).map((faq) => ({ key: nextKey(), question: faq.question, answer: faq.answer })),
  );
  const [relatedSlugsText, setRelatedSlugsText] = useState((guide?.body.relatedSlugs ?? []).join(", "));
  const [supportNote, setSupportNote] = useState(guide?.body.supportNote ?? "");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<HelpAdminResult | null>(null);

  function updateSection(key: string, patch: Partial<EditorSection>) {
    setSections((current) => current.map((section) => (section.key === key ? { ...section, ...patch } : section)));
  }

  function moveSection(index: number, direction: -1 | 1) {
    setSections((current) => {
      const target = index + direction;
      if (target < 0 || target >= current.length) return current;
      const copy = [...current];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });
  }

  function togglePlan(planId: string) {
    setPlanIds((current) =>
      current.includes(planId) ? current.filter((id) => id !== planId) : [...current, planId],
    );
  }

  async function submit() {
    setBusy(true);
    setResult(null);
    const payload: HelpGuideInput = {
      title,
      slug,
      category,
      summary,
      language,
      access,
      planIds: access === "PLANS" ? planIds : [],
      featured,
      sortOrder: Number(sortOrder) || 0,
      videoUrl,
      videoTitle,
      pdfMode: guide?.pdfMode ?? "GENERATED",
      bodyJson: serializeBody(sections, faqs, relatedSlugsText, supportNote),
    };
    const res =
      mode === "new" && !guide
        ? await createGuideAction(payload)
        : await updateGuideAction(guide!.id, payload);
    setBusy(false);
    setResult(res);
    if (res.ok) {
      if (mode === "new" && res.id) {
        router.push(`/admin/help/${res.id}`);
      } else {
        router.refresh();
      }
    }
  }

  return (
    <div className="space-y-6">
      <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
            {mode === "new" ? "New guide" : `Editing · ${guide?.status.toLowerCase()} · v${guide?.version}`}
          </p>
          <p className="mt-0.5 text-xs text-muted">
            Changes are validated on the server. Saving a published guide with content changes bumps its version.
          </p>
        </div>
        <button type="button" className="btn-primary btn-sm" onClick={submit} disabled={busy}>
          {busy ? "Saving…" : mode === "new" ? "Save draft" : "Save changes"}
        </button>
      </div>
      <Feedback result={result} />

      {/* Basics */}
      <section className="card space-y-4 p-5">
        <h2 className="font-display text-xl text-charcoal">Guide details</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <label htmlFor="guide-title" className="label">
              Title
            </label>
            <input
              id="guide-title"
              className="input"
              value={title}
              maxLength={140}
              onChange={(event) => {
                const value = event.target.value;
                setTitle(value);
                if (!slugTouched) setSlug(guideSlugify(value));
              }}
              placeholder="e.g. Build your first itinerary"
            />
          </div>
          <div>
            <label htmlFor="guide-slug" className="label">
              URL slug
            </label>
            <input
              id="guide-slug"
              className="input font-mono text-xs"
              value={slug}
              maxLength={80}
              onChange={(event) => {
                setSlugTouched(true);
                setSlug(event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"));
              }}
              placeholder="build-your-first-itinerary"
            />
            <p className="mt-1 text-[11px] text-muted">
              Public address: <span className="font-mono">/help/{slug || "…"}</span>
            </p>
          </div>
          <div>
            <label htmlFor="guide-category" className="label">
              Category
            </label>
            <select
              id="guide-category"
              className="input"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            >
              {HELP_CATEGORIES.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <label htmlFor="guide-summary" className="label">
              Short description
            </label>
            <textarea
              id="guide-summary"
              className="input min-h-[70px]"
              value={summary}
              maxLength={400}
              onChange={(event) => setSummary(event.target.value)}
              placeholder="What the reader will learn. Shown on cards, search results and the PDF cover."
            />
            <p className="mt-1 text-[11px] text-muted">{summary.length}/400 characters</p>
          </div>
          <div>
            <label htmlFor="guide-language" className="label">
              Language
            </label>
            <input
              id="guide-language"
              className="input"
              value={language}
              maxLength={40}
              onChange={(event) => setLanguage(event.target.value)}
              placeholder="English"
            />
          </div>
          <div>
            <label htmlFor="guide-sort" className="label">
              Sort order
            </label>
            <input
              id="guide-sort"
              type="number"
              className="input"
              value={sortOrder}
              onChange={(event) => setSortOrder(event.target.value)}
            />
            <p className="mt-1 text-[11px] text-muted">Lower numbers appear first in the guide library.</p>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-line bg-ivory/60 p-4">
            <label htmlFor="guide-access" className="label">
              Who can access this guide
            </label>
            <select
              id="guide-access"
              className="input"
              value={access}
              onChange={(event) => setAccess(event.target.value)}
            >
              <option value="FREE">{HELP_ACCESS_LABELS.FREE} — every signed-in partner (and visitors if enabled in settings)</option>
              <option value="PLANS">{HELP_ACCESS_LABELS.PLANS} — only partners whose active plan is assigned below</option>
            </select>
            {access === "PLANS" ? (
              <fieldset className="mt-3">
                <legend className="label">Included in these plans</legend>
                <div className="space-y-1.5">
                  {plans.map((plan) => (
                    <label key={plan.id} className="flex items-center gap-2 text-sm text-charcoal">
                      <input
                        type="checkbox"
                        className="h-4 w-4 accent-[#1f3d2b]"
                        checked={planIds.includes(plan.id)}
                        onChange={() => togglePlan(plan.id)}
                      />
                      {plan.name}
                      <span className="font-mono text-[10px] text-muted">{plan.id}</span>
                    </label>
                  ))}
                </div>
                <p className="mt-2 text-[11px] leading-relaxed text-muted">
                  Partners with an active subscription on any selected plan can open and download the guide. Everyone else
                  sees the access explanation (and a link to manage their subscription). Guide files mapped to the Starter
                  plan stay readable after a paid plan lapses.
                </p>
              </fieldset>
            ) : (
              <p className="mt-2 text-[11px] leading-relaxed text-muted">
                Free guides are visible to every signed-in partner regardless of plan. Visitors who are not signed in can
                read free guides only when “Open free guides to visitors” is enabled in Help center settings.
              </p>
            )}
          </div>
          <div className="rounded-xl border border-line bg-ivory/60 p-4">
            <span className="label">Placement</span>
            <label className="mt-1 flex items-center gap-2 text-sm text-charcoal">
              <input
                type="checkbox"
                className="h-4 w-4 accent-[#1f3d2b]"
                checked={featured}
                onChange={(event) => setFeatured(event.target.checked)}
              />
              Feature on the Help &amp; Training Center dashboard
            </label>
            <div className="mt-4">
              <label htmlFor="guide-video-url" className="label">
                Video tutorial URL (optional)
              </label>
              <input
                id="guide-video-url"
                className="input"
                value={videoUrl}
                maxLength={300}
                onChange={(event) => setVideoUrl(event.target.value)}
                placeholder="https://youtu.be/… or https://vimeo.com/…"
              />
            </div>
            <div className="mt-3">
              <label htmlFor="guide-video-title" className="label">
                Video title
              </label>
              <input
                id="guide-video-title"
                className="input"
                value={videoTitle}
                maxLength={140}
                onChange={(event) => setVideoTitle(event.target.value)}
                placeholder="Walkthrough video"
                disabled={!videoUrl.trim()}
              />
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-muted">
              Only YouTube and Vimeo links are embedded (privacy-friendly no-cookie player). Direct video uploads are not
              stored; leave empty if no tutorial video is available.
            </p>
          </div>
        </div>
      </section>

      {/* Media */}
      {mode === "edit" && guide ? (
        <GuideAssetPanel guide={guide} />
      ) : (
        <div className="card p-5 text-xs leading-relaxed text-muted">
          After saving the draft you can upload an approved PDF manual (up to 10 MB) and a thumbnail image (up to 2 MB) on
          the edit page. Without an uploaded PDF, the manual is generated from the structured content below.
        </div>
      )}

      {/* Sections */}
      <section className="card space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl text-charcoal">Written content</h2>
            <p className="mt-1 text-xs text-muted">
              Structured sections power the online guide, search and the generated PDF manual. Write real steps from the
              interface — never invented screenshots or features that are not available.
            </p>
          </div>
          <button
            type="button"
            className="btn-outline btn-sm flex-none"
            onClick={() => setSections((current) => [...current, blankSection()])}
          >
            Add section
          </button>
        </div>

        <div className="space-y-5">
          {sections.map((section, index) => (
            <div key={section.key} className="rounded-xl border border-line bg-ivory/40 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7A5E33]">
                  Section {index + 1}
                </p>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    className="btn-outline btn-sm px-2"
                    onClick={() => moveSection(index, -1)}
                    disabled={index === 0}
                    aria-label={`Move section ${index + 1} up`}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="btn-outline btn-sm px-2"
                    onClick={() => moveSection(index, 1)}
                    disabled={index === sections.length - 1}
                    aria-label={`Move section ${index + 1} down`}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className="btn-outline btn-sm text-red-700"
                    onClick={() => setSections((current) => current.filter((item) => item.key !== section.key))}
                  >
                    Remove
                  </button>
                </div>
              </div>

              <div className="mt-3 space-y-3">
                <div>
                  <label htmlFor={`${section.key}-heading`} className="label">
                    Heading
                  </label>
                  <input
                    id={`${section.key}-heading`}
                    className="input"
                    value={section.heading}
                    maxLength={200}
                    onChange={(event) => updateSection(section.key, { heading: event.target.value })}
                    placeholder="e.g. Add your first day"
                  />
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  <div>
                    <label htmlFor={`${section.key}-paragraphs`} className="label">
                      Paragraphs <span className="font-normal text-muted">(one per line)</span>
                    </label>
                    <textarea
                      id={`${section.key}-paragraphs`}
                      className="input min-h-[96px]"
                      value={section.paragraphsText}
                      onChange={(event) => updateSection(section.key, { paragraphsText: event.target.value })}
                    />
                  </div>
                  <div>
                    <label htmlFor={`${section.key}-steps`} className="label">
                      Steps <span className="font-normal text-muted">(one per line: Title | Detail)</span>
                    </label>
                    <textarea
                      id={`${section.key}-steps`}
                      className="input min-h-[96px] font-mono text-xs"
                      value={section.stepsText}
                      onChange={(event) => updateSection(section.key, { stepsText: event.target.value })}
                      placeholder={"Open Itineraries | Choose New itinerary from the page header\nPick the trip dates | Start and end date drive the day cards"}
                    />
                  </div>
                  <div>
                    <label htmlFor={`${section.key}-checklist`} className="label">
                      Checklist <span className="font-normal text-muted">(one per line)</span>
                    </label>
                    <textarea
                      id={`${section.key}-checklist`}
                      className="input min-h-[70px]"
                      value={section.checklistText}
                      onChange={(event) => updateSection(section.key, { checklistText: event.target.value })}
                    />
                  </div>
                  <div>
                    <label htmlFor={`${section.key}-trouble`} className="label">
                      Troubleshooting <span className="font-normal text-muted">(one per line: Problem | Fix)</span>
                    </label>
                    <textarea
                      id={`${section.key}-trouble`}
                      className="input min-h-[70px] font-mono text-xs"
                      value={section.troubleText}
                      onChange={(event) => updateSection(section.key, { troubleText: event.target.value })}
                    />
                  </div>
                  <div>
                    <label htmlFor={`${section.key}-example-title`} className="label">
                      Interface example title <span className="font-normal text-muted">(optional)</span>
                    </label>
                    <input
                      id={`${section.key}-example-title`}
                      className="input"
                      value={section.exampleTitle}
                      maxLength={200}
                      onChange={(event) => updateSection(section.key, { exampleTitle: event.target.value })}
                      placeholder="Example from the interface"
                    />
                    <label htmlFor={`${section.key}-example-lines`} className="label mt-2">
                      Interface example lines <span className="font-normal text-muted">(one per line)</span>
                    </label>
                    <textarea
                      id={`${section.key}-example-lines`}
                      className="input min-h-[60px] font-mono text-xs"
                      value={section.exampleLinesText}
                      onChange={(event) => updateSection(section.key, { exampleLinesText: event.target.value })}
                    />
                  </div>
                  <div>
                    <label htmlFor={`${section.key}-note`} className="label">
                      “Good to know” note <span className="font-normal text-muted">(optional)</span>
                    </label>
                    <textarea
                      id={`${section.key}-note`}
                      className="input min-h-[60px]"
                      value={section.note}
                      maxLength={1000}
                      onChange={(event) => updateSection(section.key, { note: event.target.value })}
                    />
                  </div>
                </div>
              </div>
            </div>
          ))}
          {sections.length === 0 ? (
            <p className="rounded-xl border border-dashed border-line bg-ivory/40 p-4 text-xs text-muted">
              No sections yet. Add a section so the guide has written content and can be published.
            </p>
          ) : null}
        </div>
      </section>

      {/* FAQs & related */}
      <section className="card space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl text-charcoal">FAQs &amp; related guides</h2>
            <p className="mt-1 text-xs text-muted">Shown at the end of the guide and in the PDF manual.</p>
          </div>
          <button
            type="button"
            className="btn-outline btn-sm flex-none"
            onClick={() => setFaqs((current) => [...current, { key: nextKey(), question: "", answer: "" }])}
          >
            Add FAQ
          </button>
        </div>
        <div className="space-y-3">
          {faqs.map((faq, index) => (
            <div key={faq.key} className="rounded-xl border border-line bg-ivory/40 p-4">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor={`${faq.key}-q`} className="label mb-0">
                  FAQ {index + 1}
                </label>
                <button
                  type="button"
                  className="btn-outline btn-sm text-red-700"
                  onClick={() => setFaqs((current) => current.filter((item) => item.key !== faq.key))}
                >
                  Remove
                </button>
              </div>
              <input
                id={`${faq.key}-q`}
                className="input mt-2"
                value={faq.question}
                maxLength={300}
                onChange={(event) =>
                  setFaqs((current) =>
                    current.map((item) => (item.key === faq.key ? { ...item, question: event.target.value } : item)),
                  )
                }
                placeholder="Question"
              />
              <textarea
                className="input mt-2 min-h-[60px]"
                value={faq.answer}
                maxLength={3000}
                onChange={(event) =>
                  setFaqs((current) =>
                    current.map((item) => (item.key === faq.key ? { ...item, answer: event.target.value } : item)),
                  )
                }
                placeholder="Answer"
                aria-label={`FAQ ${index + 1} answer`}
              />
            </div>
          ))}
          {faqs.length === 0 ? <p className="text-xs text-muted">No FAQs yet.</p> : null}
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <div>
            <label htmlFor="guide-related" className="label">
              Related guide slugs <span className="font-normal text-muted">(comma separated)</span>
            </label>
            <input
              id="guide-related"
              className="input font-mono text-xs"
              value={relatedSlugsText}
              onChange={(event) => setRelatedSlugsText(event.target.value)}
              placeholder="pricing-costs-markup-taxes-and-fees, issue-proposals-and-secure-share-links"
            />
            <p className="mt-1 text-[11px] text-muted">Only published slugs are linked; unknown slugs are ignored.</p>
          </div>
          <div>
            <label htmlFor="guide-support-note" className="label">
              Support note <span className="font-normal text-muted">(optional)</span>
            </label>
            <input
              id="guide-support-note"
              className="input"
              value={supportNote}
              maxLength={1000}
              onChange={(event) => setSupportNote(event.target.value)}
              placeholder="e.g. Contact our team if your plan does not include this feature."
            />
          </div>
        </div>
      </section>

      <div className="flex items-center justify-end gap-2">
        <button type="button" className="btn-primary btn-sm" onClick={submit} disabled={busy}>
          {busy ? "Saving…" : mode === "new" ? "Save draft" : "Save changes"}
        </button>
      </div>
    </div>
  );
}

/* ───────────────────────────── Asset uploads ───────────────────────────── */

function GuideAssetPanel({ guide }: { guide: GuideEditorData }) {
  const router = useRouter();
  const [busyKind, setBusyKind] = useState<"pdf" | "thumbnail" | null>(null);
  const [result, setResult] = useState<HelpAdminResult | null>(null);
  const pdfInput = useRef<HTMLInputElement>(null);
  const thumbInput = useRef<HTMLInputElement>(null);

  async function upload(kind: "pdf" | "thumbnail", file: File | undefined) {
    if (!file) return;
    setResult(null);
    const maxBytes = kind === "pdf" ? HELP_LIMITS.pdfMaxBytes : HELP_LIMITS.thumbnailMaxBytes;
    if (file.size > maxBytes) {
      setResult({ ok: false, error: `File is too large (${formatBytes(file.size)}). Maximum is ${formatBytes(maxBytes)}.` });
      return;
    }
    setBusyKind(kind);
    try {
      const form = new FormData();
      form.append("kind", kind);
      form.append("file", file);
      const response = await fetch("/api/admin/help/assets", {
        method: "POST",
        body: form,
        credentials: "same-origin",
      });
      const json = (await response.json().catch(() => null)) as
        | { ok?: boolean; error?: string; asset?: { id?: string } }
        | null;
      if (!response.ok || !json?.ok || !json.asset?.id) {
        setResult({ ok: false, error: json?.error ?? `Upload failed (${response.status}).` });
      } else {
        const attached = await setGuideAssetAction(guide.id, kind, json.asset.id);
        setResult(attached);
        if (attached.ok) router.refresh();
      }
    } catch {
      setResult({ ok: false, error: "Upload failed. Check your connection and try again." });
    }
    setBusyKind(null);
    if (pdfInput.current) pdfInput.current.value = "";
    if (thumbInput.current) thumbInput.current.value = "";
  }

  async function detach(kind: "pdf" | "thumbnail") {
    setResult(null);
    setBusyKind(kind);
    const res = await setGuideAssetAction(guide.id, kind, null);
    setBusyKind(null);
    setResult(res);
    if (res.ok) router.refresh();
  }

  return (
    <section className="card space-y-4 p-5">
      <div>
        <h2 className="font-display text-xl text-charcoal">PDF manual &amp; thumbnail</h2>
        <p className="mt-1 text-xs leading-relaxed text-muted">
          Files are stored privately and served only through access-checked endpoints with short-lived signed links.
          Uploads are validated by content type and size. Use only guides, branding and images you have the right to
          publish — no fake screenshots.
        </p>
      </div>
      <Feedback result={result} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-line bg-ivory/50 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7A5E33]">PDF manual</p>
          <p className="mt-1.5 text-sm text-charcoal">
            Source:{" "}
            <strong>
              {guide.pdfMode === "UPLOADED" && guide.pdfAsset
                ? "Uploaded approved PDF"
                : "Generated from written content"}
            </strong>
          </p>
          {guide.pdfAsset ? (
            <p className="mt-1 text-xs text-muted">
              {guide.pdfAsset.fileName} · {formatBytes(guide.pdfAsset.sizeBytes)}
            </p>
          ) : (
            <p className="mt-1 text-xs text-muted">
              The PDF is generated automatically from the written content (title page, contents, steps, FAQs, related
              guides, page numbers).
            </p>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <input
              ref={pdfInput}
              id="help-pdf-upload"
              type="file"
              accept="application/pdf,.pdf"
              className="hidden"
              onChange={(event) => upload("pdf", event.target.files?.[0])}
            />
            <button
              type="button"
              className="btn-outline btn-sm"
              onClick={() => pdfInput.current?.click()}
              disabled={busyKind !== null}
            >
              {busyKind === "pdf" ? "Uploading…" : guide.pdfAsset ? "Replace PDF" : "Upload approved PDF"}
            </button>
            {guide.pdfAsset ? (
              <button
                type="button"
                className="btn-outline btn-sm text-red-700"
                onClick={() => detach("pdf")}
                disabled={busyKind !== null}
              >
                Remove PDF
              </button>
            ) : null}
          </div>
          <p className="mt-2 text-[11px] text-muted">PDF only, up to {formatBytes(HELP_LIMITS.pdfMaxBytes)}.</p>
        </div>
        <div className="rounded-xl border border-line bg-ivory/50 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7A5E33]">Thumbnail</p>
          {guide.thumbnailAsset ? (
            <p className="mt-1.5 text-sm text-charcoal">
              {guide.thumbnailAsset.fileName}{" "}
              <span className="text-xs text-muted">· {formatBytes(guide.thumbnailAsset.sizeBytes)}</span>
            </p>
          ) : (
            <p className="mt-1.5 text-sm text-charcoal">No thumbnail uploaded</p>
          )}
          <p className="mt-1 text-xs text-muted">Shown on guide cards and at the top of the guide page.</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <input
              ref={thumbInput}
              id="help-thumb-upload"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(event) => upload("thumbnail", event.target.files?.[0])}
            />
            <button
              type="button"
              className="btn-outline btn-sm"
              onClick={() => thumbInput.current?.click()}
              disabled={busyKind !== null}
            >
              {busyKind === "thumbnail" ? "Uploading…" : guide.thumbnailAsset ? "Replace thumbnail" : "Upload thumbnail"}
            </button>
            {guide.thumbnailAsset ? (
              <button
                type="button"
                className="btn-outline btn-sm text-red-700"
                onClick={() => detach("thumbnail")}
                disabled={busyKind !== null}
              >
                Remove thumbnail
              </button>
            ) : null}
          </div>
          <p className="mt-2 text-[11px] text-muted">JPG, PNG or WebP, up to {formatBytes(HELP_LIMITS.thumbnailMaxBytes)}.</p>
        </div>
      </div>
      <p className="text-[11px] leading-relaxed text-muted">
        PDF source modes: {HELP_PDF_MODES.join(" / ")}. Uploading a PDF switches the guide to the uploaded file and bumps
        the version of a published guide; removing it returns to the generated PDF.
      </p>
    </section>
  );
}

/* ───────────────────────────── Status controls ───────────────────────────── */

export function GuideStatusControls({
  id,
  slug,
  status,
  title,
}: {
  id: string;
  slug: string;
  status: string;
  title: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [result, setResult] = useState<HelpAdminResult | null>(null);

  async function changeStatus(next: "PUBLISHED" | "DRAFT" | "ARCHIVED") {
    setBusy(next);
    setResult(null);
    const res = await setGuideStatusAction(id, next);
    setBusy(null);
    setResult(res);
    if (res.ok) router.refresh();
  }

  async function remove() {
    const confirmed = window.confirm(
      `Delete “${title}”? This removes the guide and all partner progress for it. Downloaded PDF copies on devices cannot be recalled. This cannot be undone.`,
    );
    if (!confirmed) return;
    setBusy("DELETE");
    setResult(null);
    const res = await deleteGuideAction(id);
    setBusy(null);
    if (res.ok) {
      router.push("/admin/help");
    } else {
      setResult(res);
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <a href={`/help/${slug}`} target="_blank" rel="noreferrer" className="btn-outline btn-sm">
          Preview guide ↗
        </a>
        {status !== "PUBLISHED" ? (
          <button type="button" className="btn-primary btn-sm" onClick={() => changeStatus("PUBLISHED")} disabled={busy !== null}>
            {busy === "PUBLISHED" ? "Publishing…" : status === "ARCHIVED" ? "Re-publish guide" : "Publish guide"}
          </button>
        ) : (
          <button type="button" className="btn-outline btn-sm" onClick={() => changeStatus("DRAFT")} disabled={busy !== null}>
            {busy === "DRAFT" ? "Unpublishing…" : "Unpublish to draft"}
          </button>
        )}
        {status !== "ARCHIVED" ? (
          <button type="button" className="btn-outline btn-sm" onClick={() => changeStatus("ARCHIVED")} disabled={busy !== null}>
            {busy === "ARCHIVED" ? "Archiving…" : "Archive"}
          </button>
        ) : (
          <button type="button" className="btn-outline btn-sm" onClick={() => changeStatus("DRAFT")} disabled={busy !== null}>
            {busy === "DRAFT" ? "Restoring…" : "Restore to draft"}
          </button>
        )}
        <button
          type="button"
          className={clsx("btn-outline btn-sm text-red-700")}
          onClick={remove}
          disabled={busy !== null}
        >
          {busy === "DELETE" ? "Deleting…" : "Delete guide"}
        </button>
      </div>
      <Feedback result={result} />
    </div>
  );
}

/* ───────────────────────────── Help center settings ───────────────────────────── */

export function HelpSettingsForm({
  initial,
  envContact,
}: {
  initial: {
    contactEmail: string;
    contactPhone: string;
    contactHours: string;
    publicFreeGuides: boolean;
  };
  envContact: { email: string | null; phone: string | null; hours: string | null };
}) {
  const router = useRouter();
  const [contactEmail, setContactEmail] = useState(initial.contactEmail);
  const [contactPhone, setContactPhone] = useState(initial.contactPhone);
  const [contactHours, setContactHours] = useState(initial.contactHours);
  const [publicFreeGuides, setPublicFreeGuides] = useState(initial.publicFreeGuides);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<HelpAdminResult | null>(null);

  async function save() {
    setBusy(true);
    setResult(null);
    const res = await saveHelpSettingsAction({ contactEmail, contactPhone, contactHours, publicFreeGuides });
    setBusy(false);
    setResult(res);
    if (res.ok) router.refresh();
  }

  return (
    <section className="card space-y-4 p-5" id="help-settings">
      <div>
        <h2 className="font-display text-xl text-charcoal">Help center settings</h2>
        <p className="mt-1 text-xs leading-relaxed text-muted">
          Contact details appear on the Help &amp; Training Center, on every guide page and in generated PDF manuals. Leave
          a field empty to fall back to the platform default (from environment configuration).
        </p>
      </div>
      <Feedback result={result} />
      <div className="grid gap-4 md:grid-cols-3">
        <div>
          <label htmlFor="help-contact-email" className="label">
            Support email
          </label>
          <input
            id="help-contact-email"
            type="email"
            className="input"
            value={contactEmail}
            maxLength={160}
            onChange={(event) => setContactEmail(event.target.value)}
            placeholder={envContact.email ?? "support@example.com"}
          />
        </div>
        <div>
          <label htmlFor="help-contact-phone" className="label">
            Support phone
          </label>
          <input
            id="help-contact-phone"
            className="input"
            value={contactPhone}
            maxLength={60}
            onChange={(event) => setContactPhone(event.target.value)}
            placeholder={envContact.phone ?? "Optional"}
          />
        </div>
        <div>
          <label htmlFor="help-contact-hours" className="label">
            Support hours
          </label>
          <input
            id="help-contact-hours"
            className="input"
            value={contactHours}
            maxLength={160}
            onChange={(event) => setContactHours(event.target.value)}
            placeholder={envContact.hours ?? "e.g. Mon–Fri, 09:00–17:00 EAT"}
          />
        </div>
      </div>
      <label className="flex items-start gap-2.5 rounded-xl border border-line bg-ivory/50 p-4 text-sm text-charcoal">
        <input
          type="checkbox"
          className="mt-0.5 h-4 w-4 accent-[#1f3d2b]"
          checked={publicFreeGuides}
          onChange={(event) => setPublicFreeGuides(event.target.checked)}
        />
        <span>
          <span className="font-medium">Open free guides to visitors</span>
          <span className="mt-1 block text-xs leading-relaxed text-muted">
            When enabled, people who are not signed in can read free guides and download their PDFs. Paid or plan-restricted
            guides always require a signed-in partner with an active subscription; views and progress tracking still need
            an account.
          </span>
        </span>
      </label>
      <div className="flex justify-end">
        <button type="button" className="btn-primary btn-sm" onClick={save} disabled={busy}>
          {busy ? "Saving…" : "Save help center settings"}
        </button>
      </div>
    </section>
  );
}
