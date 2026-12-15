import { z } from "zod";
import { PROVIDER_CATEGORY_IDS } from "./catalog";

const optionalText = (max: number) => z.string().trim().max(max).optional().or(z.literal(""));

/** Billing contact captured at checkout (stored on the order and the invoice). */
export const billingSchema = z.object({
  billingName: z.string().trim().min(2, "Full name is required").max(120),
  billingEmail: z.string().trim().toLowerCase().email("Enter a valid billing email").max(200),
  billingPhone: optionalText(40),
  billingCompany: optionalText(140),
  billingAddress: optionalText(240),
  billingCountry: z.string().trim().min(2, "Country is required").max(80),
  billingTaxId: optionalText(60),
});

export const checkoutSchema = billingSchema.extend({
  termsAccepted: z.literal(true, {
    errorMap: () => ({ message: "Please accept the terms and renewal conditions to continue" }),
  }),
});

export type BillingFormValues = z.infer<typeof billingSchema>;

export const bankReferenceSchema = z.object({
  reference: z.string().trim().min(3, "Enter the bank transfer reference").max(140),
});

export const enquirySchema = z.object({
  name: z.string().trim().min(2, "Your name is required").max(120),
  email: z.string().trim().toLowerCase().email("Enter a valid email").max(200),
  company: optionalText(140),
  category: z
    .string()
    .trim()
    .optional()
    .refine((v) => !v || (PROVIDER_CATEGORY_IDS as string[]).includes(v), "Choose a valid category"),
  planInterest: optionalText(80),
  message: z.string().trim().min(10, "Tell us a little more (at least 10 characters)").max(4000),
});

export const onboardingAccountSchema = z.object({
  name: z.string().trim().min(2, "Your full name is required").max(120),
  email: z.string().trim().toLowerCase().email("Enter a valid email").max(200),
  password: z.string().min(8, "Password must be at least 8 characters").max(200),
  phone: optionalText(40),
  businessName: z.string().trim().min(2, "Business or trading name is required").max(140),
});

export const onboardingProfileSchema = z.object({
  businessName: z.string().trim().min(2, "Business or trading name is required").max(140),
  category: z.enum(PROVIDER_CATEGORY_IDS as [string, ...string[]], {
    errorMap: () => ({ message: "Choose your provider category" }),
  }),
  headline: z.string().trim().min(6, "Write a short professional headline").max(120),
  bio: z.string().trim().min(30, "Tell travellers about your business (at least 30 characters)").max(900),
  city: z.string().trim().min(2, "Town or city is required").max(80),
  region: z.string().trim().min(2, "Region is required").max(80),
  languages: optionalText(160),
  website: z
    .string()
    .trim()
    .optional()
    .or(z.literal(""))
    .refine((v) => !v || /^https?:\/\/[^\s]+\.[^\s]+$/i.test(v), "Enter a valid website URL (https://…)"),
});

export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key === "string" && !out[key]) out[key] = issue.message;
  }
  return out;
}
