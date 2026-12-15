"use server";

import { headers } from "next/headers";
import { db } from "@/lib/db";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { enquirySchema, fieldErrors } from "@/lib/subscription/validation";

export interface EnquiryState {
  status: "idle" | "success" | "error";
  message?: string;
  fields?: Record<string, string>;
  values?: Record<string, string>;
}

export async function submitEnquiry(_prev: EnquiryState, formData: FormData): Promise<EnquiryState> {
  const values = {
    name: String(formData.get("name") ?? "").trim(),
    email: String(formData.get("email") ?? "").trim(),
    company: String(formData.get("company") ?? "").trim(),
    category: String(formData.get("category") ?? "").trim(),
    planInterest: String(formData.get("planInterest") ?? "").trim(),
    message: String(formData.get("message") ?? "").trim(),
  };

  const limit = rateLimit(`enquiry:${clientIp(await headers())}`, 5, 10 * 60_000);
  if (!limit.allowed) {
    return {
      status: "error",
      message: `Too many messages from this connection. Please try again in about ${Math.max(1, Math.ceil(limit.retryAfterMs / 60_000))} minutes.`,
      values,
    };
  }

  const parsed = enquirySchema.safeParse(values);
  if (!parsed.success) {
    return {
      status: "error",
      message: "Please check the highlighted fields and try again.",
      fields: fieldErrors(parsed.error),
      values,
    };
  }

  try {
    await db.platformEnquiry.create({
      data: {
        name: parsed.data.name,
        email: parsed.data.email,
        company: parsed.data.company || null,
        category: parsed.data.category || null,
        planInterest: parsed.data.planInterest || null,
        message: parsed.data.message,
      },
    });
  } catch (error) {
    console.error("[enquiry] failed to store", error);
    return {
      status: "error",
      message: "We couldn’t send your message just now. Please try again in a moment.",
      values,
    };
  }

  return {
    status: "success",
    message: "Thank you — your message has been received. Our team will reply to the email address you provided.",
  };
}
