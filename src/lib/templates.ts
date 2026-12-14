export interface TemplateActivity {
  name: string;
  category: string;
  time: string | null;
  durationMinutes: number | null;
  location: string | null;
  notes: string | null;
  optional: boolean;
}

export interface TemplateCostItem {
  dayNumber: number | null;
  category: string;
  basis: string;
  label: string;
  unitPrice: number;
  quantity: number | null;
  nights: number | null;
  days: number | null;
  optional: boolean;
  notes: string | null;
  sortOrder: number;
}

export interface TemplateDay {
  title: string;
  destination: string | null;
  routeDescription: string | null;
  description: string | null;
  accommodation: string | null;
  roomType: string | null;
  mealPlan: string | null;
  breakfast: boolean;
  lunch: boolean;
  dinner: boolean;
  packedLunch: boolean;
  vehicle: string | null;
  guide: string | null;
  driveKm: number | null;
  driveMinutes: number | null;
  includedServices: string | null;
  travelerNotes: string | null;
  activities: TemplateActivity[];
}

export interface TemplateSnapshot {
  version: 1;
  title: string;
  introduction: string | null;
  travelStyle: string;
  language: string;
  country: string;
  regions: string | null;
  heroImageUrl: string | null;
  currency: string;
  pricing: {
    markupPct: number | null;
    taxRatePct: number | null;
    taxInclusive: boolean | null;
    depositPct: number | null;
    discountType: string | null;
    discountValue: number | null;
    feeRatePct: number | null;
    fixedFee: number | null;
    perPersonFee: number | null;
    singleSupplement: number | null;
  };
  terms: {
    inclusions: string | null;
    exclusions: string | null;
    bookingConditions: string | null;
    paymentSchedule: string | null;
    cancellationPolicy: string | null;
    childPolicy: string | null;
    luggageGuidance: string | null;
    clothingEquipment: string | null;
    healthInfo: string | null;
    importantNotes: string | null;
    emergencyContact: string | null;
  };
  days: TemplateDay[];
  costItems: TemplateCostItem[];
}

export function parseTemplateSnapshot(json: string): TemplateSnapshot | null {
  try {
    const data = JSON.parse(json) as TemplateSnapshot;
    if (!data || data.version !== 1 || !Array.isArray(data.days) || data.days.length === 0) return null;
    return data;
  } catch {
    return null;
  }
}
