/**
 * Help & Training Center catalog, content types and parsing helpers.
 * Client-safe: no server or database imports.
 */

export const HELP_CATEGORIES = [
  {
    id: "getting-started",
    label: "Getting started",
    description: "Create your account, complete onboarding, verify your business and choose a plan.",
  },
  {
    id: "itinerary-builder",
    label: "Safari Itinerary Builder",
    description: "Plan trips day by day: day cards, activities, meals, accommodation, routes, notes and clients.",
  },
  {
    id: "pricing-quotation",
    label: "Pricing & Quotation",
    description: "Cost items, markup, taxes, discounts, deposits, currency and checking a quote before it is issued.",
  },
  {
    id: "suppliers-library",
    label: "Suppliers, Library & Templates",
    description: "Reusable lodges, vehicles, guides, supplier contacts, library limits and trip templates.",
  },
  {
    id: "proposals-pdf",
    label: "Client Proposals & PDF Export",
    description: "Preview, issue, share and export branded proposals and travel documents.",
  },
  {
    id: "workspace-settings",
    label: "Dashboard & Business Settings",
    description: "Company profile, branding, team accounts, subscription, billing and verification.",
  },
  {
    id: "bookings-payments",
    label: "Bookings & Payments",
    description: "Track bookings, deposits, balances and payment records from acceptance to completion.",
  },
] as const;

export type HelpCategoryId = (typeof HELP_CATEGORIES)[number]["id"];

export const HELP_CATEGORY_IDS = HELP_CATEGORIES.map((c) => c.id) as HelpCategoryId[];

export function isHelpCategory(value: unknown): value is HelpCategoryId {
  return typeof value === "string" && (HELP_CATEGORY_IDS as string[]).includes(value);
}

export function helpCategoryLabel(id: string | null | undefined): string {
  return HELP_CATEGORIES.find((c) => c.id === id)?.label ?? "Help guide";
}

export const HELP_STATUSES = ["DRAFT", "PUBLISHED", "ARCHIVED"] as const;
export type HelpStatus = (typeof HELP_STATUSES)[number];

export function isHelpStatus(value: unknown): value is HelpStatus {
  return typeof value === "string" && (HELP_STATUSES as readonly string[]).includes(value);
}

export const HELP_STATUS_LABELS: Record<string, string> = {
  DRAFT: "Draft",
  PUBLISHED: "Published",
  ARCHIVED: "Archived",
};

export const HELP_ACCESS_MODES = ["FREE", "PLANS"] as const;
export type HelpAccessMode = (typeof HELP_ACCESS_MODES)[number];

export function isHelpAccessMode(value: unknown): value is HelpAccessMode {
  return value === "FREE" || value === "PLANS";
}

export const HELP_ACCESS_LABELS: Record<HelpAccessMode, string> = {
  FREE: "Free guide",
  PLANS: "Included in selected plans",
};

export const HELP_PDF_MODES = ["GENERATED", "UPLOADED"] as const;
export type HelpPdfMode = (typeof HELP_PDF_MODES)[number];

export const HELP_LIMITS = {
  pdfMaxBytes: 10 * 1024 * 1024,
  thumbnailMaxBytes: 2 * 1024 * 1024,
} as const;

export const HELP_SETTING_KEYS = {
  contactEmail: "contactEmail",
  contactPhone: "contactPhone",
  contactHours: "contactHours",
  publicFreeGuides: "publicFreeGuides",
} as const;

/** Signed download links stay valid for a short window. */
export const HELP_DOWNLOAD_TTL_SECONDS = 600;

export const HELP_MAX_SECTIONS = 30;
export const HELP_MAX_FAQS = 20;
export const HELP_MAX_STEPS = 30;

export interface HelpGuideStep {
  title: string;
  detail: string;
}

export interface HelpGuideExample {
  title: string;
  lines: string[];
}

export interface HelpGuideTroubleshooting {
  problem: string;
  fix: string;
}

export interface HelpGuideSection {
  id: string;
  heading: string;
  paragraphs: string[];
  steps: HelpGuideStep[];
  checklist: string[];
  example: HelpGuideExample | null;
  troubleshooting: HelpGuideTroubleshooting[];
  note: string | null;
}

export interface HelpGuideFaq {
  question: string;
  answer: string;
}

export interface HelpGuideBody {
  sections: HelpGuideSection[];
  faqs: HelpGuideFaq[];
  relatedSlugs: string[];
  supportNote: string | null;
}

export function emptyGuideBody(): HelpGuideBody {
  return { sections: [], faqs: [], relatedSlugs: [], supportNote: null };
}

export function emptySection(index = 0): HelpGuideSection {
  return {
    id: `section-${index + 1}`,
    heading: "",
    paragraphs: [],
    steps: [],
    checklist: [],
    example: null,
    troubleshooting: [],
    note: null,
  };
}

/** URL-safe slug from a human title; `fallback` keeps the result non-empty. */
export function slugify(value: string, fallback = "guide"): string {
  return (
    value
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80) || fallback
  );
}

export function guideSlugify(value: string): string {
  return slugify(value, "guide");
}

function asString(value: unknown, max = 4000): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function asStringArray(value: unknown, maxItems = 40, maxLen = 1000): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => asString(item, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

function parseSteps(value: unknown): HelpGuideStep[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      if (typeof item === "string") return { title: item.trim().slice(0, 300), detail: "" };
      if (!item || typeof item !== "object") return null;
      const record = item as Record<string, unknown>;
      const title = asString(record.title, 300);
      if (!title) return null;
      return { title, detail: asString(record.detail, 1500) };
    })
    .filter((step): step is HelpGuideStep => Boolean(step))
    .slice(0, HELP_MAX_STEPS);
}

function parseTroubleshooting(value: unknown): HelpGuideTroubleshooting[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const record = item as Record<string, unknown>;
      const problem = asString(record.problem, 400);
      const fix = asString(record.fix, 1500);
      if (!problem || !fix) return null;
      return { problem, fix };
    })
    .filter((entry): entry is HelpGuideTroubleshooting => Boolean(entry))
    .slice(0, 20);
}

function parseExample(value: unknown): HelpGuideExample | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  const lines = asStringArray(record.lines, 20, 500);
  const title = asString(record.title, 200);
  if (lines.length === 0) return null;
  return { title: title || "Example from the interface", lines };
}

function parseSection(value: unknown, index: number): HelpGuideSection | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  const heading = asString(record.heading, 200);
  const paragraphs = asStringArray(record.paragraphs, 30, 4000);
  const steps = parseSteps(record.steps);
  const checklist = asStringArray(record.checklist, 30, 500);
  const example = parseExample(record.example);
  const troubleshooting = parseTroubleshooting(record.troubleshooting);
  const note = asString(record.note, 1000) || null;
  if (!heading && paragraphs.length === 0 && steps.length === 0 && checklist.length === 0) return null;
  const rawId = asString(record.id, 80);
  const id = rawId || `section-${index + 1}`;
  return {
    id,
    heading: heading || `Section ${index + 1}`,
    paragraphs,
    steps,
    checklist,
    example,
    troubleshooting,
    note,
  };
}

function parseFaqs(value: unknown): HelpGuideFaq[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const record = item as Record<string, unknown>;
      const question = asString(record.question, 300);
      const answer = asString(record.answer, 3000);
      if (!question || !answer) return null;
      return { question, answer };
    })
    .filter((faq): faq is HelpGuideFaq => Boolean(faq))
    .slice(0, HELP_MAX_FAQS);
}

/** Tolerant parser for the structured guide body stored in `HelpGuide.bodyJson`. */
export function parseHelpBody(raw: string | null | undefined): HelpGuideBody {
  if (!raw) return emptyGuideBody();
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return emptyGuideBody();
  }
  if (!parsed || typeof parsed !== "object") return emptyGuideBody();
  const record = parsed as Record<string, unknown>;
  const sections = Array.isArray(record.sections)
    ? record.sections
        .slice(0, HELP_MAX_SECTIONS)
        .map((section, index) => parseSection(section, index))
        .filter((section): section is HelpGuideSection => Boolean(section))
    : [];
  const seen = new Set<string>();
  for (const section of sections) {
    let id = section.id;
    let suffix = 2;
    while (seen.has(id)) id = `${section.id}-${suffix++}`;
    seen.add(id);
    section.id = id;
  }
  return {
    sections,
    faqs: parseFaqs(record.faqs),
    relatedSlugs: asStringArray(record.relatedSlugs, 12, 80).map((slug) => guideSlugify(slug)),
    supportNote: asString(record.supportNote, 1000) || null,
  };
}

export function countGuideWords(body: HelpGuideBody): number {
  let words = 0;
  const add = (text: string) => {
    const trimmed = text.trim();
    if (trimmed) words += trimmed.split(/\s+/).length;
  };
  for (const section of body.sections) {
    add(section.heading);
    section.paragraphs.forEach(add);
    section.steps.forEach((step) => {
      add(step.title);
      add(step.detail);
    });
    section.checklist.forEach(add);
    if (section.example) section.example.lines.forEach(add);
    section.troubleshooting.forEach((entry) => {
      add(entry.problem);
      add(entry.fix);
    });
    if (section.note) add(section.note);
  }
  body.faqs.forEach((faq) => {
    add(faq.question);
    add(faq.answer);
  });
  return words;
}

export function estimateReadingMinutes(body: HelpGuideBody): number {
  return Math.max(1, Math.ceil(countGuideWords(body) / 200));
}

export interface VideoEmbed {
  provider: "youtube" | "vimeo";
  id: string;
  embedUrl: string;
}

/**
 * Turns an administrator-supplied tutorial video link into a privacy-friendly embed URL.
 * Only YouTube and Vimeo links are accepted; anything else returns null.
 */
export function parseVideoEmbed(raw: string | null | undefined): VideoEmbed | null {
  if (!raw) return null;
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const host = url.hostname.toLowerCase().replace(/^www\./, "");

  if (host === "youtu.be") {
    const id = url.pathname.split("/").filter(Boolean)[0] ?? "";
    if (!/^[A-Za-z0-9_-]{6,20}$/.test(id)) return null;
    return { provider: "youtube", id, embedUrl: `https://www.youtube-nocookie.com/embed/${id}` };
  }
  if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
    let id = url.searchParams.get("v") ?? "";
    if (!id) {
      const parts = url.pathname.split("/").filter(Boolean);
      if (parts[0] === "embed" || parts[0] === "shorts" || parts[0] === "live") id = parts[1] ?? "";
    }
    if (!/^[A-Za-z0-9_-]{6,20}$/.test(id)) return null;
    return { provider: "youtube", id, embedUrl: `https://www.youtube-nocookie.com/embed/${id}` };
  }
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const parts = url.pathname.split("/").filter(Boolean);
    const candidate = parts[0] === "video" ? parts[1] ?? "" : parts[0] ?? "";
    if (!/^\d{6,12}$/.test(candidate)) return null;
    return { provider: "vimeo", id: candidate, embedUrl: `https://player.vimeo.com/video/${candidate}` };
  }
  return null;
}

export interface GuideAccessView {
  allowed: boolean;
  reason:
    | "FREE"
    | "PUBLIC_FREE"
    | "INCLUDED"
    | "PREVIEW"
    | "LOGIN_REQUIRED"
    | "SUBSCRIPTION_REQUIRED"
    | "SUBSCRIPTION_INACTIVE"
    | "PLAN_NOT_INCLUDED"
    | "NOT_PUBLISHED";
  /** Short label rendered on cards and guide headers. */
  label: string;
  /** Longer explanation for locked guides. */
  message: string;
}

export function accessBadgeLabel(guide: { access: string; status?: string }, access: GuideAccessView): string {
  if (access.allowed) {
    if (access.reason === "PREVIEW") return "Admin preview";
    if (guide.access === "FREE") return "Free guide";
    return access.label;
  }
  if (access.reason === "LOGIN_REQUIRED") return "Sign in to access";
  if (access.reason === "SUBSCRIPTION_INACTIVE") return "Subscription inactive";
  if (access.reason === "SUBSCRIPTION_REQUIRED") return "Active plan required";
  if (access.reason === "PLAN_NOT_INCLUDED") return "Not in current plan";
  if (access.reason === "NOT_PUBLISHED") return "Not published";
  return guide.access === "FREE" ? "Free guide" : "Included in selected plans";
}
