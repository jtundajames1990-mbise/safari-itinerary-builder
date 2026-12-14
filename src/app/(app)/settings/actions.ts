"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import { formBool, formNum, formOptStr, formStr } from "@/lib/validation";
import { CURRENCIES } from "@/lib/constants";
import { parseWorkflow } from "@/lib/workflow";

export interface SettingsState {
  error?: string;
  success?: string;
}

export async function updateOperatorProfile(_prev: SettingsState, formData: FormData): Promise<SettingsState> {
  const user = await requireUser();
  const name = formStr(formData, "name");
  if (name.length < 2) return { error: "Company name is required." };
  const currency = formStr(formData, "currency");
  if (!(currency in CURRENCIES)) return { error: "Choose a supported currency." };
  const brandColor = formStr(formData, "brandColor") || "#1E3A2F";
  if (!/^#[0-9a-f]{6}$/i.test(brandColor)) return { error: "Brand colour must be a hex value like #1E3A2F." };
  const taxRatePct = formNum(formData, "taxRatePct");
  if (taxRatePct < 0 || taxRatePct > 100) return { error: "Tax rate must be between 0 and 100." };
  const defaultMarkupPct = formNum(formData, "defaultMarkupPct");
  if (defaultMarkupPct < 0 || defaultMarkupPct > 500) return { error: "Default markup must be between 0 and 500%." };
  const depositPct = formNum(formData, "depositPct");
  if (depositPct < 0 || depositPct > 100) return { error: "Deposit must be between 0 and 100%." };

  await db.operator.update({
    where: { id: user.operatorId },
    data: {
      name,
      email: formOptStr(formData, "email"),
      phone: formOptStr(formData, "phone"),
      website: formOptStr(formData, "website"),
      address: formOptStr(formData, "address"),
      logoUrl: formOptStr(formData, "logoUrl"),
      brandColor: brandColor.toUpperCase(),
      currency,
      taxRatePct,
      taxInclusive: formBool(formData, "taxInclusive"),
      defaultMarkupPct,
      depositPct,
      termsText: formOptStr(formData, "termsText"),
    },
  });
  await logAudit({
    operatorId: user.operatorId,
    userId: user.id,
    action: "operator.profile_updated",
    entity: "Operator",
    entityId: user.operatorId,
    detail: { name, currency },
  });
  revalidatePath("/settings");
  revalidatePath("/", "layout");
  return { success: "Company profile saved." };
}

export async function updateWorkflowSettings(_prev: SettingsState, formData: FormData): Promise<SettingsState> {
  const user = await requireUser();
  const validityRaw = formNum(formData, "proposalValidityDays");
  const validityDays = Math.round(validityRaw);
  if (!Number.isFinite(validityDays) || validityDays < 1 || validityDays > 365) {
    return { error: "Proposal validity must be between 1 and 365 days." };
  }
  const operator = await db.operator.findUniqueOrThrow({ where: { id: user.operatorId } });
  const workflow = {
    ...parseWorkflow(operator.workflowJson),
    acceptanceCreatesBooking: formBool(formData, "acceptanceCreatesBooking"),
    requiresDepositBeforeConfirm: formBool(formData, "requiresDepositBeforeConfirm"),
    proposalValidityDays: validityDays,
  };
  await db.operator.update({
    where: { id: user.operatorId },
    data: { workflowJson: JSON.stringify(workflow) },
  });
  await logAudit({
    operatorId: user.operatorId,
    userId: user.id,
    action: "operator.workflow_updated",
    entity: "Operator",
    entityId: user.operatorId,
    detail: workflow,
  });
  revalidatePath("/settings");
  return { success: "Workflow settings saved." };
}
