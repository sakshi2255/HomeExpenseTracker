import {
  CashTransactionType,
  CashWalletType,
  Prisma,
  RoleCode,
} from '@prisma/client';
import { prisma } from '../database/prisma';
import { cashRepository } from '../repositories/cash.repository';
import { auditService } from './audit.service';
import { toDecimal, toMoneyNumber } from '../utils/decimal';
import { ForbiddenError, NotFoundError, ValidationError } from '../utils/appError';
import { AuthenticatedContext } from '../types/auth.types';

export class CashService {
  private async ensureViewPermission(auth: AuthenticatedContext) {
    const isAdmin = auth.role === RoleCode.SUPER_ADMIN || auth.role === RoleCode.ADMIN;
    if (isAdmin) return;
    const settings = await prisma.householdSetting.findUnique({
      where: { householdId: auth.householdId },
    });
    if (settings && !settings.membersCanViewHouseholdCash) {
      throw new ForbiddenError('Household cash visibility is restricted to administrators');
    }
  }

  async getCashOverview(auth: AuthenticatedContext) {
    await this.ensureViewPermission(auth);
    const wallets = await cashRepository.listWallets(auth.householdId);
    const enriched = await Promise.all(
      wallets.map(async (w) => {
        const computed = await cashRepository.aggregateBalanceFromLedger(auth.householdId, w.id);
        return {
          ...w,
          openingBalance: toMoneyNumber(w.openingBalance),
          currentBalance: toMoneyNumber(computed),
        };
      }),
    );

    const totalCashBalance = enriched.reduce((sum, w) => sum + w.currentBalance, 0);
    return { wallets: enriched, totalCashBalance };
  }

  async getVerifiedBalance(auth: AuthenticatedContext, walletId?: number) {
    await this.ensureViewPermission(auth);
    const wallet = await cashRepository.findWallet(auth.householdId, walletId);
    if (!wallet) throw new NotFoundError('Cash wallet not found');

    const grouped = await prisma.cashTransaction.groupBy({
      by: ['type'],
      where: { householdId: auth.householdId, walletId: wallet.id },
      _sum: { signedAmount: true, amount: true },
    });

    let calculatedBalance = 0;
    const breakdown: Record<string, number> = {};
    for (const row of grouped) {
      const signed = toMoneyNumber(row._sum.signedAmount);
      breakdown[row.type] = toMoneyNumber(row._sum.amount);
      calculatedBalance += signed;
    }

    return {
      walletId: wallet.id,
      walletName: wallet.name,
      walletType: wallet.walletType,
      calculatedBalance: Number(calculatedBalance.toFixed(2)),
      breakdown,
    };
  }

  async listTransactions(
    auth: AuthenticatedContext,
    filters: { walletId?: number; page: number; limit: number },
  ) {
    await this.ensureViewPermission(auth);
    const { items, total } = await cashRepository.listTransactions(auth.householdId, filters);
    return {
      items: items.map((t) => ({
        ...t,
        amount: toMoneyNumber(t.amount),
        signedAmount: toMoneyNumber(t.signedAmount),
        balanceAfter: toMoneyNumber(t.balanceAfter),
      })),
      meta: {
        page: filters.page,
        limit: filters.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / filters.limit)),
      },
    };
  }

  async createWallet(
    auth: AuthenticatedContext,
    input: { name: string; ownerId?: number | null; openingBalance: number },
  ) {
    return prisma.$transaction(async (tx) => {
      const wallet = await tx.cashWallet.create({
        data: {
          householdId: auth.householdId,
          ownerId: input.ownerId ?? null,
          name: input.name.trim(),
          walletType: input.ownerId ? CashWalletType.INDIVIDUAL : CashWalletType.SHARED_HOUSEHOLD,
          openingBalance: toDecimal(input.openingBalance),
          currentBalance: toDecimal(input.openingBalance),
        },
      });

      if (input.openingBalance > 0) {
        await tx.cashTransaction.create({
          data: {
            householdId: auth.householdId,
            walletId: wallet.id,
            type: CashTransactionType.OPENING,
            amount: toDecimal(input.openingBalance),
            signedAmount: toDecimal(input.openingBalance),
            balanceAfter: toDecimal(input.openingBalance),
            description: `Opening balance for ${wallet.name}`,
            transactionDate: new Date(),
            accountOwnerId: auth.accountOwnerId,
            actualOperatorId: auth.operatorId,
            entryMode: auth.entryMode,
          },
        });
      }

      await auditService.log(
        {
          householdId: auth.householdId,
          actorId: auth.operatorId,
          accountOwnerId: auth.accountOwnerId,
          actionType: 'CASH_WALLET_CREATED',
          module: 'CASH',
          affectedRecordId: wallet.id,
          newValues: { name: wallet.name, openingBalance: input.openingBalance },
        },
        tx,
      );

      return {
        ...wallet,
        openingBalance: toMoneyNumber(wallet.openingBalance),
        currentBalance: toMoneyNumber(wallet.currentBalance),
      };
    });
  }

  async recordTransaction(
    auth: AuthenticatedContext,
    input: {
      walletId?: number;
      type: CashTransactionType;
      amount: number;
      direction?: 'IN' | 'OUT';
      description: string;
      transactionDate: string;
    },
  ) {
    return prisma.$transaction(async (tx) => {
      const wallet = input.walletId
        ? await tx.cashWallet.findFirst({
            where: { id: input.walletId, householdId: auth.householdId, isActive: true },
          })
        : await tx.cashWallet.findFirst({
            where: {
              householdId: auth.householdId,
              walletType: CashWalletType.SHARED_HOUSEHOLD,
              isActive: true,
            },
          });

      if (!wallet) throw new NotFoundError('Target cash wallet not found');

      const ledgerAgg = await tx.cashTransaction.aggregate({
        where: { householdId: auth.householdId, walletId: wallet.id },
        _sum: { signedAmount: true },
      });
      const currentBal = new Prisma.Decimal(ledgerAgg._sum.signedAmount ?? 0);
      const amtDecimal = toDecimal(input.amount);

      const isOutflow =
        input.type === CashTransactionType.WITHDRAWAL ||
        (input.type === CashTransactionType.ADJUSTMENT && input.direction === 'OUT');

      const signedDelta = isOutflow ? amtDecimal.negated() : amtDecimal;
      const nextBalance = currentBal.plus(signedDelta);

      if (nextBalance.isNegative()) {
        throw new ValidationError(
          `Insufficient cash balance (${currentBal.toFixed(2)}) for this withdrawal`,
        );
      }

      await tx.cashWallet.update({
        where: { id: wallet.id },
        data: {
          currentBalance: nextBalance,
          ...(input.type === CashTransactionType.OPENING ? { openingBalance: amtDecimal } : {}),
        },
      });

      const created = await tx.cashTransaction.create({
        data: {
          householdId: auth.householdId,
          walletId: wallet.id,
          type: input.type,
          amount: amtDecimal,
          signedAmount: signedDelta,
          balanceAfter: nextBalance,
          description: input.description.trim(),
          transactionDate: new Date(input.transactionDate),
          accountOwnerId: auth.accountOwnerId,
          actualOperatorId: auth.operatorId,
          entryMode: auth.entryMode,
        },
      });

      await auditService.log(
        {
          householdId: auth.householdId,
          actorId: auth.operatorId,
          accountOwnerId: auth.accountOwnerId,
          actionType: `CASH_${input.type}`,
          module: 'CASH',
          affectedRecordId: created.id,
          previousValues: { balance: toMoneyNumber(currentBal) },
          newValues: {
            type: input.type,
            amount: input.amount,
            balanceAfter: toMoneyNumber(nextBalance),
          },
        },
        tx,
      );

      return {
        ...created,
        amount: toMoneyNumber(created.amount),
        signedAmount: toMoneyNumber(created.signedAmount),
        balanceAfter: toMoneyNumber(created.balanceAfter),
      };
    });
  }

  async recordTransfer(
    auth: AuthenticatedContext,
    input: {
      fromPaymentSourceId?: number | null;
      toPaymentSourceId?: number | null;
      fromWalletId?: number | null;
      toWalletId?: number | null;
      amount: number;
      transferDate: string;
      description: string;
    },
  ) {
    if (!input.fromPaymentSourceId && !input.fromWalletId) {
      throw new ValidationError('Specify a source payment account or cash wallet');
    }
    if (!input.toPaymentSourceId && !input.toWalletId) {
      throw new ValidationError('Specify a destination payment account or cash wallet');
    }

    return prisma.$transaction(async (tx) => {
      const transfer = await tx.financialTransfer.create({
        data: {
          householdId: auth.householdId,
          fromPaymentSourceId: input.fromPaymentSourceId ?? null,
          toPaymentSourceId: input.toPaymentSourceId ?? null,
          fromWalletId: input.fromWalletId ?? null,
          toWalletId: input.toWalletId ?? null,
          amount: toDecimal(input.amount),
          transferDate: new Date(input.transferDate),
          description: input.description.trim(),
          accountOwnerId: auth.accountOwnerId,
          actualOperatorId: auth.operatorId,
          entryMode: auth.entryMode,
        },
      });

      const amt = toDecimal(input.amount);

      if (input.fromPaymentSourceId) {
        await tx.paymentSource.updateMany({
          where: { id: input.fromPaymentSourceId, householdId: auth.householdId, deletedAt: null },
          data: { currentBalance: { decrement: amt } },
        });
      }
      if (input.toPaymentSourceId) {
        await tx.paymentSource.updateMany({
          where: { id: input.toPaymentSourceId, householdId: auth.householdId, deletedAt: null },
          data: { currentBalance: { increment: amt } },
        });
      }

      if (input.fromWalletId) {
        const fromAgg = await tx.cashTransaction.aggregate({
          where: { householdId: auth.householdId, walletId: input.fromWalletId },
          _sum: { signedAmount: true },
        });
        const cur = new Prisma.Decimal(fromAgg._sum.signedAmount ?? 0);
        const next = cur.minus(amt);
        if (next.isNegative()) {
          throw new ValidationError('Insufficient balance in source cash wallet');
        }
        await tx.cashWallet.update({ where: { id: input.fromWalletId }, data: { currentBalance: next } });
        await tx.cashTransaction.create({
          data: {
            householdId: auth.householdId,
            walletId: input.fromWalletId,
            type: CashTransactionType.TRANSFER_OUT,
            amount: amt,
            signedAmount: amt.negated(),
            balanceAfter: next,
            description: `Transfer out: ${input.description.trim()}`,
            transactionDate: new Date(input.transferDate),
            relatedTransferId: transfer.id,
            accountOwnerId: auth.accountOwnerId,
            actualOperatorId: auth.operatorId,
            entryMode: auth.entryMode,
          },
        });
      }

      if (input.toWalletId) {
        const toAgg = await tx.cashTransaction.aggregate({
          where: { householdId: auth.householdId, walletId: input.toWalletId },
          _sum: { signedAmount: true },
        });
        const cur = new Prisma.Decimal(toAgg._sum.signedAmount ?? 0);
        const next = cur.plus(amt);
        await tx.cashWallet.update({ where: { id: input.toWalletId }, data: { currentBalance: next } });
        await tx.cashTransaction.create({
          data: {
            householdId: auth.householdId,
            walletId: input.toWalletId,
            type: CashTransactionType.TRANSFER_IN,
            amount: amt,
            signedAmount: amt,
            balanceAfter: next,
            description: `Transfer in: ${input.description.trim()}`,
            transactionDate: new Date(input.transferDate),
            relatedTransferId: transfer.id,
            accountOwnerId: auth.accountOwnerId,
            actualOperatorId: auth.operatorId,
            entryMode: auth.entryMode,
          },
        });
      }

      await auditService.log(
        {
          householdId: auth.householdId,
          actorId: auth.operatorId,
          accountOwnerId: auth.accountOwnerId,
          actionType: 'FINANCIAL_TRANSFER_RECORDED',
          module: 'CASH',
          affectedRecordId: transfer.id,
          newValues: { amount: input.amount, description: transfer.description },
        },
        tx,
      );

      return { ...transfer, amount: toMoneyNumber(transfer.amount) };
    });
  }
}

export const cashService = new CashService();
