"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import { formBool, formNum, formOptNum, formOptStr, formStr } from "@/lib/validation";
import { CURRENCIES, LIBRARY_CATEGORIES } from "@/lib/constants";
import { checkListingAllowance } from "@/lib/subscription/service";

export interface LibraryState {
  error?: string;
  success?: string;
}

export async function createLibraryItem(_prev: LibraryState, formData: FormData): Promise<LibraryState> {
  const user = await requireUser();
  const name = formStr(formData, "name");
  const category = formStr(formData, "category");
  if (name.length < 2) return { error: "Give the item a name." };
  if (!LIBRARY_CATEGORIES.includes(category as (typeof LIBRARY_CATEGORIES)[number])) {
    return { error: "Choose a valid category." };
  }
  const currency = formOptStr(formData, "currency");
  if (currency && !(currency in CURRENCIES)) return { error: "Unsupported currency." };

  const allowance = await checkListingAllowance(user.operatorId, "create");
  if (!allowance.ok) return { error: allowance.error };

  const item = await db.libraryItem.create({
    data: {
      operatorId: user.operatorId,
      isPublic: false,
      category,
      name,
      description: formOptStr(formData, "description"),
      location: formOptStr(formData, "location"),
      imageUrl: formOptStr(formData, "imageUrl"),
      durationMinutes: formOptNum(formData, "durationMinutes") === null ? null : Math.round(formNum(formData, "durationMinutes")),
      price: formOptNum(formData, "price"),
      currency,
      supplierName: formOptStr(formData, "supplierName"),
      supplierContact: formOptStr(formData, "supplierContact"),
      inclusions: formOptStr(formData, "inclusions"),
      notes: formOptStr(formData, "notes"),
      active: formBool(formData, "active"),
    },
  });
  await logAudit({
    operatorId: user.operatorId,
    userId: user.id,
    action: "library.created",
    entity: "LibraryItem",
    entityId: item.id,
    detail: { name, category },
  });
  revalidatePath("/library");
  return { success: `“${name}” added to your library.` };
}

export async function updateLibraryItem(
  itemId: string,
  _prev: LibraryState,
  formData: FormData,
): Promise<LibraryState> {
  const user = await requireUser();
  const item = await db.libraryItem.findFirst({ where: { id: itemId, operatorId: user.operatorId } });
  if (!item) return { error: "You can only edit items your company created." };
  const name = formStr(formData, "name");
  if (name.length < 2) return { error: "Give the item a name." };
  const category = formStr(formData, "category") || item.category;
  if (!LIBRARY_CATEGORIES.includes(category as (typeof LIBRARY_CATEGORIES)[number])) {
    return { error: "Choose a valid category." };
  }
  const currency = formOptStr(formData, "currency");
  if (currency && !(currency in CURRENCIES)) return { error: "Unsupported currency." };

  const nextActive = formBool(formData, "active");
  if (!item.active && nextActive) {
    const allowance = await checkListingAllowance(user.operatorId, "activate");
    if (!allowance.ok) return { error: allowance.error };
  }

  await db.libraryItem.update({
    where: { id: itemId },
    data: {
      category,
      name,
      description: formOptStr(formData, "description"),
      location: formOptStr(formData, "location"),
      imageUrl: formOptStr(formData, "imageUrl"),
      durationMinutes: formOptNum(formData, "durationMinutes") === null ? null : Math.round(formNum(formData, "durationMinutes")),
      price: formOptNum(formData, "price"),
      currency,
      supplierName: formOptStr(formData, "supplierName"),
      supplierContact: formOptStr(formData, "supplierContact"),
      inclusions: formOptStr(formData, "inclusions"),
      notes: formOptStr(formData, "notes"),
      active: nextActive,
    },
  });
  await logAudit({
    operatorId: user.operatorId,
    userId: user.id,
    action: "library.updated",
    entity: "LibraryItem",
    entityId: itemId,
  });
  revalidatePath("/library");
  return { success: "Library item updated." };
}

export async function toggleLibraryItem(itemId: string): Promise<void> {
  const user = await requireUser();
  const item = await db.libraryItem.findFirst({ where: { id: itemId, operatorId: user.operatorId } });
  if (!item) return;
  if (!item.active) {
    const allowance = await checkListingAllowance(user.operatorId, "activate");
    if (!allowance.ok) redirect(`/library?limit=${encodeURIComponent(allowance.error)}`);
  }
  await db.libraryItem.update({ where: { id: itemId }, data: { active: !item.active } });
  revalidatePath("/library");
}
