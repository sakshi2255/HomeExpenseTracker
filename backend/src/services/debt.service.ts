import { DebtParticipantRole, DebtStatus, DebtType, PaymentMethod, Prisma } from '@prisma/client';
import { prisma } from '../database/prisma';
import { debtRepository } from '../repositories/debt.repository';
import { auditService } from './audit.service';
import { toDecimal, toMoneyNumber } from '../utils/decimal';
import { NotFoundError, ValidationError } from '../utils/appError';
import { AuthenticatedContext } from '../types/auth.types';

function computeEffectiveStatus(debt: {
  status: DebtStatus;
  outstandingAmount: unknown;
  expectedRepaymentDate: Date | null;
}): DebtStatus {
  const outstanding = toMoneyNumber(debt.outstandingAmount as string | number);
  if (debt.status === DebtStatus.CANCELLED) return DebtStatus.CANCELLED;
  if (outstanding <= 0) return DebtStatus.COMPLETED;
  if (debt.expectedRepaymentDate && debt.expectedRepaymentDate < new Date()) {
    return DebtStatus.OVERDUE;
  }
  return debt.status;
}

export class DebtService {
  async listDebts(
    householdId: number,
    filters: { type?: DebtType; status?: DebtStatus; search?: string },
  ) {
    const rows = await debtRepository.listDebts(householdId, filters);
    return rows.map((d) => ({
      ...d,
      originalAmount: toMoneyNumber(d.originalAmount),
      outstandingAmount: toMoneyNumber(d.outstandingAmount),
      interestRate: d.interestRate ? toMoneyNumber(d.interestRate) : null,
      effectiveStatus: computeEffectiveStatus(d),
      totalRepaidPrincipal: d.repayments.reduce(
        (sum, r) => sum + toMoneyNumber(r.principalAmount),
        0,
      ),
      totalRepaidInterest: d.repayments.reduce(
        (sum, r) => sum + toMoneyNumber(r.interestAmount),
        0,
      ),
      repaymentCount: d.repayments.length,
    }));
  }

  async getDebtById(householdId: number, id: number) {
    const d = await debtRepository.findById(householdId, id);
    if (!d) throw new NotFoundError('Debt record not found');

    return {
      ...d,
      originalAmount: toMoneyNumber(d.originalAmount),
      outstandingAmount: toMoneyNumber(d.outstandingAmount),
      interestRate: d.interestRate ? toMoneyNumber(d.interestRate) : null,
      effectiveStatus: computeEffectiveStatus(d),
      repayments: d.repayments.map((r) => ({
        ...r,
        principalAmount: toMoneyNumber(r.principalAmount),
        interestAmount: toMoneyNumber(r.interestAmount),
        totalAmount: toMoneyNumber(r.totalAmount),
      })),
    };
  }

  async createDebt(
    auth: AuthenticatedContext,
    input: {
      type: DebtType;
      counterpartyName: string;
      counterpartyContact?: string | null;
      originalAmount: number;
      interestRate?: number | null;
      repaymentTerms?: string | null;
      purpose: string;
      debtDate: string;
      expectedRepaymentDate?: string | null;
      paymentMethod: PaymentMethod;
      paymentSourceId?: number | null;
      notes?: string | null;
    },
  ) {
    if (input.paymentSourceId) {
      const source = await prisma.paymentSource.findFirst({
        where: { id: input.paymentSourceId, householdId: auth.householdId, isActive: true, deletedAt: null },
      });
      if (!source) throw new ValidationError('Invalid or inactive payment source');
    }

    const debt = await prisma.$transaction(async (tx) => {
      const created = await tx.debt.create({
        data: {
          householdId: auth.householdId,
          type: input.type,
          counterpartyName: input.counterpartyName.trim(),
          counterpartyContact: input.counterpartyContact?.trim() ?? null,
          originalAmount: toDecimal(input.originalAmount),
          outstandingAmount: toDecimal(input.originalAmount),
          interestRate: input.interestRate !== undefined && input.interestRate !== null ? toDecimal(input.interestRate) : null,
          repaymentTerms: input.repaymentTerms?.trim() ?? null,
          purpose: input.purpose.trim(),
          debtDate: new Date(input.debtDate),
          expectedRepaymentDate: input.expectedRepaymentDate ? new Date(input.expectedRepaymentDate) : null,
          paymentMethod: input.paymentMethod,
          paymentSourceId: input.paymentSourceId ?? null,
          notes: input.notes?.trim() ?? null,
          status: DebtStatus.ACTIVE,
          accountOwnerId: auth.accountOwnerId,
          actualOperatorId: auth.operatorId,
          entryMode: auth.entryMode,
        },
      });

      await tx.debtParticipant.create({
        data: {
          householdId: auth.householdId,
          debtId: created.id,
          userId: auth.accountOwnerId,
          role: input.type === DebtType.LENT ? DebtParticipantRole.CREDITOR : DebtParticipantRole.DEBTOR,
          shareAmount: toDecimal(input.originalAmount),
        },
      });

      if (input.paymentSourceId) {
        await tx.paymentSource.updateMany({
          where: { id: input.paymentSourceId, householdId: auth.householdId, deletedAt: null },
          data:
            input.type === DebtType.BORROWED
              ? { currentBalance: { increment: toDecimal(input.originalAmount) } }
              : { currentBalance: { decrement: toDecimal(input.originalAmount) } },
        });
      }

      await auditService.log(
        {
          householdId: auth.householdId,
          actorId: auth.operatorId,
          accountOwnerId: auth.accountOwnerId,
          actionType: input.type === DebtType.LENT ? 'DEBT_LENT_CREATED' : 'DEBT_BORROWED_CREATED',
          module: 'DEBTS',
          affectedRecordId: created.id,
          newValues: {
            type: created.type,
            counterpartyName: created.counterpartyName,
            originalAmount: input.originalAmount,
          },
        },
        tx,
      );

      return created;
    });

    return this.getDebtById(auth.householdId, debt.id);
  }

  async updateDebt(
    auth: AuthenticatedContext,
    id: number,
    input: {
      counterpartyName?: string;
      counterpartyContact?: string | null;
      interestRate?: number | null;
      repaymentTerms?: string | null;
      purpose?: string;
      expectedRepaymentDate?: string | null;
      notes?: string | null;
      status?: DebtStatus;
    },
  ) {
    const existing = await debtRepository.findById(auth.householdId, id);
    if (!existing) throw new NotFoundError('Debt record not found');

    await prisma.$transaction(async (tx) => {
      await tx.debt.update({
        where: { id },
        data: {
          ...(input.counterpartyName !== undefined ? { counterpartyName: input.counterpartyName.trim() } : {}),
          ...(input.counterpartyContact !== undefined ? { counterpartyContact: input.counterpartyContact } : {}),
          ...(input.interestRate !== undefined
            ? { interestRate: input.interestRate !== null ? toDecimal(input.interestRate) : null }
            : {}),
          ...(input.repaymentTerms !== undefined ? { repaymentTerms: input.repaymentTerms } : {}),
          ...(input.purpose !== undefined ? { purpose: input.purpose.trim() } : {}),
          ...(input.expectedRepaymentDate !== undefined
            ? { expectedRepaymentDate: input.expectedRepaymentDate ? new Date(input.expectedRepaymentDate) : null }
            : {}),
          ...(input.notes !== undefined ? { notes: input.notes } : {}),
          ...(input.status !== undefined ? { status: input.status } : {}),
        },
      });

      await auditService.log(
        {
          householdId: auth.householdId,
          actorId: auth.operatorId,
          accountOwnerId: existing.accountOwnerId,
          actionType: 'DEBT_UPDATED',
          module: 'DEBTS',
          affectedRecordId: id,
          previousValues: {
            counterpartyName: existing.counterpartyName,
            purpose: existing.purpose,
            status: existing.status,
          },
          newValues: input,
        },
        tx,
      );
    });

    return this.getDebtById(auth.householdId, id);
  }

  async recordRepayment(
    auth: AuthenticatedContext,
    debtId: number,
    input: {
      principalAmount: number;
      interestAmount: number;
      repaymentDate: string;
      paymentMethod: PaymentMethod;
      paymentSourceId?: number | null;
      notes?: string | null;
    },
  ) {
    return prisma.$transaction(async (tx) => {
      const debt = await tx.debt.findFirst({
        where: { id: debtId, householdId: auth.householdId, isDeleted: false },
        include: { repayments: true },
      });
      if (!debt) throw new NotFoundError('Debt record not found');

      if (debt.status === DebtStatus.COMPLETED || debt.status === DebtStatus.CANCELLED) {
        throw new ValidationError(`Cannot add repayment to a ${debt.status.toLowerCase()} debt`);
      }

      const originalPrincipal = new Prisma.Decimal(debt.originalAmount);
      const previouslyRepaidPrincipal = debt.repayments.reduce(
        (acc, r) => acc.plus(new Prisma.Decimal(r.principalAmount)),
        new Prisma.Decimal(0),
      );
      const currentOutstanding = originalPrincipal.minus(previouslyRepaidPrincipal);
      const repaymentPrincipal = toDecimal(input.principalAmount);

      if (repaymentPrincipal.greaterThan(currentOutstanding)) {
        throw new ValidationError(
          `Repayment principal (${repaymentPrincipal.toFixed(2)}) exceeds outstanding principal (${currentOutstanding.toFixed(2)})`,
        );
      }

      const interestDecimal = toDecimal(input.interestAmount ?? 0);
      const totalDecimal = repaymentPrincipal.plus(interestDecimal);
      const newOutstanding = currentOutstanding.minus(repaymentPrincipal);
      const nextStatus = newOutstanding.isZero()
        ? DebtStatus.COMPLETED
        : DebtStatus.PARTIALLY_PAID;

      const repayment = await tx.debtRepayment.create({
        data: {
          householdId: auth.householdId,
          debtId: debt.id,
          principalAmount: repaymentPrincipal,
          interestAmount: interestDecimal,
          totalAmount: totalDecimal,
          repaymentDate: new Date(input.repaymentDate),
          paymentMethod: input.paymentMethod,
          paymentSourceId: input.paymentSourceId ?? null,
          notes: input.notes?.trim() ?? null,
          accountOwnerId: auth.accountOwnerId,
          actualOperatorId: auth.operatorId,
          entryMode: auth.entryMode,
        },
      });

      await tx.debt.update({
        where: { id: debt.id },
        data: {
          outstandingAmount: newOutstanding,
          status: nextStatus,
        },
      });

      if (input.paymentSourceId) {
        await tx.paymentSource.updateMany({
          where: { id: input.paymentSourceId, householdId: auth.householdId, deletedAt: null },
          data:
            debt.type === DebtType.LENT
              ? { currentBalance: { increment: totalDecimal } }
              : { currentBalance: { decrement: totalDecimal } },
        });
      }

      await auditService.log(
        {
          householdId: auth.householdId,
          actorId: auth.operatorId,
          accountOwnerId: auth.accountOwnerId,
          actionType: 'DEBT_REPAYMENT_RECORDED',
          module: 'DEBTS',
          affectedRecordId: repayment.id,
          previousValues: { outstandingAmount: toMoneyNumber(currentOutstanding), status: debt.status },
          newValues: {
            debtId: debt.id,
            principalAmount: toMoneyNumber(repaymentPrincipal),
            interestAmount: toMoneyNumber(interestDecimal),
            outstandingAmount: toMoneyNumber(newOutstanding),
            status: nextStatus,
          },
        },
        tx,
      );

      return {
        repayment: {
          ...repayment,
          principalAmount: toMoneyNumber(repayment.principalAmount),
          interestAmount: toMoneyNumber(repayment.interestAmount),
          totalAmount: toMoneyNumber(repayment.totalAmount),
        },
        debtSummary: {
          id: debt.id,
          originalAmount: toMoneyNumber(originalPrincipal),
          outstandingAmount: toMoneyNumber(newOutstanding),
          status: nextStatus,
        },
      };
    });
  }

  async listRepayments(householdId: number, debtId: number) {
    const debt = await debtRepository.findById(householdId, debtId);
    if (!debt) throw new NotFoundError('Debt record not found');
    return debt.repayments.map((r) => ({
      ...r,
      principalAmount: toMoneyNumber(r.principalAmount),
      interestAmount: toMoneyNumber(r.interestAmount),
      totalAmount: toMoneyNumber(r.totalAmount),
    }));
  }

  async deleteDebt(auth: AuthenticatedContext, id: number) {
    const existing = await debtRepository.findById(auth.householdId, id);
    if (!existing) throw new NotFoundError('Debt record not found');

    await prisma.$transaction(async (tx) => {
      await tx.debt.update({
        where: { id },
        data: { isDeleted: true, deletedAt: new Date(), deletedById: auth.operatorId },
      });

      if (existing.paymentSourceId && toMoneyNumber(existing.outstandingAmount) > 0) {
        await tx.paymentSource.updateMany({
          where: { id: existing.paymentSourceId, householdId: auth.householdId, deletedAt: null },
          data:
            existing.type === DebtType.LENT
              ? { currentBalance: { increment: existing.outstandingAmount } }
              : { currentBalance: { decrement: existing.outstandingAmount } },
        });
      }

      await auditService.log(
        {
          householdId: auth.householdId,
          actorId: auth.operatorId,
          accountOwnerId: existing.accountOwnerId,
          actionType: 'DEBT_DELETED',
          module: 'DEBTS',
          affectedRecordId: id,
          previousValues: {
            counterpartyName: existing.counterpartyName,
            originalAmount: toMoneyNumber(existing.originalAmount),
          },
        },
        tx,
      );
    });

    return { id, deleted: true };
  }
}

export const debtService = new DebtService();
