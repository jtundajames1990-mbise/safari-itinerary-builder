"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { cancelSubscriptionAtPeriodEnd, resumeSubscription } from "@/lib/subscription/service";

export interface SubActionResult {
  ok: boolean;
  error?: string;
  message?: string;
}

export async function cancelSubscriptionAction(): Promise<SubActionResult> {
  const user = await requireUser();
  const res = await cancelSubscriptionAtPeriodEnd(user.operatorId, user.email);
  if (!res.ok) return { ok: false, error: res.error };
  revalidatePath("/subscription");
  revalidatePath("/dashboard");
  return {
    ok: true,
    message: res.immediate
      ? "Your Starter plan has been cancelled."
      : "Your plan is set to end at the close of the current period. You can resume it any time before then.",
  };
}

export async function resumeSubscriptionAction(): Promise<SubActionResult> {
  const user = await requireUser();
  const res = await resumeSubscription(user.operatorId);
  if (!res.ok) return { ok: false, error: res.error };
  revalidatePath("/subscription");
  revalidatePath("/dashboard");
  return { ok: true, message: "Welcome back — your plan will continue as normal." };
}
