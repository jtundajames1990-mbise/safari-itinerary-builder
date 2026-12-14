import type { Client, CostItem, DayActivity, Itinerary, ItineraryDay, Operator } from "@prisma/client";
import { computePricingForItinerary } from "./itinerary-pricing";
import type { PricingResult } from "./pricing";
import { roundMoney } from "./pricing";
import { CATEGORY_LABELS } from "./constants";

export interface SnapshotDayActivity {
  name: string;
  category: string;
  time: string | null;
  durationMinutes: number | null;
  optional: boolean;
  notes: string | null;
}

export interface SnapshotDay {
  dayNumber: number;
  date: string | null;
  title: string;
  destination: string | null;
  routeDescription: string | null;
  description: string | null;
  startTime: string | null;
  endTime: string | null;
  accommodation: string | null;
  roomType: string | null;
  mealPlan: string | null;
  meals: string[];
  vehicle: string | null;
  guide: string | null;
  driveKm: number | null;
  driveMinutes: number | null;
  parkVisits: string | null;
  optionalActivities: string | null;
  includedServices: string | null;
  excludedServices: string | null;
  images: string[];
  travelerNotes: string | null;
  activities: SnapshotDayActivity[];
}

export interface SnapshotPricing {
  currency: string;
  adults: number;
  children: number;
  travelers: number;
  perTravelerSelling: number;
  totalSelling: number;
  depositPct: number;
  depositAmount: number;
  balance: number;
  discountAmount: number;
  taxRatePct: number;
  taxInclusive: boolean;
  taxAmount: number;
  optionalServices: { label: string; price: number }[];
}

export interface ProposalSnapshot {
  version: number;
  issuedAt: string;
  reference: string;
  title: string;
  introduction: string | null;
  highlights: string[];
  heroImageUrl: string | null;
  country: string;
  regions: string[];
  travelStyle: string;
  language: string;
  startDate: string | null;
  endDate: string | null;
  days: number;
  nights: number;
  operator: {
    name: string;
    email: string | null;
    phone: string | null;
    website: string | null;
    address: string | null;
    logoUrl: string | null;
    brandColor: string;
  };
  client: { name: string; email: string | null; phone: string | null } | null;
  itineraryDays: SnapshotDay[];
  pricing: SnapshotPricing;
  inclusions: string[];
  exclusions: string[];
  accommodationSummary: string | null;
  transportSummary: string | null;
  parkFeesNote: string | null;
  bookingConditions: string | null;
  paymentSchedule: string | null;
  cancellationPolicy: string | null;
  childPolicy: string | null;
  luggageGuidance: string | null;
  clothingEquipment: string | null;
  healthInfo: string | null;
  importantNotes: string | null;
  emergencyContact: string | null;
}

export interface SnapshotSource {
  itinerary: Itinerary;
  days: (ItineraryDay & { activities: DayActivity[] })[];
  costItems: CostItem[];
  client: Client | null;
  operator: Operator;
}

function lines(value: string | null | undefined): string[] {
  if (!value) return [];
  return value
    .split(/\r?\n|;/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function parseImages(json: string | null): string[] {
  if (!json) return [];
  try {
    const parsed = JSON.parse(json);
    if (Array.isArray(parsed)) return parsed.filter((v): v is string => typeof v === "string");
  } catch {
    return json
      .split(/\r?\n|,/)
      .map((s) => s.trim())
      .filter((s) => s.startsWith("http"));
  }
  return [];
}

function mealsFrom(day: ItineraryDay): string[] {
  const meals: string[] = [];
  if (day.breakfast) meals.push("Breakfast");
  if (day.lunch) meals.push("Lunch");
  if (day.dinner) meals.push("Dinner");
  if (day.packedLunch) meals.push("Packed lunch");
  return meals;
}

function highlightsFrom(source: SnapshotSource): string[] {
  const explicit = lines(source.itinerary.highlights);
  if (explicit.length > 0) return explicit;
  const seen = new Set<string>();
  for (const day of source.days) {
    const value = day.destination || day.title;
    if (value && !seen.has(value)) seen.add(value);
  }
  return Array.from(seen).slice(0, 6);
}

export function buildProposalSnapshot(
  source: SnapshotSource,
  version: number,
): { snapshot: ProposalSnapshot; pricing: PricingResult } {
  const pricing = computePricingForItinerary({
    itinerary: source.itinerary,
    operator: source.operator,
    items: source.costItems,
    dayCount: source.days.length,
  });

  const sortedDays = [...source.days].sort((a, b) => a.dayNumber - b.dayNumber);
  const markup = source.itinerary.markupPct ?? source.operator.defaultMarkupPct;
  const optionalServices = pricing.optionalLines.map((line) => ({
    label: line.label,
    price: roundMoney(line.cost * (1 + markup / 100), pricing.decimals),
  }));

  const snapshot: ProposalSnapshot = {
    version,
    issuedAt: new Date().toISOString(),
    reference: source.itinerary.reference,
    title: source.itinerary.title,
    introduction: source.itinerary.introduction,
    highlights: highlightsFrom(source),
    heroImageUrl: source.itinerary.heroImageUrl,
    country: source.itinerary.country,
    regions: (source.itinerary.regions ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    travelStyle: source.itinerary.travelStyle,
    language: source.itinerary.language,
    startDate: source.itinerary.startDate ? source.itinerary.startDate.toISOString() : null,
    endDate: source.itinerary.endDate ? source.itinerary.endDate.toISOString() : null,
    days: sortedDays.length,
    nights: Math.max(sortedDays.length - 1, 0),
    operator: {
      name: source.operator.name,
      email: source.operator.email,
      phone: source.operator.phone,
      website: source.operator.website,
      address: source.operator.address,
      logoUrl: source.operator.logoUrl,
      brandColor: source.operator.brandColor,
    },
    client: source.client
      ? { name: source.client.name, email: source.client.email, phone: source.client.phone }
      : null,
    itineraryDays: sortedDays.map((day) => ({
      dayNumber: day.dayNumber,
      date: day.date ? day.date.toISOString() : null,
      title: day.title,
      destination: day.destination,
      routeDescription: day.routeDescription,
      description: day.description,
      startTime: day.startTime,
      endTime: day.endTime,
      accommodation: day.accommodation,
      roomType: day.roomType,
      mealPlan: day.mealPlan,
      meals: mealsFrom(day),
      vehicle: day.vehicle,
      guide: day.guide,
      driveKm: day.driveKm,
      driveMinutes: day.driveMinutes,
      parkVisits: day.parkVisits,
      optionalActivities: day.optionalActivities,
      includedServices: day.includedServices,
      excludedServices: day.excludedServices,
      images: parseImages(day.imagesJson),
      travelerNotes: day.travelerNotes,
      activities: day.activities
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((a) => ({
          name: a.name,
          category: a.category,
          time: a.time,
          durationMinutes: a.durationMinutes,
          optional: a.optional,
          notes: a.notes,
        })),
    })),
    pricing: {
      currency: pricing.currency,
      adults: source.itinerary.adults,
      children: source.itinerary.children,
      travelers: pricing.travelers,
      perTravelerSelling: pricing.perTravelerSelling,
      totalSelling: pricing.totalSelling,
      depositPct: pricing.depositPct,
      depositAmount: pricing.depositAmount,
      balance: pricing.balance,
      discountAmount: pricing.discountAmount,
      taxRatePct: pricing.taxRatePct,
      taxInclusive: pricing.taxInclusive,
      taxAmount: pricing.taxAmount,
      optionalServices,
    },
    inclusions: lines(source.itinerary.inclusions),
    exclusions: lines(source.itinerary.exclusions),
    accommodationSummary: source.itinerary.accommodationSummary,
    transportSummary: source.itinerary.transportSummary,
    parkFeesNote: source.itinerary.parkFeesNote,
    bookingConditions: source.itinerary.bookingConditions,
    paymentSchedule: source.itinerary.paymentSchedule,
    cancellationPolicy: source.itinerary.cancellationPolicy,
    childPolicy: source.itinerary.childPolicy,
    luggageGuidance: source.itinerary.luggageGuidance,
    clothingEquipment: source.itinerary.clothingEquipment,
    healthInfo: source.itinerary.healthInfo,
    importantNotes: source.itinerary.importantNotes,
    emergencyContact: source.itinerary.emergencyContact,
  };

  return { snapshot, pricing };
}

export function parseSnapshot(json: string): ProposalSnapshot {
  return JSON.parse(json) as ProposalSnapshot;
}

export function clientPriceSummary(pricing: PricingResult) {
  return {
    label: CATEGORY_LABELS.OTHER,
    currency: pricing.currency,
    perTraveler: pricing.perTravelerSelling,
    total: pricing.totalSelling,
    deposit: pricing.depositAmount,
    balance: pricing.balance,
  };
}
