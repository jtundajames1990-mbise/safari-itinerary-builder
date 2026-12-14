import type { BookingStatus, ItineraryStatus } from "./constants";

const ITINERARY_TRANSITIONS: Record<ItineraryStatus, ItineraryStatus[]> = {
  DRAFT: ["READY_FOR_REVIEW", "ISSUED", "CANCELLED"],
  READY_FOR_REVIEW: ["ISSUED", "DRAFT", "CANCELLED"],
  ISSUED: ["CHANGES_REQUESTED", "ACCEPTED", "DECLINED", "ISSUED", "CANCELLED"],
  CHANGES_REQUESTED: ["ISSUED", "DECLINED", "CANCELLED"],
  ACCEPTED: ["BOOKING_PENDING", "CONFIRMED", "CANCELLED"],
  DECLINED: ["DRAFT", "CANCELLED"],
  BOOKING_PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
};

export function canTransitionItinerary(from: string, to: string): boolean {
  const allowed = ITINERARY_TRANSITIONS[from as ItineraryStatus];
  return Boolean(allowed && allowed.includes(to as ItineraryStatus));
}

const BOOKING_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
};

export function canTransitionBooking(from: string, to: string): boolean {
  const allowed = BOOKING_TRANSITIONS[from as BookingStatus];
  return Boolean(allowed && allowed.includes(to as BookingStatus));
}

/** Client-side proposal actions are only valid while a proposal is ISSUED. */
export function proposalActionsAllowed(status: string): boolean {
  return status === "ISSUED";
}

export interface WorkflowConfig {
  acceptanceCreatesBooking: boolean;
  requiresDepositBeforeConfirm: boolean;
  proposalValidityDays: number;
}

export const DEFAULT_WORKFLOW: WorkflowConfig = {
  acceptanceCreatesBooking: true,
  requiresDepositBeforeConfirm: true,
  proposalValidityDays: 14,
};

export function parseWorkflow(json: string | null | undefined): WorkflowConfig {
  let parsed: Partial<WorkflowConfig> = {};
  if (json) {
    try {
      parsed = JSON.parse(json);
    } catch {
      parsed = {};
    }
  }
  return {
    acceptanceCreatesBooking: parsed.acceptanceCreatesBooking ?? DEFAULT_WORKFLOW.acceptanceCreatesBooking,
    requiresDepositBeforeConfirm:
      parsed.requiresDepositBeforeConfirm ?? DEFAULT_WORKFLOW.requiresDepositBeforeConfirm,
    proposalValidityDays:
      typeof parsed.proposalValidityDays === "number" && parsed.proposalValidityDays > 0
        ? parsed.proposalValidityDays
        : DEFAULT_WORKFLOW.proposalValidityDays,
  };
}
