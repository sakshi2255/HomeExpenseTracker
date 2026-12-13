import { Prisma } from '@prisma/client';
import { prisma } from '../database/prisma';
import { auditService } from './audit.service';
import { toDecimal, toMoneyNumber } from '../utils/decimal';
import { NotFoundError, ValidationError } from '../utils/appError';
import { AuthenticatedContext } from '../types/auth.types';

export class SalaryService {
  async listUserSalaries(auth: AuthenticatedContext) {
    const [salaries, credits] = await Promise.all([
      prisma.salary.findMany({
        where: { householdId: auth.householdId, userId: auth.accountOwnerId },
        include: {
          paymentSource: {
            select: {
              id: true,
              nickname: true,
              provider: true,
              type: true,
              lastFourDigits: true,
              currentBalance: true,
              isActive: true,
            },
          },
        },
        orderBy: [{ isActive: 'desc' }, { createdAt: 'asc' }],
      }),
      prisma.salaryCredit.findMany({
        where: { householdId: auth.householdId, userId: auth.accountOwnerId },
        include: {
          paymentSource: { select: { id: true, nickname: true, provider: true, type: true } },
          actualOperator: { select: { id: true, displayName: true } },
        },
        orderBy: [{ creditedDate: 'desc' }, { createdAt: 'desc' }],
        take: 40,
      }),
    ]);

    return {
      salaries: salaries.map((s) => ({
        ...s,
        amount: toMoneyNumber(s.amount),
        paymentSource: {
          ...s.paymentSource,
          currentBalance: toMoneyNumber(s.paymentSource.currentBalance),
        },
      })),
      credits: credits.map((c) => ({
        ...c,
        amount: toMoneyNumber(c.amount),
      })),
    };
  }

  async createSalary(
    auth: AuthenticatedContext,
    input: {
      title: string;
      amount: number;
      paymentSourceId: number;
      creditDay?: number | null;
      notes?: string | null;
    },
  ) {
    const source = await prisma.paymentSource.findFirst({
      where: {
        id: input.paymentSourceId,
        householdId: auth.householdId,
        deletedAt: null,
        isActive: true,
      },
    });
    if (!source) {
      throw new ValidationError('Selected UPI / Bank account does not exist or is inactive');
    }

    return prisma.$transaction(async (tx) => {
      const created = await tx.salary.create({
        data: {
          householdId: auth.householdId,
          userId: auth.accountOwnerId,
          paymentSourceId: input.paymentSourceId,
          title: input.title.trim(),
          amount: toDecimal(input.amount),
          creditDay: input.creditDay ?? null,
          notes: input.notes?.trim() || null,
        },
        include: {
          paymentSource: {
            select: {
              id: true,
              nickname: true,
              provider: true,
              type: true,
              lastFourDigits: true,
              currentBalance: true,
              isActive: true,
            },
          },
        },
      });

      await auditService.log(
        {
          householdId: auth.householdId,
          actorId: auth.operatorId,
          accountOwnerId: auth.accountOwnerId,
          actionType: 'SALARY_CREATED',
          module: 'SALARIES',
          affectedRecordId: created.id,
          newValues: {
            title: created.title,
            amount: input.amount,
            paymentSourceId: created.paymentSourceId,
          },
        },
        tx,
      );

      return {
        ...created,
        amount: toMoneyNumber(created.amount),
        paymentSource: {
          ...created.paymentSource,
          currentBalance: toMoneyNumber(created.paymentSource.currentBalance),
        },
      };
    });
  }

  async updateSalary(
    auth: AuthenticatedContext,
    id: number,
    input: Partial<{
      title: string;
      amount: number;
      paymentSourceId: number;
      creditDay: number | null;
      notes: string | null;
      isActive: boolean;
    }>,
  ) {
    const existing = await prisma.salary.findFirst({
      where: { id, householdId: auth.householdId, userId: auth.accountOwnerId },
    });
    if (!existing) throw new NotFoundError('Salary record not found');

    if (input.paymentSourceId !== undefined) {
      const source = await prisma.paymentSource.findFirst({
        where: {
          id: input.paymentSourceId,
          householdId: auth.householdId,
          deletedAt: null,
          isActive: true,
        },
      });
      if (!source) {
        throw new ValidationError('Selected UPI / Bank account does not exist or is inactive');
      }
    }

    return prisma.$transaction(async (tx) => {
      const updated = await tx.salary.update({
        where: { id },
        data: {
          ...(input.title !== undefined ? { title: input.title.trim() } : {}),
          ...(input.amount !== undefined ? { amount: toDecimal(input.amount) } : {}),
          ...(input.paymentSourceId !== undefined ? { paymentSourceId: input.paymentSourceId } : {}),
          ...(input.creditDay !== undefined ? { creditDay: input.creditDay } : {}),
          ...(input.notes !== undefined ? { notes: input.notes?.trim() || null } : {}),
          ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
        },
        include: {
          paymentSource: {
            select: {
              id: true,
              nickname: true,
              provider: true,
              type: true,
              lastFourDigits: true,
              currentBalance: true,
              isActive: true,
            },
          },
        },
      });

      await auditService.log(
        {
          householdId: auth.householdId,
          actorId: auth.operatorId,
          accountOwnerId: auth.accountOwnerId,
          actionType: 'SALARY_UPDATED',
          module: 'SALARIES',
          affectedRecordId: id,
          previousValues: {
            title: existing.title,
            amount: toMoneyNumber(existing.amount),
            paymentSourceId: existing.paymentSourceId,
          },
          newValues: {
            title: updated.title,
            amount: toMoneyNumber(updated.amount),
            paymentSourceId: updated.paymentSourceId,
          },
        },
        tx,
      );

      return {
        ...updated,
        amount: toMoneyNumber(updated.amount),
        paymentSource: {
          ...updated.paymentSource,
          currentBalance: toMoneyNumber(updated.paymentSource.currentBalance),
        },
      };
    });
  }

  async deleteSalary(auth: AuthenticatedContext, id: number) {
    const existing = await prisma.salary.findFirst({
      where: { id, householdId: auth.householdId, userId: auth.accountOwnerId },
    });
    if (!existing) throw new NotFoundError('Salary record not found');

    await prisma.$transaction(async (tx) => {
      await tx.salary.delete({ where: { id } });

      await auditService.log(
        {
          householdId: auth.householdId,
          actorId: auth.operatorId,
          accountOwnerId: auth.accountOwnerId,
          actionType: 'SALARY_DELETED',
          module: 'SALARIES',
          affectedRecordId: id,
          previousValues: {
            title: existing.title,
            amount: toMoneyNumber(existing.amount),
          },
        },
        tx,
      );
    });

    return { id, deleted: true };
  }

  async creditSalary(
    auth: AuthenticatedContext,
    salaryId: number,
    input: {
      amount?: number;
      paymentSourceId?: number;
      creditedDate?: string;
      notes?: string | null;
    },
  ) {
    const salary = await prisma.salary.findFirst({
      where: { id: salaryId, householdId: auth.householdId, userId: auth.accountOwnerId },
    });
    if (!salary) throw new NotFoundError('Salary setup not found');

    const targetSourceId = input.paymentSourceId ?? salary.paymentSourceId;
    const source = await prisma.paymentSource.findFirst({
      where: { id: targetSourceId, householdId: auth.householdId, deletedAt: null, isActive: true },
    });
    if (!source) {
      throw new ValidationError('Target UPI / Bank account is inactive or missing. Please select an active account.');
    }

    const creditAmount = input.amount !== undefined ? toDecimal(input.amount) : new Prisma.Decimal(salary.amount);
    const creditedDate = input.creditedDate ? new Date(input.creditedDate) : new Date();
    if (Number.isNaN(creditedDate.getTime())) {
      throw new ValidationError('Invalid salary credited date');
    }

    return prisma.$transaction(async (tx) => {
      const updatedSource = await tx.paymentSource.update({
        where: { id: source.id },
        data: { currentBalance: { increment: creditAmount } },
      });

      const credit = await tx.salaryCredit.create({
        data: {
          householdId: auth.householdId,
          salaryId: salary.id,
          userId: auth.accountOwnerId,
          actualOperatorId: auth.operatorId,
          paymentSourceId: source.id,
          title: salary.title,
          amount: creditAmount,
          creditedDate,
          notes: input.notes?.trim() || salary.notes || null,
        },
        include: {
          paymentSource: { select: { id: true, nickname: true, provider: true, type: true } },
        },
      });

      await tx.salary.update({
        where: { id: salary.id },
        data: { lastCreditedAt: creditedDate },
      });

      await auditService.log(
        {
          householdId: auth.householdId,
          actorId: auth.operatorId,
          accountOwnerId: auth.accountOwnerId,
          actionType: 'SALARY_CREDITED',
          module: 'SALARIES',
          affectedRecordId: credit.id,
          previousValues: { accountBalance: toMoneyNumber(source.currentBalance) },
          newValues: {
            salaryTitle: salary.title,
            creditedAmount: toMoneyNumber(creditAmount),
            paymentSourceNickname: source.nickname,
            newAccountBalance: toMoneyNumber(updatedSource.currentBalance),
          },
        },
        tx,
      );

      return {
        credit: { ...credit, amount: toMoneyNumber(credit.amount) },
        paymentSource: {
          ...updatedSource,
          currentBalance: toMoneyNumber(updatedSource.currentBalance),
        },
      };
    });
  }

  async deleteSalaryCredit(auth: AuthenticatedContext, creditId: number) {
    const existing = await prisma.salaryCredit.findFirst({
      where: { id: creditId, householdId: auth.householdId, userId: auth.accountOwnerId },
    });
    if (!existing) throw new NotFoundError('Salary credit entry not found');

    await prisma.$transaction(async (tx) => {
      await tx.paymentSource.updateMany({
        where: { id: existing.paymentSourceId, householdId: auth.householdId },
        data: { currentBalance: { decrement: existing.amount } },
      });

      await tx.salaryCredit.delete({ where: { id: creditId } });

      await auditService.log(
        {
          householdId: auth.householdId,
          actorId: auth.operatorId,
          accountOwnerId: auth.accountOwnerId,
          actionType: 'SALARY_CREDIT_REVERSED',
          module: 'SALARIES',
          affectedRecordId: creditId,
          previousValues: {
            title: existing.title,
            amount: toMoneyNumber(existing.amount),
            paymentSourceId: existing.paymentSourceId,
          },
        },
        tx,
      );
    });

    return { id: creditId, deleted: true };
  }
}

export const salaryService = new SalaryService();
