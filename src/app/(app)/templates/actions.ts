"use server";

import { randomBytes } from "crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import { addDays, parseDateInput } from "@/lib/dates";
import { generateReference } from "@/lib/tokens";
import { formOptStr, formStr } from "@/lib/validation";
import { parseTemplateSnapshot } from "@/lib/templates";
import type { TemplateSnapshot } from "@/lib/templates";

export interface TemplateState {
  error?: string;
  success?: string;
}

async function uniqueReference(): Promise<string> {
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const reference = generateReference();
    const exists = await db.itinerary.findUnique({ where: { reference } });
    if (!exists) return reference;
  }
  return `SAF-${new Date().getFullYear()}-${randomBytes(4).toString("hex").toUpperCase()}`;
}

export async function saveAsTemplate(_prev: TemplateState, formData: FormData): Promise<TemplateState> {
  const user = await requireUser();
  const itineraryId = formStr(formData, "itineraryId");
  if (!itineraryId) return { error: "Choose an itinerary to save." };
  const itinerary = await db.itinerary.findFirst({
    where: { id: itineraryId, operatorId: user.operatorId },
    include: {
      days: { orderBy: { dayNumber: "asc" }, include: { activities: { orderBy: { sortOrder: "asc" } } } },
      costItems: { orderBy: { sortOrder: "asc" } },
    },
  });
  if (!itinerary) return { error: "Itinerary not found." };
  if (itinerary.days.length === 0) return { error: "This itinerary has no days yet." };

  const dayNumberById = new Map(itinerary.days.map((day) => [day.id, day.dayNumber]));
  const snapshot: TemplateSnapshot = {
    version: 1,
    title: itinerary.title,
    introduction: itinerary.introduction,
    travelStyle: itinerary.travelStyle,
    language: itinerary.language,
    country: itinerary.country,
    regions: itinerary.regions,
    heroImageUrl: itinerary.heroImageUrl,
    currency: itinerary.currency,
    pricing: {
      markupPct: itinerary.markupPct,
      taxRatePct: itinerary.taxRatePct,
      taxInclusive: itinerary.taxInclusive,
      depositPct: itinerary.depositPct,
      discountType: itinerary.discountType,
      discountValue: itinerary.discountValue,
      feeRatePct: itinerary.feeRatePct,
      fixedFee: itinerary.fixedFee,
      perPersonFee: itinerary.perPersonFee,
      singleSupplement: itinerary.singleSupplement,
    },
    terms: {
      inclusions: itinerary.inclusions,
      exclusions: itinerary.exclusions,
      bookingConditions: itinerary.bookingConditions,
      paymentSchedule: itinerary.paymentSchedule,
      cancellationPolicy: itinerary.cancellationPolicy,
      childPolicy: itinerary.childPolicy,
      luggageGuidance: itinerary.luggageGuidance,
      clothingEquipment: itinerary.clothingEquipment,
      healthInfo: itinerary.healthInfo,
      importantNotes: itinerary.importantNotes,
      emergencyContact: itinerary.emergencyContact,
    },
    days: itinerary.days.map((day) => ({
      title: day.title,
      destination: day.destination,
      routeDescription: day.routeDescription,
      description: day.description,
      accommodation: day.accommodation,
      roomType: day.roomType,
      mealPlan: day.mealPlan,
      breakfast: day.breakfast,
      lunch: day.lunch,
      dinner: day.dinner,
      packedLunch: day.packedLunch,
      vehicle: day.vehicle,
      guide: day.guide,
      driveKm: day.driveKm,
      driveMinutes: day.driveMinutes,
      includedServices: day.includedServices,
      travelerNotes: day.travelerNotes,
      activities: day.activities.map((activity) => ({
        name: activity.name,
        category: activity.category,
        time: activity.time,
        durationMinutes: activity.durationMinutes,
        location: activity.location,
        notes: activity.notes,
        optional: activity.optional,
      })),
    })),
    costItems: itinerary.costItems.map((item) => ({
      dayNumber: item.dayId ? dayNumberById.get(item.dayId) ?? null : null,
      category: item.category,
      basis: item.basis,
      label: item.label,
      unitPrice: item.unitPrice,
      quantity: item.quantity,
      nights: item.nights,
      days: item.days,
      optional: item.optional,
      notes: item.notes,
      sortOrder: item.sortOrder,
    })),
  };

  const name = formOptStr(formData, "name") ?? `${itinerary.title} template`;
  const template = await db.template.create({
    data: {
      operatorId: user.operatorId,
      name,
      description: formOptStr(formData, "description"),
      durationDays: itinerary.days.length,
      snapshotJson: JSON.stringify(snapshot),
    },
  });
  await logAudit({
    operatorId: user.operatorId,
    userId: user.id,
    action: "template.created",
    entity: "Template",
    entityId: template.id,
    detail: { name, from: itinerary.reference },
  });
  revalidatePath("/templates");
  return { success: `“${name}” saved as a reusable template.` };
}

export async function createFromTemplate(
  templateId: string,
  _prev: TemplateState,
  formData: FormData,
): Promise<TemplateState> {
  const user = await requireUser();
  const template = await db.template.findFirst({ where: { id: templateId, operatorId: user.operatorId } });
  if (!template) return { error: "Template not found." };
  const snapshot = parseTemplateSnapshot(template.snapshotJson);
  if (!snapshot) return { error: "This template could not be read." };

  const startDate = parseDateInput(formStr(formData, "startDate"));
  if (!startDate) return { error: "Choose a start date." };

  const title = formOptStr(formData, "title") ?? snapshot.title;
  const reference = await uniqueReference();
  const pricing = snapshot.pricing;

  const itinerary = await db.$transaction(async (tx) => {
    const created = await tx.itinerary.create({
      data: {
        operatorId: user.operatorId,
        createdById: user.id,
        reference,
        title,
        status: "DRAFT",
        travelStyle: snapshot.travelStyle,
        language: snapshot.language,
        currency: snapshot.currency,
        country: snapshot.country,
        regions: snapshot.regions,
        introduction: snapshot.introduction,
        heroImageUrl: snapshot.heroImageUrl,
        startDate,
        endDate: addDays(startDate, snapshot.days.length - 1),
        markupPct: pricing.markupPct,
        taxRatePct: pricing.taxRatePct,
        taxInclusive: pricing.taxInclusive,
        depositPct: pricing.depositPct,
        discountType: pricing.discountType,
        discountValue: pricing.discountValue,
        feeRatePct: pricing.feeRatePct,
        fixedFee: pricing.fixedFee,
        perPersonFee: pricing.perPersonFee,
        singleSupplement: pricing.singleSupplement,
        inclusions: snapshot.terms.inclusions,
        exclusions: snapshot.terms.exclusions,
        bookingConditions: snapshot.terms.bookingConditions,
        paymentSchedule: snapshot.terms.paymentSchedule,
        cancellationPolicy: snapshot.terms.cancellationPolicy,
        childPolicy: snapshot.terms.childPolicy,
        luggageGuidance: snapshot.terms.luggageGuidance,
        clothingEquipment: snapshot.terms.clothingEquipment,
        healthInfo: snapshot.terms.healthInfo,
        importantNotes: snapshot.terms.importantNotes,
        emergencyContact: snapshot.terms.emergencyContact,
        templateSourceId: template.id,
      },
    });

    const dayIdByNumber = new Map<number, string>();
    for (const [index, day] of snapshot.days.entries()) {
      const createdDay = await tx.itineraryDay.create({
        data: {
          itineraryId: created.id,
          dayNumber: index + 1,
          date: addDays(startDate, index),
          title: day.title,
          destination: day.destination,
          routeDescription: day.routeDescription,
          description: day.description,
          accommodation: day.accommodation,
          roomType: day.roomType,
          mealPlan: day.mealPlan,
          breakfast: day.breakfast,
          lunch: day.lunch,
          dinner: day.dinner,
          packedLunch: day.packedLunch,
          vehicle: day.vehicle,
          guide: day.guide,
          driveKm: day.driveKm,
          driveMinutes: day.driveMinutes,
          includedServices: day.includedServices,
          travelerNotes: day.travelerNotes,
        },
      });
      dayIdByNumber.set(index + 1, createdDay.id);
      if (day.activities.length > 0) {
        await tx.dayActivity.createMany({
          data: day.activities.map((activity, order) => ({
            dayId: createdDay.id,
            name: activity.name,
            category: activity.category,
            time: activity.time,
            durationMinutes: activity.durationMinutes,
            location: activity.location,
            notes: activity.notes,
            optional: activity.optional,
            sortOrder: order,
          })),
        });
      }
    }

    if (snapshot.costItems.length > 0) {
      await tx.costItem.createMany({
        data: snapshot.costItems.map((item) => ({
          itineraryId: created.id,
          dayId: item.dayNumber ? dayIdByNumber.get(item.dayNumber) ?? null : null,
          category: item.category,
          basis: item.basis,
          label: item.label,
          unitPrice: item.unitPrice,
          quantity: item.quantity,
          nights: item.nights,
          days: item.days,
          optional: item.optional,
          notes: item.notes,
          sortOrder: item.sortOrder,
        })),
      });
    }

    return created;
  });

  await logAudit({
    operatorId: user.operatorId,
    userId: user.id,
    action: "itinerary.created",
    entity: "Itinerary",
    entityId: itinerary.id,
    detail: { fromTemplate: template.name, reference: itinerary.reference, days: snapshot.days.length },
  });
  redirect(`/itineraries/${itinerary.id}?tab=days`);
}

export async function deleteTemplate(templateId: string): Promise<void> {
  const user = await requireUser();
  await db.template.deleteMany({ where: { id: templateId, operatorId: user.operatorId } });
  revalidatePath("/templates");
}
