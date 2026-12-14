import { randomUUID } from "crypto";
import { db } from "./db";

export interface NotifyParams {
  operatorId: string;
  type: string;
  title: string;
  body?: string;
  entityType?: string;
  entityId?: string;
  /** Dedupe key makes repeated notifications for the same event idempotent. */
  dedupeKey?: string;
}

export async function notify(params: NotifyParams): Promise<void> {
  const dedupeKey =
    params.dedupeKey ??
    `${params.type}:${params.entityType ?? ""}:${params.entityId ?? randomUUID()}`;
  try {
    await db.notification.upsert({
      where: { operatorId_dedupeKey: { operatorId: params.operatorId, dedupeKey } },
      create: {
        operatorId: params.operatorId,
        type: params.type,
        title: params.title,
        body: params.body ?? null,
        entityType: params.entityType ?? null,
        entityId: params.entityId ?? null,
        dedupeKey,
      },
      update: {},
    });
  } catch (error) {
    console.error("[notify] failed", error);
  }
}

export interface EmailResult {
  sent: boolean;
  reason?: string;
}

/**
 * Email integration point. Without SMTP_URL configured we log instead of
 * pretending the message was delivered. To enable real delivery, install
 * nodemailer and implement the transport here.
 */
export async function sendEmail(to: string, subject: string, text: string): Promise<EmailResult> {
  if (!process.env.SMTP_URL) {
    console.info(`[email:pending-transport] to=${to} subject="${subject}"\n${text}`);
    return { sent: false, reason: "Email transport not configured (set SMTP_URL)." };
  }
  console.info(`[email:pending-transport] SMTP_URL configured but no transport is wired. to=${to}`);
  return { sent: false, reason: "SMTP transport is not implemented yet." };
}
