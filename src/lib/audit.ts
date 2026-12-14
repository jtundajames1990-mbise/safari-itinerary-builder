import { db } from "./db";

export interface AuditParams {
  operatorId: string;
  userId?: string | null;
  action: string;
  entity: string;
  entityId: string;
  detail?: Record<string, unknown>;
}

export async function logAudit(params: AuditParams): Promise<void> {
  try {
    await db.auditLog.create({
      data: {
        operatorId: params.operatorId,
        userId: params.userId ?? null,
        action: params.action,
        entity: params.entity,
        entityId: params.entityId,
        detailJson: params.detail ? JSON.stringify(params.detail) : null,
      },
    });
  } catch (error) {
    // Audit failures must be visible but should not abort business operations.
    console.error("[audit] failed to record", params.action, params.entity, error);
  }
}
