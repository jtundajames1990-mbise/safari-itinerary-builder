"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import { notify } from "@/lib/notify";
import { formNum, formOptStr, formStr } from "@/lib/validation";
import { parseDateInput } from "@/lib/dates";
import { canTransitionBooking, canTransitionItinerary, parseWorkflow } from "@/lib/workflow";
import { formatMoney } from "@/lib/format";
import { PAYMENT_METHODS } from "@/lib/payments";

export interface BookingState {
  error?: string;
  success?: string;
}

function revalidateBooking(bookingId: string) {
  revalidatePath("/bookings");
  revalidatePath(`/bookings/${bookingId}`);
}

export async function addPayment(
  bookingId: string,
  _prev: BookingState,
  formData: FormData,
): Promise<BookingState> {
  const user = await requireUser();
  const booking = await db.booking.findFirst({ where: { id: bookingId, operatorId: user.operatorId } });
  if (!booking) return { error: "Booking not found." };

  const amount = formNum(formData, "amount");
  if (!Number.isFinite(amount) || amount <= 0) return { error: "Enter a payment amount above zero." };
  const method = formStr(formData, "method");
  if (!PAYMENT_METHODS.includes(method as (typeof PAYMENT_METHODS)[number])) {
    return { error: "Choose a valid payment method." };
  }
  const dueDateRaw = formOptStr(formData, "dueDate");
  const dueDate = dueDateRaw ? parseDateInput(dueDateRaw) : null;
  if (dueDateRaw && !dueDate) return { error: "Enter a valid due date." };

  const payment = await db.payment.create({
    data: {
      bookingId,
      amount,
      currency: booking.currency,
      method,
      status: "DUE",
      reference: formOptStr(formData, "reference"),
      dueDate,
      notes: formOptStr(formData, "notes"),
    },
  });
  await logAudit({
    operatorId: user.operatorId,
    userId: user.id,
    action: "payment.created",
    entity: "Payment",
    entityId: payment.id,
    detail: { bookingId, amount, method },
  });
  revalidateBooking(bookingId);
  return { success: `${formatMoney(amount, booking.currency)} payment recorded as due.` };
}

export async function markPaymentPaid(paymentId: string): Promise<void> {
  const user = await requireUser();
  const payment = await db.payment.findFirst({
    where: { id: paymentId, booking: { operatorId: user.operatorId } },
  });
  if (!payment || payment.status === "PAID") return;
  await db.payment.update({
    where: { id: paymentId },
    data: { status: "PAID", paidAt: new Date() },
  });
  await logAudit({
    operatorId: user.operatorId,
    userId: user.id,
    action: "payment.paid",
    entity: "Payment",
    entityId: paymentId,
    detail: { bookingId: payment.bookingId, amount: payment.amount },
  });
  revalidateBooking(payment.bookingId);
}

export async function deletePayment(paymentId: string): Promise<void> {
  const user = await requireUser();
  const payment = await db.payment.findFirst({
    where: { id: paymentId, booking: { operatorId: user.operatorId } },
  });
  if (!payment) return;
  await db.payment.delete({ where: { id: paymentId } });
  await logAudit({
    operatorId: user.operatorId,
    userId: user.id,
    action: "payment.deleted",
    entity: "Payment",
    entityId: paymentId,
    detail: { bookingId: payment.bookingId, amount: payment.amount, wasStatus: payment.status },
  });
  revalidateBooking(payment.bookingId);
}

export async function confirmBooking(
  bookingId: string,
  _prev: BookingState,
  _formData: FormData,
): Promise<BookingState> {
  void _prev;
  void _formData;
  const user = await requireUser();
  const booking = await db.booking.findFirst({
    where: { id: bookingId, operatorId: user.operatorId },
    include: { itinerary: true, payments: true },
  });
  if (!booking) return { error: "Booking not found." };
  if (!canTransitionBooking(booking.status, "CONFIRMED")) {
    return { error: `A ${booking.status.toLowerCase()} booking cannot be confirmed.` };
  }

  const workflowRow = await db.operator.findUniqueOrThrow({
    where: { id: user.operatorId },
    select: { workflowJson: true },
  });
  const workflow = parseWorkflow(workflowRow.workflowJson);
  if (workflow.requiresDepositBeforeConfirm) {
    const paid = booking.payments
      .filter((payment) => payment.status === "PAID")
      .reduce((sum, payment) => sum + payment.amount, 0);
    if (paid + 0.005 < booking.depositAmount) {
      return {
        error: `Record at least ${formatMoney(booking.depositAmount, booking.currency)} in paid deposits before confirming.`,
      };
    }
  }

  await db.$transaction(async (tx) => {
    await tx.booking.update({
      where: { id: bookingId },
      data: { status: "CONFIRMED", confirmedAt: new Date() },
    });
    if (canTransitionItinerary(booking.itinerary.status, "CONFIRMED")) {
      await tx.itinerary.update({ where: { id: booking.itineraryId }, data: { status: "CONFIRMED" } });
    }
  });
  await logAudit({
    operatorId: user.operatorId,
    userId: user.id,
    action: "booking.confirmed",
    entity: "Booking",
    entityId: bookingId,
    detail: { itineraryId: booking.itineraryId },
  });
  await notify({
    operatorId: user.operatorId,
    type: "booking",
    title: "Booking confirmed",
    body: `${booking.itinerary.title} is now confirmed.`,
    entityType: "Booking",
    entityId: bookingId,
    dedupeKey: `booking-confirmed:${bookingId}`,
  });
  revalidateBooking(bookingId);
  revalidatePath(`/itineraries/${booking.itineraryId}`);
  return { success: "Booking confirmed." };
}

export async function completeBooking(bookingId: string, _prev: BookingState, _formData: FormData): Promise<BookingState> {
  void _prev;
  void _formData;
  const user = await requireUser();
  const booking = await db.booking.findFirst({
    where: { id: bookingId, operatorId: user.operatorId },
    include: { itinerary: true },
  });
  if (!booking) return { error: "Booking not found." };
  if (!canTransitionBooking(booking.status, "COMPLETED")) {
    return { error: "Only a confirmed booking can be marked complete." };
  }
  await db.$transaction(async (tx) => {
    await tx.booking.update({ where: { id: bookingId }, data: { status: "COMPLETED" } });
    if (canTransitionItinerary(booking.itinerary.status, "COMPLETED")) {
      await tx.itinerary.update({ where: { id: booking.itineraryId }, data: { status: "COMPLETED" } });
    }
  });
  await logAudit({
    operatorId: user.operatorId,
    userId: user.id,
    action: "booking.completed",
    entity: "Booking",
    entityId: bookingId,
  });
  revalidateBooking(bookingId);
  revalidatePath(`/itineraries/${booking.itineraryId}`);
  return { success: "Trip marked complete." };
}

export async function cancelBooking(
  bookingId: string,
  _prev: BookingState,
  formData: FormData,
): Promise<BookingState> {
  const user = await requireUser();
  const booking = await db.booking.findFirst({
    where: { id: bookingId, operatorId: user.operatorId },
    include: { itinerary: true },
  });
  if (!booking) return { error: "Booking not found." };
  if (!canTransitionBooking(booking.status, "CANCELLED")) {
    return { error: "This booking can no longer be cancelled." };
  }
  const reason = formStr(formData, "reason");
  if (reason.length < 3) return { error: "Add a short cancellation reason." };

  await db.$transaction(async (tx) => {
    await tx.booking.update({
      where: { id: bookingId },
      data: { status: "CANCELLED", cancelledAt: new Date(), cancellationReason: reason },
    });
    if (canTransitionItinerary(booking.itinerary.status, "CANCELLED")) {
      await tx.itinerary.update({ where: { id: booking.itineraryId }, data: { status: "CANCELLED" } });
    }
  });
  await logAudit({
    operatorId: user.operatorId,
    userId: user.id,
    action: "booking.cancelled",
    entity: "Booking",
    entityId: bookingId,
    detail: { reason },
  });
  revalidateBooking(bookingId);
  revalidatePath(`/itineraries/${booking.itineraryId}`);
  return { success: "Booking cancelled." };
}
