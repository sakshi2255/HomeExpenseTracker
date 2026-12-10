import { Prisma } from '@prisma/client';
import { prisma } from '../database/prisma';

export const expenseInclude = {
  category: { select: { id: true, name: true, nameGu: true, icon: true, color: true } },
  subcategory: { select: { id: true, name: true, nameGu: true, icon: true, color: true } },
  paymentSource: { select: { id: true, nickname: true, type: true, provider: true } },
  accountOwner: { select: { id: true, displayName: true, fullName: true, avatarColor: true } },
  actualOperator: { select: { id: true, displayName: true, fullName: true } },
  attachments: true,
} as const;

export class ExpenseRepository {
  async findHomeExpenses(
    where: Prisma.HomeExpenseWhereInput,
    skip: number,
    take: number,
    orderBy: Prisma.HomeExpenseOrderByWithRelationInput,
  ) {
    const [items, total] = await Promise.all([
      prisma.homeExpense.findMany({
        where,
        include: expenseInclude,
        orderBy,
        skip,
        take,
      }),
      prisma.homeExpense.count({ where }),
    ]);
    return { items, total };
  }

  async findHomeExpenseById(householdId: number, id: number) {
    return prisma.homeExpense.findFirst({
      where: { id, householdId, isDeleted: false },
      include: expenseInclude,
    });
  }

  async findPersonalExpenses(
    where: Prisma.PersonalExpenseWhereInput,
    skip: number,
    take: number,
    orderBy: Prisma.PersonalExpenseOrderByWithRelationInput,
  ) {
    const [items, total] = await Promise.all([
      prisma.personalExpense.findMany({
        where,
        include: expenseInclude,
        orderBy,
        skip,
        take,
      }),
      prisma.personalExpense.count({ where }),
    ]);
    return { items, total };
  }

  async findPersonalExpenseById(householdId: number, id: number) {
    return prisma.personalExpense.findFirst({
      where: { id, householdId, isDeleted: false },
      include: expenseInclude,
    });
  }
}

export const expenseRepository = new ExpenseRepository();
