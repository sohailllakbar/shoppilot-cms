import { AuditLogModel, type AuditLogAction } from "../models/auditLog.model.js";
import { logger } from "../utils/logger.js";

export type RecordAuditLogInput = {
  action: AuditLogAction;
  actorId: string;
  actorEmail: string;
  storeId?: string | null;
  storeSlug?: string | null;
  metadata?: Record<string, unknown>;
};

/**
 * Best-effort audit trail write — mirrors mailer.ts's philosophy: a logging
 * failure should never block the real action it's describing, so this never
 * throws. Failures are logged instead, not surfaced to the caller.
 */
export const recordAuditLog = async (input: RecordAuditLogInput): Promise<void> => {
  try {
    await AuditLogModel.create({
      action: input.action,
      actorId: input.actorId,
      actorEmail: input.actorEmail,
      storeId: input.storeId ?? null,
      storeSlug: input.storeSlug ?? null,
      metadata: input.metadata ?? {}
    });
  } catch (error) {
    logger.error("Failed to record audit log entry", {
      action: input.action,
      error: error instanceof Error ? error.message : String(error)
    });
  }
};

export type ListAuditLogsQuery = {
  page: number;
  limit: number;
  storeId?: string;
  action?: AuditLogAction;
};

export const listAuditLogs = async (query: ListAuditLogsQuery) => {
  const filter: Record<string, unknown> = {};
  if (query.storeId) filter.storeId = query.storeId;
  if (query.action) filter.action = query.action;

  const skip = (query.page - 1) * query.limit;

  const [items, total] = await Promise.all([
    AuditLogModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(query.limit),
    AuditLogModel.countDocuments(filter)
  ]);

  return {
    items,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit)
    }
  };
};
