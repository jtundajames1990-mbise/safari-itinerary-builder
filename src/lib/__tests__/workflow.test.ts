import { describe, expect, it } from "vitest";
import {
  canTransitionBooking,
  canTransitionItinerary,
  parseWorkflow,
  proposalActionsAllowed,
} from "../workflow";

describe("itinerary workflow", () => {
  it("allows the documented lifecycle", () => {
    expect(canTransitionItinerary("DRAFT", "READY_FOR_REVIEW")).toBe(true);
    expect(canTransitionItinerary("READY_FOR_REVIEW", "ISSUED")).toBe(true);
    expect(canTransitionItinerary("ISSUED", "ACCEPTED")).toBe(true);
    expect(canTransitionItinerary("ACCEPTED", "BOOKING_PENDING")).toBe(true);
    expect(canTransitionItinerary("BOOKING_PENDING", "CONFIRMED")).toBe(true);
    expect(canTransitionItinerary("CONFIRMED", "COMPLETED")).toBe(true);
  });

  it("rejects illegal jumps", () => {
    expect(canTransitionItinerary("DRAFT", "CONFIRMED")).toBe(false);
    expect(canTransitionItinerary("ISSUED", "COMPLETED")).toBe(false);
    expect(canTransitionItinerary("COMPLETED", "DRAFT")).toBe(false);
    expect(canTransitionItinerary("UNKNOWN", "DRAFT")).toBe(false);
  });
});

describe("booking workflow", () => {
  it("confirms only from pending and completes only from confirmed", () => {
    expect(canTransitionBooking("PENDING", "CONFIRMED")).toBe(true);
    expect(canTransitionBooking("PENDING", "COMPLETED")).toBe(false);
    expect(canTransitionBooking("CONFIRMED", "COMPLETED")).toBe(true);
    expect(canTransitionBooking("COMPLETED", "CANCELLED")).toBe(false);
  });
});

describe("proposal client actions", () => {
  it("only an issued proposal accepts client actions", () => {
    expect(proposalActionsAllowed("ISSUED")).toBe(true);
    expect(proposalActionsAllowed("SUPERSEDED")).toBe(false);
    expect(proposalActionsAllowed("ACCEPTED")).toBe(false);
  });
});

describe("workflow config parsing", () => {
  it("returns defaults for empty or broken json", () => {
    expect(parseWorkflow(null).acceptanceCreatesBooking).toBe(true);
    expect(parseWorkflow("{not json").requiresDepositBeforeConfirm).toBe(true);
  });

  it("respects stored settings", () => {
    const config = parseWorkflow(
      JSON.stringify({
        acceptanceCreatesBooking: false,
        requiresDepositBeforeConfirm: false,
        proposalValidityDays: 30,
      }),
    );
    expect(config.acceptanceCreatesBooking).toBe(false);
    expect(config.requiresDepositBeforeConfirm).toBe(false);
    expect(config.proposalValidityDays).toBe(30);
  });
});
