import { z } from "zod";
import { CURRENCIES, TRAVEL_STYLES } from "./constants";

const dateString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a valid date");

export const registerSchema = z.object({
  companyName: z.string().trim().min(2, "Company name is required").max(120),
  name: z.string().trim().min(2, "Your name is required").max(120),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(8, "Password must be at least 8 characters").max(200),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

export const tripInfoSchema = z
  .object({
    title: z.string().trim().min(2, "Itinerary title is required").max(200),
    clientId: z.string().trim().optional().or(z.literal("")),
    clientName: z.string().trim().max(120).optional(),
    clientEmail: z.string().trim().email("Enter a valid client email").optional().or(z.literal("")),
    clientPhone: z.string().trim().max(60).optional(),
    adults: z.coerce.number().int().min(1, "At least one adult").max(60),
    children: z.coerce.number().int().min(0).max(40),
    childrenAges: z.string().trim().optional(),
    startDate: dateString,
    endDate: dateString,
    country: z.string().trim().min(2).max(80),
    regions: z.string().trim().max(300).optional(),
    travelStyle: z.enum(TRAVEL_STYLES),
    language: z.string().trim().min(2).max(60),
    currency: z.string().refine((c) => c in CURRENCIES, "Unsupported currency"),
    introduction: z.string().trim().max(4000).optional(),
    internalNotes: z.string().trim().max(4000).optional(),
    heroImageUrl: z.string().trim().url("Enter a valid image URL").optional().or(z.literal("")),
  })
  .superRefine((value, ctx) => {
    if (value.endDate < value.startDate) {
      ctx.addIssue({ code: "custom", message: "Departure date cannot be before arrival", path: ["endDate"] });
    }
    if (value.children > 0) {
      const ages = (value.childrenAges ?? "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      if (ages.length !== value.children) {
        ctx.addIssue({
          code: "custom",
          message: "Provide an age for each child (comma-separated)",
          path: ["childrenAges"],
        });
      }
      if (ages.some((a) => !/^\d{1,2}$/.test(a) || Number(a) > 17)) {
        ctx.addIssue({ code: "custom", message: "Child ages must be 0–17", path: ["childrenAges"] });
      }
    }
  });

export function zodMessage(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Invalid input";
}

export function formStr(fd: FormData, key: string): string {
  return String(fd.get(key) ?? "").trim();
}

export function formOptStr(fd: FormData, key: string): string | null {
  const value = formStr(fd, key);
  return value.length > 0 ? value : null;
}

export function formNum(fd: FormData, key: string, fallback = 0): number {
  const raw = fd.get(key);
  if (raw === null || raw === "") return fallback;
  const n = Number(raw);
  return Number.isFinite(n) ? n : fallback;
}

export function formOptNum(fd: FormData, key: string): number | null {
  const raw = fd.get(key);
  if (raw === null || raw === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

export function formBool(fd: FormData, key: string): boolean {
  const raw = fd.get(key);
  return raw === "on" || raw === "true" || raw === "1";
}

export function isNonNegative(value: number | null): boolean {
  return value === null || (Number.isFinite(value) && value >= 0);
}
