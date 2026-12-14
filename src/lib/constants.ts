export const TRAVEL_STYLES = [
  "luxury",
  "mid-range",
  "budget",
  "camping",
  "private",
  "group",
  "family",
  "honeymoon",
  "photography",
  "adventure",
  "cultural",
  "custom",
] as const;

export const CURRENCIES: Record<string, { label: string; decimals: number }> = {
  USD: { label: "US Dollar", decimals: 2 },
  EUR: { label: "Euro", decimals: 2 },
  GBP: { label: "British Pound", decimals: 2 },
  TZS: { label: "Tanzanian Shilling", decimals: 0 },
  KES: { label: "Kenyan Shilling", decimals: 0 },
  ZAR: { label: "South African Rand", decimals: 2 },
  UGX: { label: "Ugandan Shilling", decimals: 0 },
  RWF: { label: "Rwandan Franc", decimals: 0 },
};

export const ITINERARY_STATUSES = [
  "DRAFT",
  "READY_FOR_REVIEW",
  "ISSUED",
  "CHANGES_REQUESTED",
  "ACCEPTED",
  "DECLINED",
  "BOOKING_PENDING",
  "CONFIRMED",
  "COMPLETED",
  "CANCELLED",
] as const;
export type ItineraryStatus = (typeof ITINERARY_STATUSES)[number];

export const PROPOSAL_STATUSES = [
  "ISSUED",
  "SUPERSEDED",
  "CHANGES_REQUESTED",
  "ACCEPTED",
  "DECLINED",
  "EXPIRED",
  "REVOKED",
] as const;
export type ProposalStatus = (typeof PROPOSAL_STATUSES)[number];

export const BOOKING_STATUSES = ["PENDING", "CONFIRMED", "COMPLETED", "CANCELLED"] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const PAYMENT_STATUSES = ["DUE", "PAID", "REFUNDED"] as const;

export const COST_CATEGORIES = [
  "ACCOMMODATION",
  "PARK_FEES",
  "VEHICLE",
  "GUIDE",
  "MEALS",
  "ACTIVITY",
  "TRANSFER",
  "FLIGHT",
  "SUPPLIER",
  "INSURANCE",
  "FEE",
  "OTHER",
] as const;
export type CostCategory = (typeof COST_CATEGORIES)[number];

export const BASIS_TYPES = [
  "PER_PERSON",
  "PER_ADULT",
  "PER_CHILD",
  "PER_ROOM_NIGHT",
  "PER_VEHICLE_DAY",
  "PER_GROUP",
  "PER_ACTIVITY",
  "PER_TRIP",
  "CUSTOM",
] as const;
export type Basis = (typeof BASIS_TYPES)[number];

export const LIBRARY_CATEGORIES = [
  "destination",
  "accommodation",
  "activity",
  "vehicle",
  "guide",
  "experience",
] as const;
export type LibraryCategory = (typeof LIBRARY_CATEGORIES)[number];

export const STATUS_LABELS: Record<string, string> = {
  DRAFT: "Draft",
  READY_FOR_REVIEW: "Ready for review",
  ISSUED: "Issued",
  CHANGES_REQUESTED: "Changes requested",
  ACCEPTED: "Accepted",
  DECLINED: "Declined",
  BOOKING_PENDING: "Booking pending",
  CONFIRMED: "Confirmed",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  SUPERSEDED: "Superseded",
  EXPIRED: "Expired",
  REVOKED: "Revoked",
  PENDING: "Pending",
  DUE: "Due",
  PAID: "Paid",
  REFUNDED: "Refunded",
};

export const CATEGORY_LABELS: Record<string, string> = {
  ACCOMMODATION: "Accommodation",
  PARK_FEES: "Park & conservation fees",
  VEHICLE: "Vehicle & fuel",
  GUIDE: "Guide fees",
  MEALS: "Meals",
  ACTIVITY: "Activities & excursions",
  TRANSFER: "Airport transfers",
  FLIGHT: "Flights & transport",
  SUPPLIER: "Supplier costs",
  INSURANCE: "Insurance",
  FEE: "Fees & levies",
  OTHER: "Other",
  destination: "Destination",
  accommodation: "Accommodation",
  activity: "Activity",
  vehicle: "Vehicle",
  guide: "Guide",
  experience: "Experience",
};

export const BASIS_LABELS: Record<string, string> = {
  PER_PERSON: "Per person",
  PER_ADULT: "Per adult",
  PER_CHILD: "Per child",
  PER_ROOM_NIGHT: "Per room / night",
  PER_VEHICLE_DAY: "Per vehicle / day",
  PER_GROUP: "Per group",
  PER_ACTIVITY: "Per activity",
  PER_TRIP: "Per trip",
  CUSTOM: "Custom quantity",
};

export const TANZANIA_DESTINATIONS = [
  "Arusha",
  "Tarangire National Park",
  "Lake Manyara National Park",
  "Ngorongoro Crater",
  "Serengeti National Park",
  "Mount Kilimanjaro",
  "Zanzibar",
  "Mafia Island",
  "Ruaha National Park",
  "Nyerere National Park",
  "Mahale Mountains",
  "Pemba Island",
  "Dar es Salaam",
  "Mwanza",
  "Stone Town",
];

export const OTHER_AFRICAN_DESTINATIONS = [
  "Masai Mara, Kenya",
  "Amboseli, Kenya",
  "Bwindi Impenetrable Forest, Uganda",
  "Volcanoes National Park, Rwanda",
  "Kruger National Park, South Africa",
  "Okavango Delta, Botswana",
  "Victoria Falls, Zimbabwe",
  "Etosha, Namibia",
];
