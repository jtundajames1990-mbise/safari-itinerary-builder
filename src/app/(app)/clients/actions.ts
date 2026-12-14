"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import { formOptStr, formStr } from "@/lib/validation";

export interface ClientState {
  error?: string;
  success?: string;
}

function validEmail(value: string | null): boolean {
  if (!value) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export async function createClient(_prev: ClientState, formData: FormData): Promise<ClientState> {
  const user = await requireUser();
  const name = formStr(formData, "name");
  if (name.length < 2) return { error: "Client name is required." };
  const email = formOptStr(formData, "email");
  if (!validEmail(email)) return { error: "Enter a valid email address." };

  const client = await db.client.create({
    data: {
      operatorId: user.operatorId,
      name,
      email,
      phone: formOptStr(formData, "phone"),
      country: formOptStr(formData, "country"),
      notes: formOptStr(formData, "notes"),
    },
  });
  await logAudit({
    operatorId: user.operatorId,
    userId: user.id,
    action: "client.created",
    entity: "Client",
    entityId: client.id,
    detail: { name },
  });
  revalidatePath("/clients");
  return { success: `${name} added to your client book.` };
}

export async function updateClient(
  clientId: string,
  _prev: ClientState,
  formData: FormData,
): Promise<ClientState> {
  const user = await requireUser();
  const client = await db.client.findFirst({ where: { id: clientId, operatorId: user.operatorId } });
  if (!client) return { error: "Client not found." };
  const name = formStr(formData, "name");
  if (name.length < 2) return { error: "Client name is required." };
  const email = formOptStr(formData, "email");
  if (!validEmail(email)) return { error: "Enter a valid email address." };

  await db.client.update({
    where: { id: clientId },
    data: {
      name,
      email,
      phone: formOptStr(formData, "phone"),
      country: formOptStr(formData, "country"),
      notes: formOptStr(formData, "notes"),
    },
  });
  await logAudit({
    operatorId: user.operatorId,
    userId: user.id,
    action: "client.updated",
    entity: "Client",
    entityId: clientId,
  });
  revalidatePath("/clients");
  return { success: "Client updated." };
}
