"use server";

import { randomBytes } from "crypto";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { addDays, daysInclusive, parseDateInput } from "@/lib/dates";
import { generateReference } from "@/lib/tokens";
import { tripInfoSchema, zodMessage } from "@/lib/validation";
import { logAudit } from "@/lib/audit";

export interface CreateState {
  error?: string;
}

async function uniqueReference(): Promise<string> {
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const reference = generateReference();
    const exists = await db.itinerary.findUnique({ where: { reference } });
    if (!exists) return reference;
  }
  return `SAF-${new Date().getFullYear()}-${randomBytes(4).toString("hex").toUpperCase()}`;
}

export async function createItineraryAction(
  _prev: CreateState,
  formData: FormData,
): Promise<CreateState> {
  const user = await requireUser();

  const parsed = tripInfoSchema.safeParse({
    title: formData.get("title") ?? "",
    clientId: formData.get("clientId") ?? "",
    clientName: formData.get("clientName") ?? "",
    clientEmail: formData.get("clientEmail") ?? "",
    clientPhone: formData.get("clientPhone") ?? "",
    adults: formData.get("adults") ?? "2",
    children: formData.get("children") ?? "0",
    childrenAges: formData.get("childrenAges") ?? "",
    startDate: formData.get("startDate") ?? "",
    endDate: formData.get("endDate") ?? "",
    country: formData.get("country") ?? "Tanzania",
    regions: formData.get("regions") ?? "",
    travelStyle: formData.get("travelStyle") ?? "mid-range",
    language: formData.get("language") ?? "English",
    currency: formData.get("currency") ?? "USD",
    introduction: formData.get("introduction") ?? "",
    internalNotes: formData.get("internalNotes") ?? "",
    heroImageUrl: formData.get("heroImageUrl") ?? "",
  });
  if (!parsed.success) return { error: zodMessage(parsed.error) };
  const input = parsed.data;

  const startDate = parseDateInput(input.startDate);
  const endDate = parseDateInput(input.endDate);
  if (!startDate || !endDate) return { error: "Please provide valid arrival and departure dates." };

  let clientId: string | null = input.clientId || null;
  if (clientId) {
    const client = await db.client.findFirst({ where: { id: clientId, operatorId: user.operatorId } });
    if (!client) return { error: "Selected client was not found in your workspace." };
  }

  const reference = await uniqueReference();
  const totalDays = daysInclusive(startDate, endDate);

  const itinerary = await db.$transaction(async (tx) => {
    if (!clientId && input.clientName) {
      const client = await tx.client.create({
        data: {
          operatorId: user.operatorId,
          name: input.clientName,
          email: input.clientEmail || null,
          phone: input.clientPhone || null,
        },
      });
      clientId = client.id;
    }

    const created = await tx.itinerary.create({
      data: {
        operatorId: user.operatorId,
        clientId,
        createdById: user.id,
        reference,
        title: input.title,
        travelStyle: input.travelStyle,
        language: input.language,
        currency: input.currency,
        country: input.country,
        regions: input.regions || null,
        adults: input.adults,
        children: input.children,
        childrenAges: input.children > 0 ? input.childrenAges ?? null : null,
        startDate,
        endDate,
        introduction: input.introduction || null,
        internalNotes: input.internalNotes || null,
        heroImageUrl: input.heroImageUrl || null,
        status: "DRAFT",
      },
    });

    await tx.itineraryDay.createMany({
      data: Array.from({ length: totalDays }, (_, index) => ({
        itineraryId: created.id,
        dayNumber: index + 1,
        date: addDays(startDate, index),
        title: "",
      })),
    });

    return created;
  });

  await logAudit({
    operatorId: user.operatorId,
    userId: user.id,
    action: "itinerary.created",
    entity: "Itinerary",
    entityId: itinerary.id,
    detail: { reference: itinerary.reference, title: itinerary.title, days: totalDays },
  });

  redirect(`/itineraries/${itinerary.id}?tab=days`);
}
