import { DebtStatus } from '@prisma/client';
import { prisma } from '../database/prisma';

export async function runOverdueDebtCheck(): Promise<number> {
  const now = new Date();
  const overdueDebts = await prisma.debt.findMany({
    where: {
      isDeleted: false,
      status: { in: [DebtStatus.ACTIVE, DebtStatus.PARTIALLY_PAID] },
      expectedRepaymentDate: { lt: now },
      outstandingAmount: { gt: 0 },
    },
  });

  if (overdueDebts.length === 0) return 0;

  await prisma.$transaction(
    overdueDebts.map((d) =>
      prisma.debt.update({
        where: { id: d.id },
        data: { status: DebtStatus.OVERDUE },
      }),
    ),
  );

  return overdueDebts.length;
}
