"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { addDays, daysInclusive, diffDays, parseDateInput } from "@/lib/dates";
import { logAudit } from "@/lib/audit";
import { notify, sendEmail } from "@/lib/notify";
import { generateShareToken } from "@/lib/tokens";
import { buildProposalSnapshot } from "@/lib/proposal";
import { canTransitionItinerary } from "@/lib/workflow";
import { CURRENCIES, COST_CATEGORIES, BASIS_TYPES, STATUS_LABELS } from "@/lib/constants";
import type { SessionUser } from "@/lib/rbac";
import { appBaseUrl } from "@/lib/brand";
import {
  formBool,
  formNum,
  formOptNum,
  formOptStr,
  formStr,
} from "@/lib/validation";

export interface ActionState {
  error?: string;
  success?: string;
}

export interface ShareState extends ActionState {
  url?: string;
}

async function ownedItinerary(user: SessionUser, id: string) {
  const itinerary = await db.itinerary.findFirst({ where: { id, operatorId: user.operatorId } });
  if (!itinerary) throw new Error("Itinerary not found");
  return itinerary;
}

function refresh(id: string) {
  revalidatePath(`/itineraries/${id}`);
  revalidatePath("/dashboard");
  revalidatePath("/itineraries");
}

export async function deleteItinerary(itineraryId: string): Promise<void> {
  const user = await requireUser();
  const itinerary = await ownedItinerary(user, itineraryId);
  await db.itinerary.delete({ where: { id: itineraryId } });
  await logAudit({
    operatorId: user.operatorId,
    userId: user.id,
    action: "itinerary.deleted",
    entity: "Itinerary",
    entityId: itineraryId,
    detail: { reference: itinerary.reference, title: itinerary.title },
  });
  revalidatePath("/dashboard");
  revalidatePath("/itineraries");
  redirect("/itineraries");
}

export async function updateOverview(
  itineraryId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const itinerary = await ownedItinerary(user, itineraryId);

  const title = formStr(formData, "title");
  if (title.length < 2) return { error: "Itinerary title is required." };

  const startDate = parseDateInput(formStr(formData, "startDate"));
  const endDate = parseDateInput(formStr(formData, "endDate"));
  if (!startDate || !endDate) return { error: "Arrival and departure dates are required." };
  if (endDate < startDate) return { error: "Departure cannot be before arrival." };

  const adults = formNum(formData, "adults", 2);
  const children = formNum(formData, "children", 0);
  if (adults < 1) return { error: "At least one adult is required." };
  if (children < 0) return { error: "Children cannot be negative." };
  const childrenAges = formOptStr(formData, "childrenAges");
  if (children > 0) {
    const ages = (childrenAges ?? "").split(",").map((s) => s.trim()).filter(Boolean);
    if (ages.length !== children) return { error: "Provide one age per child, comma-separated." };
  }

  const currency = formStr(formData, "currency");
  if (!(currency in CURRENCIES)) return { error: "Choose a supported currency." };

  let clientId: string | null = formOptStr(formData, "clientId");
  if (clientId) {
    const client = await db.client.findFirst({ where: { id: clientId, operatorId: user.operatorId } });
    if (!client) return { error: "Selected client was not found." };
  } else {
    const newName = formOptStr(formData, "clientName");
    if (newName) {
      const client = await db.client.create({
        data: {
          operatorId: user.operatorId,
          name: newName,
          email: formOptStr(formData, "clientEmail"),
          phone: formOptStr(formData, "clientPhone"),
        },
      });
      clientId = client.id;
    }
  }

  const totalDays = daysInclusive(startDate, endDate);
  const oldStart = itinerary.startDate;
  const delta = oldStart ? diffDays(oldStart, startDate) : 0;

  await db.$transaction(async (tx) => {
    await tx.itinerary.update({
      where: { id: itineraryId },
      data: {
        title,
        clientId,
        adults,
        children,
        childrenAges: children > 0 ? childrenAges : null,
        startDate,
        endDate,
        country: formOptStr(formData, "country") ?? "Tanzania",
        regions: formOptStr(formData, "regions"),
        travelStyle: formOptStr(formData, "travelStyle") ?? "mid-range",
        language: formOptStr(formData, "language") ?? "English",
        currency,
        introduction: formOptStr(formData, "introduction"),
        internalNotes: formOptStr(formData, "internalNotes"),
        heroImageUrl: formOptStr(formData, "heroImageUrl"),
      },
    });

    const days = await tx.itineraryDay.findMany({
      where: { itineraryId },
      orderBy: { dayNumber: "asc" },
    });

    if (delta !== 0) {
      for (const day of days) {
        if (day.date) {
          await tx.itineraryDay.update({
            where: { id: day.id },
            data: { date: addDays(day.date, delta) },
          });
        }
      }
    }

    if (days.length < totalDays) {
      const nextNumber = (days.at(-1)?.dayNumber ?? 0) + 1;
      await tx.itineraryDay.createMany({
        data: Array.from({ length: totalDays - days.length }, (_, index) => ({
          itineraryId,
          dayNumber: nextNumber + index,
          date: addDays(startDate, nextNumber + index - 1),
          title: "",
        })),
      });
    }
  });

  await logAudit({
    operatorId: user.operatorId,
    userId: user.id,
    action: "itinerary.updated",
    entity: "Itinerary",
    entityId: itineraryId,
    detail: { title, startDate: startDate.toISOString(), endDate: endDate.toISOString() },
  });

  refresh(itineraryId);
  const dayCountNow = await db.itineraryDay.count({ where: { itineraryId } });
  return {
    success:
      dayCountNow > totalDays
        ? `Saved. ${dayCountNow - totalDays} extra day card(s) exceed the trip length — remove them in the Days tab.`
        : "Trip details saved.",
  };
}

export async function updateDay(
  itineraryId: string,
  dayId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  await ownedItinerary(user, itineraryId);
  const day = await db.itineraryDay.findFirst({ where: { id: dayId, itineraryId } });
  if (!day) return { error: "Day not found." };

  const title = formStr(formData, "title");
  const images = formStr(formData, "images")
    .split(/\r?\n|,/)
    .map((s) => s.trim())
    .filter((s) => s.startsWith("http"));

  await db.itineraryDay.update({
    where: { id: dayId },
    data: {
      title,
      destination: formOptStr(formData, "destination"),
      routeDescription: formOptStr(formData, "routeDescription"),
      description: formOptStr(formData, "description"),
      startTime: formOptStr(formData, "startTime"),
      endTime: formOptStr(formData, "endTime"),
      accommodation: formOptStr(formData, "accommodation"),
      roomType: formOptStr(formData, "roomType"),
      mealPlan: formOptStr(formData, "mealPlan"),
      breakfast: formBool(formData, "breakfast"),
      lunch: formBool(formData, "lunch"),
      dinner: formBool(formData, "dinner"),
      packedLunch: formBool(formData, "packedLunch"),
      vehicle: formOptStr(formData, "vehicle"),
      guide: formOptStr(formData, "guide"),
      driveKm: formOptNum(formData, "driveKm"),
      driveMinutes: formOptNum(formData, "driveMinutes") === null ? null : Math.round(formNum(formData, "driveMinutes")),
      parkVisits: formOptStr(formData, "parkVisits"),
      optionalActivities: formOptStr(formData, "optionalActivities"),
      includedServices: formOptStr(formData, "includedServices"),
      excludedServices: formOptStr(formData, "excludedServices"),
      imagesJson: images.length > 0 ? JSON.stringify(images) : null,
      travelerNotes: formOptStr(formData, "travelerNotes"),
    },
  });

  await logAudit({
    operatorId: user.operatorId,
    userId: user.id,
    action: "day.updated",
    entity: "ItineraryDay",
    entityId: dayId,
    detail: { dayNumber: day.dayNumber },
  });

  refresh(itineraryId);
  return { success: `Day ${day.dayNumber} saved.` };
}

export async function updateRoute(
  itineraryId: string,
  dayId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  await ownedItinerary(user, itineraryId);
  const day = await db.itineraryDay.findFirst({ where: { id: dayId, itineraryId } });
  if (!day) return { error: "Day not found." };

  await db.itineraryDay.update({
    where: { id: dayId },
    data: {
      destination: formOptStr(formData, "destination"),
      routeDescription: formOptStr(formData, "routeDescription"),
      driveKm: formOptNum(formData, "driveKm"),
      driveMinutes: formOptNum(formData, "driveMinutes") === null ? null : Math.round(formNum(formData, "driveMinutes")),
    },
  });
  refresh(itineraryId);
  return { success: "Route details saved." };
}

export async function updateTerms(
  itineraryId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  await ownedItinerary(user, itineraryId);

  const field = (key: string) => formOptStr(formData, key);
  await db.itinerary.update({
    where: { id: itineraryId },
    data: {
      inclusions: field("inclusions"),
      exclusions: field("exclusions"),
      accommodationSummary: field("accommodationSummary"),
      transportSummary: field("transportSummary"),
      parkFeesNote: field("parkFeesNote"),
      bookingConditions: field("bookingConditions"),
      paymentSchedule: field("paymentSchedule"),
      cancellationPolicy: field("cancellationPolicy"),
      childPolicy: field("childPolicy"),
      luggageGuidance: field("luggageGuidance"),
      clothingEquipment: field("clothingEquipment"),
      healthInfo: field("healthInfo"),
      importantNotes: field("importantNotes"),
      emergencyContact: field("emergencyContact"),
    },
  });

  await logAudit({
    operatorId: user.operatorId,
    userId: user.id,
    action: "itinerary.terms-updated",
    entity: "Itinerary",
    entityId: itineraryId,
  });
  refresh(itineraryId);
  return { success: "Inclusions, exclusions and policies saved." };
}

export async function updatePricingSettings(
  itineraryId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  await ownedItinerary(user, itineraryId);

  const markupPct = formNum(formData, "markupPct", 0);
  const taxRatePct = formNum(formData, "taxRatePct", 0);
  const depositPct = formNum(formData, "depositPct", 0);
  const feeRatePct = formNum(formData, "feeRatePct", 0);
  const fixedFee = formNum(formData, "fixedFee", 0);
  const perPersonFee = formNum(formData, "perPersonFee", 0);
  const singleSupplement = formNum(formData, "singleSupplement", 0);
  const singleTravelers = Math.round(formNum(formData, "singleTravelers", 0));
  const discountValue = formNum(formData, "discountValue", 0);
  const discountType = formOptStr(formData, "discountType");
  const overrideTotal = formOptNum(formData, "overrideTotal");
  const overrideReason = formOptStr(formData, "overrideReason");

  const numbers = [markupPct, taxRatePct, depositPct, feeRatePct, fixedFee, perPersonFee, singleSupplement, discountValue];
  if (numbers.some((n) => !Number.isFinite(n) || n < 0)) return { error: "Amounts cannot be negative." };
  if (taxRatePct > 100) return { error: "Tax rate must be 100% or less." };
  if (depositPct > 100) return { error: "Deposit cannot exceed 100%." };
  if (overrideTotal !== null && overrideTotal < 0) return { error: "Override amount cannot be negative." };
  if (overrideTotal !== null && !overrideReason) {
    return { error: "An override requires a recorded reason." };
  }

  await db.itinerary.update({
    where: { id: itineraryId },
    data: {
      markupPct,
      taxRatePct,
      taxInclusive: formBool(formData, "taxInclusive"),
      depositPct,
      discountType: discountValue > 0 ? discountType ?? "PERCENT" : null,
      discountValue: discountValue > 0 ? discountValue : null,
      feeRatePct,
      fixedFee,
      perPersonFee,
      singleSupplement: singleSupplement > 0 ? singleSupplement : null,
      singleTravelers: singleTravelers > 0 ? singleTravelers : null,
      overrideTotal,
      overrideReason: overrideTotal !== null ? overrideReason : null,
    },
  });

  await logAudit({
    operatorId: user.operatorId,
    userId: user.id,
    action: "itinerary.pricing-updated",
    entity: "Itinerary",
    entityId: itineraryId,
    detail: { markupPct, taxRatePct, depositPct, overrideTotal },
  });
  refresh(itineraryId);
  return { success: "Pricing settings saved." };
}

export async function addCostItem(
  itineraryId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  await ownedItinerary(user, itineraryId);

  const label = formStr(formData, "label");
  if (!label) return { error: "Give the cost item a label." };
  const category = formStr(formData, "category");
  const basis = formStr(formData, "basis");
  if (!COST_CATEGORIES.includes(category as (typeof COST_CATEGORIES)[number])) {
    return { error: "Choose a valid cost category." };
  }
  if (!BASIS_TYPES.includes(basis as (typeof BASIS_TYPES)[number])) {
    return { error: "Choose a valid pricing basis." };
  }
  const unitPrice = formNum(formData, "unitPrice", 0);
  if (unitPrice < 0) return { error: "Unit price cannot be negative." };

  const count = await db.costItem.count({ where: { itineraryId } });
  const item = await db.costItem.create({
    data: {
      itineraryId,
      label,
      category,
      basis,
      unitPrice,
      quantity: formOptNum(formData, "quantity"),
      nights: formOptNum(formData, "nights"),
      days: formOptNum(formData, "days"),
      optional: formBool(formData, "optional"),
      notes: formOptStr(formData, "notes"),
      sortOrder: count,
    },
  });

  await logAudit({
    operatorId: user.operatorId,
    userId: user.id,
    action: "cost.created",
    entity: "CostItem",
    entityId: item.id,
    detail: { label, basis, unitPrice },
  });
  refresh(itineraryId);
  return { success: `Added “${label}”.` };
}

export async function updateCostItem(
  itineraryId: string,
  itemId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  await ownedItinerary(user, itineraryId);
  const item = await db.costItem.findFirst({ where: { id: itemId, itineraryId } });
  if (!item) return { error: "Cost item not found." };

  const label = formStr(formData, "label");
  if (!label) return { error: "Give the cost item a label." };
  const unitPrice = formNum(formData, "unitPrice", 0);
  if (unitPrice < 0) return { error: "Unit price cannot be negative." };

  await db.costItem.update({
    where: { id: itemId },
    data: {
      label,
      category: formStr(formData, "category") || item.category,
      basis: formStr(formData, "basis") || item.basis,
      unitPrice,
      quantity: formOptNum(formData, "quantity"),
      nights: formOptNum(formData, "nights"),
      days: formOptNum(formData, "days"),
      optional: formBool(formData, "optional"),
      notes: formOptStr(formData, "notes"),
    },
  });
  await logAudit({
    operatorId: user.operatorId,
    userId: user.id,
    action: "cost.updated",
    entity: "CostItem",
    entityId: itemId,
  });
  refresh(itineraryId);
  return { success: "Cost item updated." };
}

export async function deleteCostItem(itineraryId: string, itemId: string): Promise<void> {
  const user = await requireUser();
  await ownedItinerary(user, itineraryId);
  const result = await db.costItem.deleteMany({ where: { id: itemId, itineraryId } });
  if (result.count > 0) {
    await logAudit({
      operatorId: user.operatorId,
      userId: user.id,
      action: "cost.deleted",
      entity: "CostItem",
      entityId: itemId,
    });
  }
  refresh(itineraryId);
}

export async function addDay(itineraryId: string): Promise<void> {
  const user = await requireUser();
  const itinerary = await ownedItinerary(user, itineraryId);
  const days = await db.itineraryDay.findMany({
    where: { itineraryId },
    orderBy: { dayNumber: "desc" },
    take: 1,
  });
  const last = days[0];
  const dayNumber = (last?.dayNumber ?? 0) + 1;
  const date = last?.date ? addDays(last.date, 1) : itinerary.startDate ? addDays(itinerary.startDate, dayNumber - 1) : null;
  await db.itineraryDay.create({ data: { itineraryId, dayNumber, date, title: "" } });
  refresh(itineraryId);
}

export async function deleteDay(itineraryId: string, dayId: string): Promise<void> {
  const user = await requireUser();
  await ownedItinerary(user, itineraryId);
  const day = await db.itineraryDay.findFirst({ where: { id: dayId, itineraryId } });
  if (!day) return;

  await db.$transaction(async (tx) => {
    await tx.itineraryDay.delete({ where: { id: dayId } });
    const later = await tx.itineraryDay.findMany({
      where: { itineraryId, dayNumber: { gt: day.dayNumber } },
      orderBy: { dayNumber: "asc" },
    });
    for (const row of later) {
      await tx.itineraryDay.update({ where: { id: row.id }, data: { dayNumber: row.dayNumber - 1 } });
    }
  });

  await logAudit({
    operatorId: user.operatorId,
    userId: user.id,
    action: "day.deleted",
    entity: "ItineraryDay",
    entityId: dayId,
    detail: { dayNumber: day.dayNumber },
  });
  refresh(itineraryId);
}

export async function moveDay(itineraryId: string, dayId: string, direction: "up" | "down"): Promise<void> {
  const user = await requireUser();
  await ownedItinerary(user, itineraryId);
  const days = await db.itineraryDay.findMany({ where: { itineraryId }, orderBy: { dayNumber: "asc" } });
  const index = days.findIndex((d) => d.id === dayId);
  if (index === -1) return;
  const swapIndex = direction === "up" ? index - 1 : index + 1;
  if (swapIndex < 0 || swapIndex >= days.length) return;

  const a = days[index];
  const b = days[swapIndex];
  const temp = -1;

  await db.$transaction(async (tx) => {
    await tx.itineraryDay.update({ where: { id: a.id }, data: { dayNumber: temp } });
    await tx.itineraryDay.update({ where: { id: b.id }, data: { dayNumber: a.dayNumber } });
    await tx.itineraryDay.update({ where: { id: a.id }, data: { dayNumber: b.dayNumber } });
  });

  refresh(itineraryId);
}

export async function duplicateDay(itineraryId: string, dayId: string): Promise<void> {
  const user = await requireUser();
  await ownedItinerary(user, itineraryId);
  const day = await db.itineraryDay.findFirst({
    where: { id: dayId, itineraryId },
    include: { activities: true },
  });
  if (!day) return;

  await db.$transaction(async (tx) => {
    const later = await tx.itineraryDay.findMany({
      where: { itineraryId, dayNumber: { gt: day.dayNumber } },
      orderBy: { dayNumber: "desc" },
    });
    for (const row of later) {
      await tx.itineraryDay.update({ where: { id: row.id }, data: { dayNumber: row.dayNumber + 1 } });
    }
    const copy = await tx.itineraryDay.create({
      data: {
        itineraryId,
        dayNumber: day.dayNumber + 1,
        date: day.date ? addDays(day.date, 1) : null,
        title: day.title ? `${day.title} (copy)` : "",
        destination: day.destination,
        routeDescription: day.routeDescription,
        description: day.description,
        startTime: day.startTime,
        endTime: day.endTime,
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
        parkVisits: day.parkVisits,
        optionalActivities: day.optionalActivities,
        includedServices: day.includedServices,
        excludedServices: day.excludedServices,
        imagesJson: day.imagesJson,
        travelerNotes: day.travelerNotes,
      },
    });
    if (day.activities.length > 0) {
      await tx.dayActivity.createMany({
        data: day.activities.map((activity) => ({
          dayId: copy.id,
          name: activity.name,
          category: activity.category,
          time: activity.time,
          durationMinutes: activity.durationMinutes,
          location: activity.location,
          price: activity.price,
          currency: activity.currency,
          optional: activity.optional,
          sortOrder: activity.sortOrder,
          notes: activity.notes,
        })),
      });
    }
  });

  await logAudit({
    operatorId: user.operatorId,
    userId: user.id,
    action: "day.duplicated",
    entity: "ItineraryDay",
    entityId: dayId,
    detail: { dayNumber: day.dayNumber },
  });
  refresh(itineraryId);
}

export async function copyDayFromItinerary(
  itineraryId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  await ownedItinerary(user, itineraryId);
  const sourceDayId = formStr(formData, "sourceDayId");
  if (!sourceDayId) return { error: "Choose a day to copy." };

  const source = await db.itineraryDay.findFirst({
    where: { id: sourceDayId, itinerary: { operatorId: user.operatorId } },
    include: { activities: true },
  });
  if (!source) return { error: "Source day not found." };

  const days = await db.itineraryDay.findMany({
    where: { itineraryId },
    orderBy: { dayNumber: "desc" },
    take: 1,
  });
  const last = days[0];

  await db.itineraryDay.create({
    data: {
      itineraryId,
      dayNumber: (last?.dayNumber ?? 0) + 1,
      date: last?.date ? addDays(last.date, 1) : null,
      title: source.title ? `${source.title} (copied)` : "",
      destination: source.destination,
      routeDescription: source.routeDescription,
      description: source.description,
      startTime: source.startTime,
      endTime: source.endTime,
      accommodation: source.accommodation,
      roomType: source.roomType,
      mealPlan: source.mealPlan,
      breakfast: source.breakfast,
      lunch: source.lunch,
      dinner: source.dinner,
      packedLunch: source.packedLunch,
      vehicle: source.vehicle,
      guide: source.guide,
      driveKm: source.driveKm,
      driveMinutes: source.driveMinutes,
      parkVisits: source.parkVisits,
      optionalActivities: source.optionalActivities,
      includedServices: source.includedServices,
      excludedServices: source.excludedServices,
      imagesJson: source.imagesJson,
      travelerNotes: source.travelerNotes,
      activities: {
        create: source.activities.map((activity) => ({
          name: activity.name,
          category: activity.category,
          time: activity.time,
          durationMinutes: activity.durationMinutes,
          location: activity.location,
          price: activity.price,
          currency: activity.currency,
          optional: activity.optional,
          sortOrder: activity.sortOrder,
          notes: activity.notes,
        })),
      },
    },
  });

  await logAudit({
    operatorId: user.operatorId,
    userId: user.id,
    action: "day.copied",
    entity: "ItineraryDay",
    entityId: sourceDayId,
    detail: { fromItineraryId: source.itineraryId, toItineraryId: itineraryId },
  });
  refresh(itineraryId);
  return { success: "Day copied to the end of the itinerary." };
}

export async function addActivity(
  itineraryId: string,
  dayId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  await ownedItinerary(user, itineraryId);
  const day = await db.itineraryDay.findFirst({ where: { id: dayId, itineraryId } });
  if (!day) return { error: "Day not found." };

  const name = formStr(formData, "name");
  if (!name) return { error: "Activity name is required." };

  const count = await db.dayActivity.count({ where: { dayId } });
  await db.dayActivity.create({
    data: {
      dayId,
      name,
      category: formStr(formData, "category") || "activity",
      time: formOptStr(formData, "time"),
      durationMinutes: formOptNum(formData, "durationMinutes") === null ? null : Math.round(formNum(formData, "durationMinutes")),
      location: formOptStr(formData, "location"),
      price: formOptNum(formData, "price"),
      currency: formOptStr(formData, "currency"),
      optional: formBool(formData, "optional"),
      sortOrder: count,
      notes: formOptStr(formData, "notes"),
    },
  });
  refresh(itineraryId);
  return { success: "Activity added." };
}

export async function addActivityFromLibrary(itineraryId: string, dayId: string, formData: FormData): Promise<void> {
  const user = await requireUser();
  await ownedItinerary(user, itineraryId);
  const day = await db.itineraryDay.findFirst({ where: { id: dayId, itineraryId } });
  if (!day) return;
  const libraryId = formStr(formData, "libraryItemId");
  if (!libraryId) return;

  const item = await db.libraryItem.findFirst({
    where: {
      id: libraryId,
      active: true,
      OR: [{ isPublic: true }, { operatorId: user.operatorId }],
    },
  });
  if (!item) return;

  const count = await db.dayActivity.count({ where: { dayId } });
  await db.dayActivity.create({
    data: {
      dayId,
      name: item.name,
      category: item.category,
      time: null,
      durationMinutes: item.durationMinutes,
      location: item.location,
      price: item.price,
      currency: item.currency,
      optional: false,
      sortOrder: count,
      notes: item.notes,
    },
  });
  refresh(itineraryId);
}

export async function deleteActivity(itineraryId: string, activityId: string): Promise<void> {
  const user = await requireUser();
  const activity = await db.dayActivity.findFirst({
    where: { id: activityId, day: { itineraryId, itinerary: { operatorId: user.operatorId } } },
  });
  if (!activity) return;
  await db.dayActivity.delete({ where: { id: activityId } });
  refresh(itineraryId);
}

export async function markReadyForReview(itineraryId: string): Promise<void> {
  const user = await requireUser();
  const itinerary = await ownedItinerary(user, itineraryId);
  if (!canTransitionItinerary(itinerary.status, "READY_FOR_REVIEW")) return;
  await db.itinerary.update({ where: { id: itineraryId }, data: { status: "READY_FOR_REVIEW" } });
  await logAudit({
    operatorId: user.operatorId,
    userId: user.id,
    action: "itinerary.ready-for-review",
    entity: "Itinerary",
    entityId: itineraryId,
  });
  refresh(itineraryId);
}

export async function issueProposal(itineraryId: string, _prev: ActionState, _formData: FormData): Promise<ActionState> {
  void _prev;
  void _formData;
  const user = await requireUser();
  const itinerary = await db.itinerary.findFirst({
    where: { id: itineraryId, operatorId: user.operatorId },
    include: {
      operator: true,
      client: true,
      days: { include: { activities: { orderBy: { sortOrder: "asc" } } }, orderBy: { dayNumber: "asc" } },
      costItems: true,
    },
  });
  if (!itinerary) return { error: "Itinerary not found." };

  if (!itinerary.startDate || !itinerary.endDate) {
    return { error: "Set arrival and departure dates before issuing a proposal." };
  }
  if (itinerary.days.length === 0) {
    return { error: "Add at least one day before issuing a proposal." };
  }
  if (itinerary.costItems.length === 0) {
    return { error: "Add cost items so the proposal carries a price." };
  }
  if (itinerary.overrideTotal !== null && !itinerary.overrideReason) {
    return { error: "Record a reason for the price override before issuing." };
  }
  if (!canTransitionItinerary(itinerary.status, "ISSUED")) {
    return { error: `A proposal cannot be issued from “${STATUS_LABELS[itinerary.status] ?? itinerary.status}”.` };
  }

  const last = await db.proposal.findFirst({ where: { itineraryId }, orderBy: { version: "desc" } });
  const version = (last?.version ?? 0) + 1;
  const { snapshot, pricing } = buildProposalSnapshot(
    {
      itinerary,
      days: itinerary.days,
      costItems: itinerary.costItems,
      client: itinerary.client,
      operator: itinerary.operator,
    },
    version,
  );

  if (pricing.totalSelling <= 0) {
    return { error: "Pricing totals zero — check your cost items before issuing." };
  }

  await db.$transaction(async (tx) => {
    await tx.proposal.updateMany({
      where: { itineraryId, status: { in: ["ISSUED", "CHANGES_REQUESTED"] } },
      data: { status: "SUPERSEDED" },
    });
    await tx.proposal.create({
      data: {
        itineraryId,
        operatorId: user.operatorId,
        version,
        status: "ISSUED",
        snapshotJson: JSON.stringify(snapshot),
        totalSelling: pricing.totalSelling,
        currency: pricing.currency,
        depositAmount: pricing.depositAmount,
      },
    });
    await tx.itinerary.update({
      where: { id: itineraryId },
      data: { status: "ISSUED", issuedAt: new Date() },
    });
  });

  await logAudit({
    operatorId: user.operatorId,
    userId: user.id,
    action: "proposal.issued",
    entity: "Proposal",
    entityId: `${itineraryId}:v${version}`,
    detail: { version, totalSelling: pricing.totalSelling, currency: pricing.currency },
  });
  await notify({
    operatorId: user.operatorId,
    type: "PROPOSAL_ISSUED",
    title: `Proposal v${version} issued`,
    body: `${itinerary.title} (${itinerary.reference}) — ${pricing.currency} ${pricing.totalSelling}`,
    entityType: "Itinerary",
    entityId: itineraryId,
    dedupeKey: `proposal-issued:${itineraryId}:v${version}`,
  });
  if (itinerary.client?.email) {
    await sendEmail(
      itinerary.client.email,
      `Your safari proposal — ${itinerary.title}`,
      `Proposal v${version} for ${itinerary.reference} is ready. Share the secure link from your workspace.`,
    );
  }

  refresh(itineraryId);
  return { success: `Proposal version ${version} issued. Create a secure share link below.` };
}

export async function createShareLink(
  itineraryId: string,
  proposalId: string,
  _prev: ShareState,
  formData: FormData,
): Promise<ShareState> {
  const user = await requireUser();
  await ownedItinerary(user, itineraryId);
  const proposal = await db.proposal.findFirst({ where: { id: proposalId, itineraryId, operatorId: user.operatorId } });
  if (!proposal) return { error: "Proposal not found." };

  const expiryDays = formNum(formData, "expiryDays", 14);
  const validExpiry = [0, 7, 14, 30].includes(expiryDays) ? expiryDays : 14;
  const { raw, hash } = generateShareToken();
  const expiresAt = validExpiry > 0 ? new Date(Date.now() + validExpiry * 86_400_000) : null;

  await db.proposalShareToken.create({ data: { proposalId, tokenHash: hash, expiresAt } });
  await logAudit({
    operatorId: user.operatorId,
    userId: user.id,
    action: "proposal.share-link-created",
    entity: "ProposalShareToken",
    entityId: proposalId,
    detail: { version: proposal.version, expiresAt: expiresAt?.toISOString() ?? null },
  });

  const base = appBaseUrl();
  revalidatePath(`/itineraries/${itineraryId}`);
  return {
    success: "Secure link created. Copy it now — for safety the raw link is only shown once.",
    url: `${base}/p/${raw}`,
  };
}

export async function revokeShareLink(itineraryId: string, tokenId: string): Promise<void> {
  const user = await requireUser();
  await ownedItinerary(user, itineraryId);
  const token = await db.proposalShareToken.findFirst({
    where: { id: tokenId, proposal: { itineraryId, operatorId: user.operatorId } },
  });
  if (!token) return;
  await db.proposalShareToken.update({ where: { id: tokenId }, data: { revokedAt: new Date() } });
  await logAudit({
    operatorId: user.operatorId,
    userId: user.id,
    action: "proposal.share-link-revoked",
    entity: "ProposalShareToken",
    entityId: tokenId,
  });
  revalidatePath(`/itineraries/${itineraryId}`);
}

export async function createBookingForItinerary(itineraryId: string): Promise<void> {
  const user = await requireUser();
  await ownedItinerary(user, itineraryId);
  const exists = await db.booking.findFirst({ where: { itineraryId, status: { not: "CANCELLED" } } });
  if (exists) {
    redirect(`/bookings/${exists.id}`);
  }
  const latest = await db.proposal.findFirst({
    where: { itineraryId, status: { in: ["ACCEPTED", "ISSUED"] } },
    orderBy: { version: "desc" },
  });
  if (!latest) return;
  const booking = await db.booking.create({
    data: {
      operatorId: user.operatorId,
      itineraryId,
      proposalId: latest.id,
      status: "PENDING",
      totalAmount: latest.totalSelling,
      depositAmount: latest.depositAmount,
      currency: latest.currency,
    },
  });
  await db.itinerary.update({ where: { id: itineraryId }, data: { status: "BOOKING_PENDING" } });
  await logAudit({
    operatorId: user.operatorId,
    userId: user.id,
    action: "booking.created",
    entity: "Booking",
    entityId: booking.id,
    detail: { itineraryId, proposalVersion: latest.version },
  });
  refresh(itineraryId);
  revalidatePath("/bookings");
  redirect(`/bookings/${booking.id}`);
}
