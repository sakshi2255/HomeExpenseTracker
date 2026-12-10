import { CategoryScope } from '@prisma/client';
import { prisma } from '../database/prisma';

export class MasterDataRepository {
  async listCategories(
    householdId: number,
    opts?: { scope?: CategoryScope; includeInactive?: boolean; includeArchived?: boolean },
  ) {
    return prisma.expenseCategory.findMany({
      where: {
        householdId,
        ...(opts?.scope
          ? { scope: { in: [opts.scope, CategoryScope.BOTH] } }
          : {}),
        ...(opts?.includeInactive ? {} : { isActive: true }),
        ...(opts?.includeArchived ? {} : { isArchived: false }),
      },
      include: {
        parent: { select: { id: true, name: true } },
      },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
  }

  async countCategoryUsage(householdId: number, categoryId: number) {
    const [homeCount, personalCount] = await Promise.all([
      prisma.homeExpense.count({ where: { householdId, categoryId } }),
      prisma.personalExpense.count({ where: { householdId, categoryId } }),
    ]);
    return homeCount + personalCount;
  }

  async listPaymentSources(householdId: number, includeInactive = false) {
    return prisma.paymentSource.findMany({
      where: {
        householdId,
        deletedAt: null,
        ...(includeInactive ? {} : { isActive: true }),
      },
      include: {
        owner: { select: { id: true, displayName: true, fullName: true } },
      },
      orderBy: [{ isShared: 'desc' }, { nickname: 'asc' }],
    });
  }
}

export const masterDataRepository = new MasterDataRepository();
