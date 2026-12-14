export interface ActivityDTO {
  id: string;
  name: string;
  category: string;
  time: string | null;
  durationMinutes: number | null;
  location: string | null;
  price: number | null;
  currency: string | null;
  optional: boolean;
  notes: string | null;
}

export interface DayDTO {
  id: string;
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
  breakfast: boolean;
  lunch: boolean;
  dinner: boolean;
  packedLunch: boolean;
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
  activities: ActivityDTO[];
}

export interface CostItemDTO {
  id: string;
  label: string;
  category: string;
  basis: string;
  unitPrice: number;
  quantity: number | null;
  nights: number | null;
  days: number | null;
  optional: boolean;
  notes: string | null;
}

export interface LibraryItemDTO {
  id: string;
  name: string;
  category: string;
  price: number | null;
  currency: string | null;
  isPublic: boolean;
}

export interface CopySourceDTO {
  id: string;
  label: string;
}

export interface ClientOptionDTO {
  id: string;
  name: string;
}

export interface ProposalDTO {
  id: string;
  version: number;
  status: string;
  totalSelling: number;
  currency: string;
  depositAmount: number;
  issuedAt: string;
}

export interface ShareLinkDTO {
  id: string;
  proposalId: string;
  version: number;
  createdAt: string;
  expiresAt: string | null;
  revokedAt: string | null;
  lastAccessedAt: string | null;
}

export interface FeedbackDTO {
  id: string;
  type: string;
  message: string | null;
  clientName: string | null;
  versionInt: number;
  createdAt: string;
}

export interface PricingSettingsDTO {
  markupPct: number;
  taxRatePct: number;
  taxInclusive: boolean;
  depositPct: number;
  discountType: string;
  discountValue: number;
  feeRatePct: number;
  fixedFee: number;
  perPersonFee: number;
  singleSupplement: number;
  singleTravelers: number;
  overrideTotal: number | null;
  overrideReason: string;
}
