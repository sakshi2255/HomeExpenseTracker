import { DebtStatus, DebtType, Prisma } from '@prisma/client';
import { prisma } from '../database/prisma';

export class DebtRepository {
  async listDebts(
    householdId: number,
    filters: { type?: DebtType; status?: DebtStatus; search?: string },
  ) {
    const where: Prisma.DebtWhereInput = {
      householdId,
      isDeleted: false,
      ...(filters.type ? { type: filters.type } : {}),
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.search
        ? {
            OR: [
              { counterpartyName: { contains: filters.search, mode: 'insensitive' } },
              { purpose: { contains: filters.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    return prisma.debt.findMany({
      where,
      include: {
        paymentSource: { select: { id: true, nickname: true, type: true } },
        accountOwner: { select: { id: true, displayName: true } },
        actualOperator: { select: { id: true, displayName: true } },
        repayments: { orderBy: { repaymentDate: 'desc' } },
      },
      orderBy: [{ debtDate: 'desc' }],
    });
  }

  async findById(householdId: number, id: number) {
    return prisma.debt.findFirst({
      where: { id, householdId, isDeleted: false },
      include: {
        paymentSource: { select: { id: true, nickname: true, type: true } },
        accountOwner: { select: { id: true, displayName: true } },
        actualOperator: { select: { id: true, displayName: true } },
        repayments: {
          orderBy: { repaymentDate: 'desc' },
          include: {
            paymentSource: { select: { id: true, nickname: true } },
            accountOwner: { select: { id: true, displayName: true } },
            actualOperator: { select: { id: true, displayName: true } },
          },
        },
        participants: {
          include: { user: { select: { id: true, displayName: true } } },
        },
      },
    });
  }
}

export const debtRepository = new DebtRepository();
