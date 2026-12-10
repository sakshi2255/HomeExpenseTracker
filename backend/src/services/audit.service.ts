import { Request } from 'express';
import { AuditStatus, Prisma } from '@prisma/client';
import { auditRepository, CreateAuditLogInput } from '../repositories/audit.repository';
import { prisma } from '../database/prisma';

export class AuditService {
  async log(
    input: CreateAuditLogInput,
    tx: Prisma.TransactionClient | typeof prisma = prisma,
  ) {
    return auditRepository.create(input, tx);
  }

  async logFromRequest(
    req: Request,
    params: Omit<CreateAuditLogInput, 'householdId' | 'actorId' | 'accountOwnerId' | 'ipAddress' | 'userAgent'> & {
      householdId?: number;
      actorId?: number | null;
      accountOwnerId?: number | null;
      status?: AuditStatus;
    },
    tx: Prisma.TransactionClient | typeof prisma = prisma,
  ) {
    const householdId = params.householdId ?? req.auth?.householdId;
    if (!householdId) return null;

    return this.log(
      {
        householdId,
        actorId: params.actorId !== undefined ? params.actorId : req.auth?.operatorId,
        accountOwnerId:
          params.accountOwnerId !== undefined ? params.accountOwnerId : req.auth?.accountOwnerId,
        actionType: params.actionType,
        module: params.module,
        affectedRecordId: params.affectedRecordId,
        previousValues: params.previousValues,
        newValues: params.newValues,
        metadata: {
          ...(typeof params.metadata === 'object' && params.metadata !== null ? params.metadata : {}),
          entryMode: req.auth?.entryMode,
        },
        status: params.status ?? AuditStatus.SUCCESS,
        ipAddress: req.ip || req.socket.remoteAddress || null,
        userAgent: req.get('user-agent')?.slice(0, 255) || null,
      },
      tx,
    );
  }
}

export const auditService = new AuditService();
