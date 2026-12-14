"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { hashToken, shareTokenUsable } from "@/lib/tokens";
import { canTransitionItinerary, parseWorkflow, proposalActionsAllowed } from "@/lib/workflow";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { logAudit } from "@/lib/audit";
import { notify } from "@/lib/notify";
import { formOptStr } from "@/lib/validation";

export interface PublicActionState {
  error?: string;
}

async function loadOpenProposal(rawToken: string) {
  const token = await db.proposalShareToken.findUnique({
    where: { tokenHash: hashToken(rawToken) },
    include: { proposal: { include: { itinerary: { include: { operator: true } } } } },
  });
  if (!token) throw new Error("This link is not valid.");
  if (!shareTokenUsable({ revokedAt: token.revokedAt, expiresAt: token.expiresAt })) {
    throw new Error("This link has expired or was revoked.");
  }
  if (!proposalActionsAllowed(token.proposal.status)) {
    throw new Error("This proposal is no longer open for responses.");
  }
  return token;
}

async function guard(rawToken: string) {
  const requestHeaders = await headers();
  const ip = clientIp(requestHeaders);
  const limit = rateLimit(`proposal-action:${hashToken(rawToken)}:${ip}`, 10, 10 * 60 * 1000);
  if (!limit.allowed) throw new Error("Too many submissions from this connection. Please try again later.");
}

export async function acceptProposal(
  rawToken: string,
  _prev: PublicActionState,
  formData: FormData,
): Promise<PublicActionState> {
  let failure: string | null = null;
  try {
    await guard(rawToken);
    const token = await loadOpenProposal(rawToken);
    const proposal = token.proposal;
    const itinerary = proposal.itinerary;
    const workflow = parseWorkflow(itinerary.operator.workflowJson);
    const clientName = formOptStr(formData, "clientName");
    const message = formOptStr(formData, "message");

    await db.$transaction(async (tx) => {
      await tx.clientFeedback.create({
        data: {
          proposalId: proposal.id,
          type: "ACCEPT",
          message,
          clientName,
          versionInt: proposal.version,
        },
      });
      await tx.proposal.update({
        where: { id: proposal.id },
        data: { status: "ACCEPTED", responseAt: new Date() },
      });
      if (canTransitionItinerary(itinerary.status, "ACCEPTED")) {
        await tx.itinerary.update({ where: { id: itinerary.id }, data: { status: "ACCEPTED" } });
      }
      if (workflow.acceptanceCreatesBooking) {
        const existing = await tx.booking.findFirst({
          where: { itineraryId: itinerary.id, status: { not: "CANCELLED" } },
        });
        if (!existing) {
          await tx.booking.create({
            data: {
              operatorId: proposal.operatorId,
              itineraryId: itinerary.id,
              proposalId: proposal.id,
              status: "PENDING",
              totalAmount: proposal.totalSelling,
              depositAmount: proposal.depositAmount,
              currency: proposal.currency,
            },
          });
          if (canTransitionItinerary("ACCEPTED", "BOOKING_PENDING")) {
            await tx.itinerary.update({ where: { id: itinerary.id }, data: { status: "BOOKING_PENDING" } });
          }
        }
      }
    });

    await logAudit({
      operatorId: proposal.operatorId,
      action: "proposal.accepted",
      entity: "Proposal",
      entityId: proposal.id,
      detail: { version: proposal.version, clientName },
    });
    await notify({
      operatorId: proposal.operatorId,
      type: "PROPOSAL_ACCEPTED",
      title: `Proposal v${proposal.version} accepted`,
      body: `${itinerary.title} (${itinerary.reference}) was accepted${clientName ? ` by ${clientName}` : ""}.`,
      entityType: "Itinerary",
      entityId: itinerary.id,
      dedupeKey: `proposal-accepted:${proposal.id}`,
    });
    revalidatePath(`/p/${rawToken}`);
    revalidatePath(`/itineraries/${itinerary.id}`);
  } catch (error) {
    failure = error instanceof Error ? error.message : "Something went wrong. Please try again.";
  }
  if (failure) return { error: failure };
  redirect(`/p/${rawToken}?response=accepted`);
}

export async function declineProposal(
  rawToken: string,
  _prev: PublicActionState,
  formData: FormData,
): Promise<PublicActionState> {
  let failure: string | null = null;
  try {
    await guard(rawToken);
    const token = await loadOpenProposal(rawToken);
    const proposal = token.proposal;
    const itinerary = proposal.itinerary;
    const message = formOptStr(formData, "message");

    await db.$transaction(async (tx) => {
      await tx.clientFeedback.create({
        data: { proposalId: proposal.id, type: "DECLINE", message, versionInt: proposal.version },
      });
      await tx.proposal.update({
        where: { id: proposal.id },
        data: { status: "DECLINED", responseAt: new Date() },
      });
      if (canTransitionItinerary(itinerary.status, "DECLINED")) {
        await tx.itinerary.update({ where: { id: itinerary.id }, data: { status: "DECLINED" } });
      }
    });

    await logAudit({
      operatorId: proposal.operatorId,
      action: "proposal.declined",
      entity: "Proposal",
      entityId: proposal.id,
      detail: { version: proposal.version },
    });
    await notify({
      operatorId: proposal.operatorId,
      type: "PROPOSAL_DECLINED",
      title: `Proposal v${proposal.version} declined`,
      body: `${itinerary.title} (${itinerary.reference}) was declined.`,
      entityType: "Itinerary",
      entityId: itinerary.id,
      dedupeKey: `proposal-declined:${proposal.id}`,
    });
    revalidatePath(`/p/${rawToken}`);
    revalidatePath(`/itineraries/${itinerary.id}`);
  } catch (error) {
    failure = error instanceof Error ? error.message : "Something went wrong. Please try again.";
  }
  if (failure) return { error: failure };
  redirect(`/p/${rawToken}?response=declined`);
}

export async function requestChanges(
  rawToken: string,
  _prev: PublicActionState,
  formData: FormData,
): Promise<PublicActionState> {
  let failure: string | null = null;
  try {
    await guard(rawToken);
    const token = await loadOpenProposal(rawToken);
    const proposal = token.proposal;
    const itinerary = proposal.itinerary;
    const message = formOptStr(formData, "message");
    const clientName = formOptStr(formData, "clientName");
    if (!message || message.trim().length < 3) {
      return { error: "Tell the operator what you would like to change." };
    }

    await db.$transaction(async (tx) => {
      await tx.clientFeedback.create({
        data: {
          proposalId: proposal.id,
          type: "CHANGE_REQUEST",
          message,
          clientName,
          versionInt: proposal.version,
        },
      });
      await tx.proposal.update({
        where: { id: proposal.id },
        data: { status: "CHANGES_REQUESTED", responseAt: new Date() },
      });
      if (canTransitionItinerary(itinerary.status, "CHANGES_REQUESTED")) {
        await tx.itinerary.update({ where: { id: itinerary.id }, data: { status: "CHANGES_REQUESTED" } });
      }
    });

    await logAudit({
      operatorId: proposal.operatorId,
      action: "proposal.changes-requested",
      entity: "Proposal",
      entityId: proposal.id,
      detail: { version: proposal.version },
    });
    await notify({
      operatorId: proposal.operatorId,
      type: "PROPOSAL_CHANGES_REQUESTED",
      title: `Changes requested on v${proposal.version}`,
      body: message,
      entityType: "Itinerary",
      entityId: itinerary.id,
      dedupeKey: `proposal-changes:${proposal.id}`,
    });
    revalidatePath(`/p/${rawToken}`);
    revalidatePath(`/itineraries/${itinerary.id}`);
  } catch (error) {
    failure = error instanceof Error ? error.message : "Something went wrong. Please try again.";
  }
  if (failure) return { error: failure };
  redirect(`/p/${rawToken}?response=changes`);
}
