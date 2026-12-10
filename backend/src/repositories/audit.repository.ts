import { AuditStatus, Prisma } from '@prisma/client';
import { prisma } from '../database/prisma';
import { redactSensitiveData } from '../utils/redaction';

export interface CreateAuditLogInput {
  householdId: number;
  actorId?: number | null;
  accountOwnerId?: number | null;
  actionType: string;
  module: string;
  affectedRecordId?: string | number | null;
  previousValues?: unknown;
  newValues?: unknown;
  metadata?: unknown;
  status?: AuditStatus;
  ipAddress?: string | null;
  userAgent?: string | null;
}

export class AuditRepository {
  async create(
    input: CreateAuditLogInput,
    tx: Prisma.TransactionClient | typeof prisma = prisma,
  ) {
    return tx.activityLog.create({
      data: {
        householdId: input.householdId,
        actorId: input.actorId ?? null,
        accountOwnerId: input.accountOwnerId ?? null,
        actionType: input.actionType,
        module: input.module,
        affectedRecordId:
          input.affectedRecordId !== undefined && input.affectedRecordId !== null
            ? String(input.affectedRecordId)
            : null,
        previousValues: input.previousValues
          ? (redactSensitiveData(input.previousValues) as Prisma.InputJsonValue)
          : Prisma.JsonNull,
        newValues: input.newValues
          ? (redactSensitiveData(input.newValues) as Prisma.InputJsonValue)
          : Prisma.JsonNull,
        metadata: input.metadata
          ? (redactSensitiveData(input.metadata) as Prisma.InputJsonValue)
          : Prisma.JsonNull,
        status: input.status ?? AuditStatus.SUCCESS,
        ipAddress: input.ipAddress ?? null,
        userAgent: input.userAgent ?? null,
      },
    });
  }
}

export const auditRepository = new AuditRepository();
