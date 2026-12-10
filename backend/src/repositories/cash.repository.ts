import { CashWalletType, Prisma } from '@prisma/client';
import { prisma } from '../database/prisma';

export class CashRepository {
  async listWallets(householdId: number) {
    return prisma.cashWallet.findMany({
      where: { householdId, isActive: true },
      include: {
        owner: { select: { id: true, displayName: true } },
      },
      orderBy: [{ walletType: 'asc' }, { createdAt: 'asc' }],
    });
  }

  async findWallet(householdId: number, walletId?: number) {
    if (walletId) {
      return prisma.cashWallet.findFirst({
        where: { id: walletId, householdId, isActive: true },
      });
    }
    return prisma.cashWallet.findFirst({
      where: { householdId, walletType: CashWalletType.SHARED_HOUSEHOLD, isActive: true },
      orderBy: { createdAt: 'asc' },
    });
  }

  async listTransactions(
    householdId: number,
    filters: { walletId?: number; page: number; limit: number },
  ) {
    const where: Prisma.CashTransactionWhereInput = {
      householdId,
      ...(filters.walletId ? { walletId: filters.walletId } : {}),
    };
    const skip = (filters.page - 1) * filters.limit;

    const [items, total] = await Promise.all([
      prisma.cashTransaction.findMany({
        where,
        include: {
          wallet: { select: { id: true, name: true, walletType: true } },
          accountOwner: { select: { id: true, displayName: true } },
          actualOperator: { select: { id: true, displayName: true } },
        },
        orderBy: [{ transactionDate: 'desc' }, { createdAt: 'desc' }],
        skip,
        take: filters.limit,
      }),
      prisma.cashTransaction.count({ where }),
    ]);

    return { items, total };
  }

  async aggregateBalanceFromLedger(householdId: number, walletId: number) {
    const result = await prisma.cashTransaction.aggregate({
      where: { householdId, walletId },
      _sum: { signedAmount: true },
    });
    return result._sum.signedAmount ?? new Prisma.Decimal(0);
  }
}

export const cashRepository = new CashRepository();
