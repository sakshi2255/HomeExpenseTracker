import { DebtStatus, DebtType, PaymentMethod, Prisma, RoleCode } from '@prisma/client';
import PDFDocument from 'pdfkit';
import ExcelJS from 'exceljs';
import { stringify } from 'csv-stringify/sync';
import { prisma } from '../database/prisma';
import { resolveDateRange } from '../utils/dateRange';
import { toMoneyNumber } from '../utils/decimal';
import { AuthenticatedContext } from '../types/auth.types';
import { auditService } from './audit.service';

interface ReportFilter {
  preset?: string;
  startDate?: string;
  endDate?: string;
  memberId?: number;
  categoryId?: number;
  paymentSourceId?: number;
  paymentMethod?: PaymentMethod;
  entryType?: 'ALL' | 'HOME_EXPENSE' | 'PERSONAL_EXPENSE' | 'DEBT' | 'DEBT_REPAYMENT' | 'CASH_TX' | 'TRANSFER';
  minAmount?: number;
  maxAmount?: number;
  sortOrder?: 'asc' | 'desc';
  scope?: 'HOME' | 'PERSONAL' | 'COMBINED';
  search?: string;
}

export interface PassbookRow {
  id: string;
  date: Date;
  entryType: 'HOME_EXPENSE' | 'PERSONAL_EXPENSE' | 'DEBT' | 'DEBT_REPAYMENT' | 'CASH_TX' | 'TRANSFER';
  particulars: string;
  category: string;
  paymentMethod: string;
  paymentSource: string;
  memberName: string;
  operatorName: string;
  entryMode: string;
  debit: number;
  credit: number;
  runningBalance: number;
}

export class ReportService {
  private buildExpenseWhere(householdId: number, filter: ReportFilter) {
    const range = resolveDateRange(filter.preset ?? 'this_month', filter.startDate, filter.endDate);
    return {
      householdId,
      isDeleted: false,
      ...(filter.memberId ? { accountOwnerId: filter.memberId } : {}),
      ...(filter.categoryId ? { categoryId: filter.categoryId } : {}),
      ...(filter.paymentSourceId ? { paymentSourceId: filter.paymentSourceId } : {}),
      ...(range ? { expenseDate: { gte: range.startDate, lte: range.endDate } } : {}),
      ...(filter.search
        ? { description: { contains: filter.search, mode: 'insensitive' as const } }
        : {}),
      range,
    };
  }

  async getDashboard(auth: AuthenticatedContext, filter: ReportFilter) {
    const isAdmin = auth.role === RoleCode.SUPER_ADMIN || auth.role === RoleCode.ADMIN;
    const range = resolveDateRange(filter.preset ?? 'this_month', filter.startDate, filter.endDate);
    const dateFilter = range ? { gte: range.startDate, lte: range.endDate } : undefined;

    const settings = await prisma.householdSetting.findUnique({
      where: { householdId: auth.householdId },
    });

    const [
      homeAgg,
      myPersonalAgg,
      homeByMethod,
      recentHome,
      recentPersonal,
      debts,
      cashWallets,
      recentActivities,
    ] = await Promise.all([
      prisma.homeExpense.aggregate({
        where: {
          householdId: auth.householdId,
          isDeleted: false,
          ...(dateFilter ? { expenseDate: dateFilter } : {}),
        },
        _sum: { amount: true },
        _count: { id: true },
      }),
      prisma.personalExpense.aggregate({
        where: {
          householdId: auth.householdId,
          accountOwnerId: auth.accountOwnerId,
          isDeleted: false,
          ...(dateFilter ? { expenseDate: dateFilter } : {}),
        },
        _sum: { amount: true },
        _count: { id: true },
      }),
      prisma.homeExpense.groupBy({
        by: ['paymentMethod'],
        where: {
          householdId: auth.householdId,
          isDeleted: false,
          ...(dateFilter ? { expenseDate: dateFilter } : {}),
        },
        _sum: { amount: true },
      }),
      prisma.homeExpense.findMany({
        where: { householdId: auth.householdId, isDeleted: false },
        include: {
          category: { select: { name: true, nameGu: true, icon: true, color: true } },
          accountOwner: { select: { id: true, displayName: true } },
          actualOperator: { select: { id: true, displayName: true } },
        },
        orderBy: { expenseDate: 'desc' },
        take: 6,
      }),
      prisma.personalExpense.findMany({
        where: {
          householdId: auth.householdId,
          accountOwnerId: auth.accountOwnerId,
          isDeleted: false,
        },
        include: {
          category: { select: { name: true, nameGu: true, icon: true, color: true } },
        },
        orderBy: { expenseDate: 'desc' },
        take: 5,
      }),
      prisma.debt.findMany({
        where: {
          householdId: auth.householdId,
          isDeleted: false,
          ...(isAdmin ? {} : { accountOwnerId: auth.accountOwnerId }),
        },
      }),
      settings?.membersCanViewHouseholdCash !== false || isAdmin
        ? prisma.cashWallet.findMany({ where: { householdId: auth.householdId, isActive: true } })
        : Promise.resolve([]),
      prisma.activityLog.findMany({
        where: {
          householdId: auth.householdId,
          ...(isAdmin ? {} : { OR: [{ actorId: auth.operatorId }, { accountOwnerId: auth.accountOwnerId }] }),
        },
        include: { actor: { select: { id: true, displayName: true } } },
        orderBy: { createdAt: 'desc' },
        take: 8,
      }),
    ]);

    const totalCashExpense = homeByMethod
      .filter((m) => m.paymentMethod === PaymentMethod.CASH)
      .reduce((s, m) => s + toMoneyNumber(m._sum.amount), 0);
    const totalOnlineExpense = homeByMethod
      .filter((m) => m.paymentMethod !== PaymentMethod.CASH)
      .reduce((s, m) => s + toMoneyNumber(m._sum.amount), 0);

    const totalMoneyLent = debts
      .filter((d) => d.type === DebtType.LENT)
      .reduce((s, d) => s + toMoneyNumber(d.originalAmount), 0);
    const totalMoneyBorrowed = debts
      .filter((d) => d.type === DebtType.BORROWED)
      .reduce((s, d) => s + toMoneyNumber(d.originalAmount), 0);
    const outstandingLent = debts
      .filter((d) => d.type === DebtType.LENT && d.status !== DebtStatus.CANCELLED)
      .reduce((s, d) => s + toMoneyNumber(d.outstandingAmount), 0);
    const outstandingBorrowed = debts
      .filter((d) => d.type === DebtType.BORROWED && d.status !== DebtStatus.CANCELLED)
      .reduce((s, d) => s + toMoneyNumber(d.outstandingAmount), 0);

    const cashBalance = cashWallets.reduce((s, w) => s + toMoneyNumber(w.currentBalance), 0);

    // Admin extra metrics (personal totals across household only if privacy allows; otherwise omit/show own)
    let categoryBreakdown: Array<{ categoryId: number; name: string; nameGu: string | null; color: string; total: number }> = [];
    let memberContributions: Array<{ memberId: number; displayName: string; total: number; count: number }> = [];
    let submissionOverview: Array<{ userId: number; displayName: string; status: string }> = [];

    if (isAdmin) {
      const [catGroups, memberGroups, members, submissions] = await Promise.all([
        prisma.homeExpense.groupBy({
          by: ['categoryId'],
          where: {
            householdId: auth.householdId,
            isDeleted: false,
            ...(dateFilter ? { expenseDate: dateFilter } : {}),
          },
          _sum: { amount: true },
        }),
        prisma.homeExpense.groupBy({
          by: ['accountOwnerId'],
          where: {
            householdId: auth.householdId,
            isDeleted: false,
            ...(dateFilter ? { expenseDate: dateFilter } : {}),
          },
          _sum: { amount: true },
          _count: { id: true },
        }),
        prisma.user.findMany({
          where: { householdId: auth.householdId, status: 'ACTIVE' },
          select: { id: true, displayName: true },
        }),
        prisma.monthlySubmission.findMany({
          where: {
            householdId: auth.householdId,
            year: new Date().getUTCFullYear(),
            month: new Date().getUTCMonth() + 1,
          },
        }),
      ]);

      const categories = await prisma.expenseCategory.findMany({
        where: { householdId: auth.householdId },
        select: { id: true, name: true, nameGu: true, color: true },
      });
      const catMap = new Map(categories.map((c) => [c.id, c]));
      const memberMap = new Map(members.map((m) => [m.id, m.displayName]));
      const subMap = new Map(submissions.map((s) => [s.userId, s.status]));

      categoryBreakdown = catGroups
        .map((g) => {
          const cat = catMap.get(g.categoryId);
          return {
            categoryId: g.categoryId,
            name: cat?.name ?? 'Unknown',
            nameGu: cat?.nameGu ?? null,
            color: cat?.color ?? '#0D9488',
            total: toMoneyNumber(g._sum.amount),
          };
        })
        .sort((a, b) => b.total - a.total);

      memberContributions = memberGroups
        .map((g) => ({
          memberId: g.accountOwnerId,
          displayName: memberMap.get(g.accountOwnerId) ?? 'Member',
          total: toMoneyNumber(g._sum.amount),
          count: g._count.id,
        }))
        .sort((a, b) => b.total - a.total);

      submissionOverview = members.map((m) => ({
        userId: m.id,
        displayName: m.displayName,
        status: subMap.get(m.id) ?? 'PENDING',
      }));
    }

    const totalHouseholdPersonal =
      isAdmin && settings?.adminCanViewPersonalExpenses
        ? toMoneyNumber(
            (
              await prisma.personalExpense.aggregate({
                where: {
                  householdId: auth.householdId,
                  isDeleted: false,
                  isPrivate: false,
                  ...(dateFilter ? { expenseDate: dateFilter } : {}),
                },
                _sum: { amount: true },
              })
            )._sum.amount,
          )
        : toMoneyNumber(myPersonalAgg._sum.amount);

    return {
      dateRange: range,
      summary: {
        householdTotal: toMoneyNumber(homeAgg._sum.amount),
        householdCount: homeAgg._count.id,
        personalTotal: toMoneyNumber(myPersonalAgg._sum.amount),
        householdVisiblePersonalTotal: totalHouseholdPersonal,
        cashExpenseTotal: totalCashExpense,
        onlineExpenseTotal: totalOnlineExpense,
        cashBalance: settings?.membersCanViewHouseholdCash !== false || isAdmin ? cashBalance : null,
        totalMoneyLent,
        totalMoneyBorrowed,
        outstandingLent,
        outstandingBorrowed,
        netDebtPosition: Number((outstandingLent - outstandingBorrowed).toFixed(2)),
      },
      recentHomeExpenses: recentHome.map((e) => ({
        id: e.id,
        amount: toMoneyNumber(e.amount),
        description: e.description,
        expenseDate: e.expenseDate,
        paymentMethod: e.paymentMethod,
        category: e.category,
        accountOwner: e.accountOwner,
        actualOperator: e.actualOperator,
        entryMode: e.entryMode,
      })),
      recentPersonalExpenses: recentPersonal.map((e) => ({
        id: e.id,
        amount: toMoneyNumber(e.amount),
        description: e.description,
        expenseDate: e.expenseDate,
        paymentMethod: e.paymentMethod,
        category: e.category,
      })),
      recentActivities,
      categoryBreakdown,
      memberContributions,
      submissionOverview,
    };
  }

  async getMonthlyReport(auth: AuthenticatedContext, filter: ReportFilter) {
    const { range, ...rest } = this.buildExpenseWhere(auth.householdId, filter);
    const expenses = await prisma.homeExpense.findMany({
      where: rest,
      select: { amount: true, expenseDate: true, paymentMethod: true },
      orderBy: { expenseDate: 'asc' },
    });

    const dailyMap = new Map<string, number>();
    const monthlyMap = new Map<string, number>();

    for (const e of expenses) {
      const amt = toMoneyNumber(e.amount);
      const dayKey = e.expenseDate.toISOString().slice(0, 10);
      const monthKey = e.expenseDate.toISOString().slice(0, 7);
      dailyMap.set(dayKey, Number(((dailyMap.get(dayKey) ?? 0) + amt).toFixed(2)));
      monthlyMap.set(monthKey, Number(((monthlyMap.get(monthKey) ?? 0) + amt).toFixed(2)));
    }

    return {
      dateRange: range,
      total: Number(expenses.reduce((s, e) => s + toMoneyNumber(e.amount), 0).toFixed(2)),
      count: expenses.length,
      dailySeries: Array.from(dailyMap.entries()).map(([date, total]) => ({ date, total })),
      monthlySeries: Array.from(monthlyMap.entries()).map(([month, total]) => ({ month, total })),
    };
  }

  async getCategoryReport(auth: AuthenticatedContext, filter: ReportFilter) {
    const { range, ...homeWhere } = this.buildExpenseWhere(auth.householdId, filter);
    const scope = filter.scope ?? 'HOME';

    const homeGroups =
      scope === 'HOME' || scope === 'COMBINED'
        ? await prisma.homeExpense.groupBy({
            by: ['categoryId'],
            where: homeWhere,
            _sum: { amount: true },
            _count: { id: true },
          })
        : [];

    const personalGroups =
      scope === 'PERSONAL' || scope === 'COMBINED'
        ? await prisma.personalExpense.groupBy({
            by: ['categoryId'],
            where: {
              ...homeWhere,
              accountOwnerId: auth.accountOwnerId,
            },
            _sum: { amount: true },
            _count: { id: true },
          })
        : [];

    const categories = await prisma.expenseCategory.findMany({
      where: { householdId: auth.householdId },
    });
    const catMap = new Map(categories.map((c) => [c.id, c]));

    const mapGroup = (
      groups: Array<{ categoryId: number; _sum: { amount: Prisma.Decimal | null }; _count: { id: number } }>,
      groupScope: 'HOME' | 'PERSONAL',
    ) =>
      groups.map((g) => {
        const c = catMap.get(g.categoryId);
        return {
          categoryId: g.categoryId,
          scope: groupScope,
          name: c?.name ?? 'Unknown',
          nameGu: c?.nameGu ?? null,
          color: c?.color ?? '#0D9488',
          icon: c?.icon ?? 'receipt',
          total: toMoneyNumber(g._sum.amount),
          count: g._count.id,
        };
      });

    const items = [
      ...mapGroup(homeGroups, 'HOME'),
      ...mapGroup(personalGroups, 'PERSONAL'),
    ].sort((a, b) => b.total - a.total);

    return { dateRange: range, items };
  }

  async getMemberReport(auth: AuthenticatedContext, filter: ReportFilter) {
    const { range, ...where } = this.buildExpenseWhere(auth.householdId, filter);
    const [groups, members] = await Promise.all([
      prisma.homeExpense.groupBy({
        by: ['accountOwnerId'],
        where,
        _sum: { amount: true },
        _count: { id: true },
      }),
      prisma.user.findMany({
        where: { householdId: auth.householdId },
        select: { id: true, displayName: true, fullName: true, avatarColor: true },
      }),
    ]);

    const memberMap = new Map(members.map((m) => [m.id, m]));
    const items = groups
      .map((g) => {
        const m = memberMap.get(g.accountOwnerId);
        return {
          memberId: g.accountOwnerId,
          displayName: m?.displayName ?? 'Member',
          fullName: m?.fullName ?? 'Member',
          avatarColor: m?.avatarColor ?? '#0D9488',
          total: toMoneyNumber(g._sum.amount),
          count: g._count.id,
        };
      })
      .sort((a, b) => b.total - a.total);

    return { dateRange: range, items };
  }

  async getPaymentSourceReport(auth: AuthenticatedContext, filter: ReportFilter) {
    const { range, ...where } = this.buildExpenseWhere(auth.householdId, filter);
    const [bySource, byMethod, sources] = await Promise.all([
      prisma.homeExpense.groupBy({
        by: ['paymentSourceId'],
        where,
        _sum: { amount: true },
        _count: { id: true },
      }),
      prisma.homeExpense.groupBy({
        by: ['paymentMethod'],
        where,
        _sum: { amount: true },
        _count: { id: true },
      }),
      prisma.paymentSource.findMany({
        where: { householdId: auth.householdId },
      }),
    ]);

    const sourceMap = new Map(sources.map((s) => [s.id, s]));
    const sourceBreakdown = bySource.map((g) => {
      const s = g.paymentSourceId ? sourceMap.get(g.paymentSourceId) : null;
      return {
        paymentSourceId: g.paymentSourceId,
        nickname: s?.nickname ?? 'Unspecified / Direct Cash',
        type: s?.type ?? 'CASH',
        total: toMoneyNumber(g._sum.amount),
        count: g._count.id,
      };
    });

    let cashTotal = 0;
    let onlineTotal = 0;
    for (const m of byMethod) {
      const amt = toMoneyNumber(m._sum.amount);
      if (m.paymentMethod === PaymentMethod.CASH) cashTotal += amt;
      else onlineTotal += amt;
    }

    return {
      dateRange: range,
      cashVsOnline: {
        cashTotal: Number(cashTotal.toFixed(2)),
        onlineTotal: Number(onlineTotal.toFixed(2)),
      },
      byMethod: byMethod.map((m) => ({
        method: m.paymentMethod,
        total: toMoneyNumber(m._sum.amount),
        count: m._count.id,
      })),
      bySource: sourceBreakdown,
    };
  }

  async getDebtReport(auth: AuthenticatedContext) {
    const debts = await prisma.debt.findMany({
      where: { householdId: auth.householdId, isDeleted: false },
      include: {
        repayments: { orderBy: { repaymentDate: 'desc' } },
      },
      orderBy: { debtDate: 'desc' },
    });

    const summary = {
      lentOriginal: 0,
      lentOutstanding: 0,
      borrowedOriginal: 0,
      borrowedOutstanding: 0,
      totalRepaymentsCount: 0,
      overdueCount: 0,
    };

    const now = new Date();
    const items = debts.map((d) => {
      const orig = toMoneyNumber(d.originalAmount);
      const out = toMoneyNumber(d.outstandingAmount);
      const isOverdue = Boolean(d.expectedRepaymentDate && d.expectedRepaymentDate < now && out > 0);
      if (isOverdue) summary.overdueCount += 1;

      if (d.type === DebtType.LENT) {
        summary.lentOriginal += orig;
        summary.lentOutstanding += out;
      } else {
        summary.borrowedOriginal += orig;
        summary.borrowedOutstanding += out;
      }
      summary.totalRepaymentsCount += d.repayments.length;

      return {
        id: d.id,
        type: d.type,
        counterpartyName: d.counterpartyName,
        originalAmount: orig,
        outstandingAmount: out,
        status: isOverdue ? 'OVERDUE' : d.status,
        debtDate: d.debtDate,
        expectedRepaymentDate: d.expectedRepaymentDate,
        repayments: d.repayments.map((r) => ({
          id: r.id,
          principalAmount: toMoneyNumber(r.principalAmount),
          interestAmount: toMoneyNumber(r.interestAmount),
          totalAmount: toMoneyNumber(r.totalAmount),
          repaymentDate: r.repaymentDate,
        })),
      };
    });

    return { summary, items };
  }

  async getPassbook(auth: AuthenticatedContext, filter: ReportFilter) {
    const preset = filter.preset === 'all' ? undefined : (filter.preset ?? 'this_month');
    const range = preset || filter.startDate || filter.endDate
      ? resolveDateRange(preset, filter.startDate, filter.endDate)
      : undefined;
    const dateFilter = range ? { gte: range.startDate, lte: range.endDate } : undefined;
    const entryType = filter.entryType ?? 'ALL';

    const includeHome = entryType === 'ALL' || entryType === 'HOME_EXPENSE';
    const includePersonal = entryType === 'ALL' || entryType === 'PERSONAL_EXPENSE';
    const includeDebt = entryType === 'ALL' || entryType === 'DEBT';
    const includeRepayment = entryType === 'ALL' || entryType === 'DEBT_REPAYMENT';
    const includeCash = entryType === 'ALL' || entryType === 'CASH_TX';
    const includeTransfer = entryType === 'ALL' || entryType === 'TRANSFER';

    const [homeRows, personalRows, debtRows, repaymentRows, cashRows, transferRows] = await Promise.all([
      includeHome
        ? prisma.homeExpense.findMany({
            where: {
              householdId: auth.householdId,
              isDeleted: false,
              ...(filter.memberId ? { accountOwnerId: filter.memberId } : {}),
              ...(filter.categoryId ? { categoryId: filter.categoryId } : {}),
              ...(filter.paymentSourceId ? { paymentSourceId: filter.paymentSourceId } : {}),
              ...(filter.paymentMethod ? { paymentMethod: filter.paymentMethod } : {}),
              ...(dateFilter ? { expenseDate: dateFilter } : {}),
            },
            include: {
              category: { select: { name: true } },
              paymentSource: { select: { nickname: true } },
              accountOwner: { select: { displayName: true } },
              actualOperator: { select: { displayName: true } },
            },
          })
        : Promise.resolve([]),
      includePersonal
        ? prisma.personalExpense.findMany({
            where: {
              householdId: auth.householdId,
              accountOwnerId: auth.accountOwnerId,
              isDeleted: false,
              ...(filter.categoryId ? { categoryId: filter.categoryId } : {}),
              ...(filter.paymentSourceId ? { paymentSourceId: filter.paymentSourceId } : {}),
              ...(filter.paymentMethod ? { paymentMethod: filter.paymentMethod } : {}),
              ...(dateFilter ? { expenseDate: dateFilter } : {}),
            },
            include: {
              category: { select: { name: true } },
              paymentSource: { select: { nickname: true } },
              accountOwner: { select: { displayName: true } },
              actualOperator: { select: { displayName: true } },
            },
          })
        : Promise.resolve([]),
      includeDebt && !filter.categoryId
        ? prisma.debt.findMany({
            where: {
              householdId: auth.householdId,
              isDeleted: false,
              ...(filter.memberId ? { accountOwnerId: filter.memberId } : {}),
              ...(filter.paymentSourceId ? { paymentSourceId: filter.paymentSourceId } : {}),
              ...(filter.paymentMethod ? { paymentMethod: filter.paymentMethod } : {}),
              ...(dateFilter ? { debtDate: dateFilter } : {}),
            },
            include: {
              paymentSource: { select: { nickname: true } },
              accountOwner: { select: { displayName: true } },
              actualOperator: { select: { displayName: true } },
            },
          })
        : Promise.resolve([]),
      includeRepayment && !filter.categoryId
        ? prisma.debtRepayment.findMany({
            where: {
              householdId: auth.householdId,
              ...(filter.memberId ? { accountOwnerId: filter.memberId } : {}),
              ...(filter.paymentSourceId ? { paymentSourceId: filter.paymentSourceId } : {}),
              ...(filter.paymentMethod ? { paymentMethod: filter.paymentMethod } : {}),
              ...(dateFilter ? { repaymentDate: dateFilter } : {}),
            },
            include: {
              debt: { select: { type: true, counterpartyName: true } },
              paymentSource: { select: { nickname: true } },
              accountOwner: { select: { displayName: true } },
              actualOperator: { select: { displayName: true } },
            },
          })
        : Promise.resolve([]),
      includeCash && !filter.categoryId && !filter.paymentSourceId && (!filter.paymentMethod || filter.paymentMethod === PaymentMethod.CASH)
        ? prisma.cashTransaction.findMany({
            where: {
              householdId: auth.householdId,
              type: { in: ['OPENING', 'ADDITION', 'WITHDRAWAL', 'ADJUSTMENT'] },
              ...(filter.memberId ? { accountOwnerId: filter.memberId } : {}),
              ...(dateFilter ? { transactionDate: dateFilter } : {}),
            },
            include: {
              wallet: { select: { name: true } },
              accountOwner: { select: { displayName: true } },
              actualOperator: { select: { displayName: true } },
            },
          })
        : Promise.resolve([]),
      includeTransfer && !filter.categoryId
        ? prisma.financialTransfer.findMany({
            where: {
              householdId: auth.householdId,
              ...(filter.memberId ? { accountOwnerId: filter.memberId } : {}),
              ...(dateFilter ? { transferDate: dateFilter } : {}),
            },
            include: {
              fromPaymentSource: { select: { nickname: true } },
              toWallet: { select: { name: true } },
              accountOwner: { select: { displayName: true } },
              actualOperator: { select: { displayName: true } },
            },
          })
        : Promise.resolve([]),
    ]);

    const rawRows: Omit<PassbookRow, 'runningBalance'>[] = [];

    for (const e of homeRows) {
      rawRows.push({
        id: `home_${e.id}`,
        date: e.expenseDate,
        entryType: 'HOME_EXPENSE',
        particulars: e.description,
        category: e.category.name,
        paymentMethod: e.paymentMethod,
        paymentSource: e.paymentSource?.nickname ?? '-',
        memberName: e.accountOwner.displayName,
        operatorName: e.actualOperator.displayName,
        entryMode: e.entryMode,
        debit: toMoneyNumber(e.amount),
        credit: 0,
      });
    }

    for (const e of personalRows) {
      rawRows.push({
        id: `personal_${e.id}`,
        date: e.expenseDate,
        entryType: 'PERSONAL_EXPENSE',
        particulars: `${e.description} (Personal)`,
        category: e.category.name,
        paymentMethod: e.paymentMethod,
        paymentSource: e.paymentSource?.nickname ?? '-',
        memberName: e.accountOwner.displayName,
        operatorName: e.actualOperator.displayName,
        entryMode: e.entryMode,
        debit: toMoneyNumber(e.amount),
        credit: 0,
      });
    }

    for (const d of debtRows) {
      const amt = toMoneyNumber(d.originalAmount);
      rawRows.push({
        id: `debt_${d.id}`,
        date: d.debtDate,
        entryType: 'DEBT',
        particulars: `${d.type === DebtType.LENT ? 'Lent to' : 'Borrowed from'} ${d.counterpartyName}: ${d.purpose}`,
        category: d.type === DebtType.LENT ? 'Money Lent' : 'Money Borrowed',
        paymentMethod: d.paymentMethod,
        paymentSource: d.paymentSource?.nickname ?? '-',
        memberName: d.accountOwner.displayName,
        operatorName: d.actualOperator.displayName,
        entryMode: d.entryMode,
        debit: d.type === DebtType.LENT ? amt : 0,
        credit: d.type === DebtType.BORROWED ? amt : 0,
      });
    }

    for (const r of repaymentRows) {
      const amt = toMoneyNumber(r.totalAmount);
      const isReceiving = r.debt.type === DebtType.LENT;
      rawRows.push({
        id: `repay_${r.id}`,
        date: r.repaymentDate,
        entryType: 'DEBT_REPAYMENT',
        particulars: `Repayment ${isReceiving ? 'from' : 'to'} ${r.debt.counterpartyName}`,
        category: 'Debt Repayment',
        paymentMethod: r.paymentMethod,
        paymentSource: r.paymentSource?.nickname ?? '-',
        memberName: r.accountOwner.displayName,
        operatorName: r.actualOperator.displayName,
        entryMode: r.entryMode,
        debit: isReceiving ? 0 : amt,
        credit: isReceiving ? amt : 0,
      });
    }

    for (const c of cashRows) {
      const signed = toMoneyNumber(c.signedAmount);
      rawRows.push({
        id: `cash_${c.id}`,
        date: c.transactionDate,
        entryType: 'CASH_TX',
        particulars: c.description,
        category: `Cash (${c.type})`,
        paymentMethod: 'CASH',
        paymentSource: c.wallet.name,
        memberName: c.accountOwner.displayName,
        operatorName: c.actualOperator.displayName,
        entryMode: c.entryMode,
        debit: signed < 0 ? Math.abs(signed) : 0,
        credit: signed >= 0 ? signed : 0,
      });
    }

    for (const tr of transferRows) {
      const amt = toMoneyNumber(tr.amount);
      rawRows.push({
        id: `transfer_${tr.id}`,
        date: tr.transferDate,
        entryType: 'TRANSFER',
        particulars: tr.description,
        category: 'Bank/Wallet Transfer',
        paymentMethod: 'BANK_TRANSFER',
        paymentSource: `${tr.fromPaymentSource?.nickname ?? 'Account'} → ${tr.toWallet?.name ?? 'Wallet'}`,
        memberName: tr.accountOwner.displayName,
        operatorName: tr.actualOperator.displayName,
        entryMode: tr.entryMode,
        debit: 0,
        credit: amt,
      });
    }

    const searchTerm = filter.search?.trim().toLowerCase();
    const filtered = rawRows.filter((row) => {
      const amt = row.debit > 0 ? row.debit : row.credit;
      if (filter.minAmount !== undefined && amt < filter.minAmount) return false;
      if (filter.maxAmount !== undefined && amt > filter.maxAmount) return false;
      if (searchTerm) {
        const hay = `${row.particulars} ${row.category} ${row.paymentSource} ${row.memberName}`.toLowerCase();
        if (!hay.includes(searchTerm)) return false;
      }
      return true;
    });

    // Compute chronological running balance (Credit - Debit)
    filtered.sort((a, b) => a.date.getTime() - b.date.getTime());
    let running = 0;
    const withBalance: PassbookRow[] = filtered.map((r) => {
      running = Number((running + r.credit - r.debit).toFixed(2));
      return { ...r, runningBalance: running };
    });

    const totalDebit = Number(withBalance.reduce((s, r) => s + r.debit, 0).toFixed(2));
    const totalCredit = Number(withBalance.reduce((s, r) => s + r.credit, 0).toFixed(2));

    if ((filter.sortOrder ?? 'desc') === 'desc') {
      withBalance.reverse();
    }

    return {
      dateRange: range ?? null,
      summary: {
        count: withBalance.length,
        totalDebit,
        totalCredit,
        netFlow: Number((totalCredit - totalDebit).toFixed(2)),
      },
      rows: withBalance,
    };
  }

  async exportReport(
    auth: AuthenticatedContext,
    format: 'pdf' | 'xlsx' | 'csv',
    reportType: string,
    filter: ReportFilter,
  ): Promise<{ buffer: Buffer; mimeType: string; fileName: string }> {
    const { items } = await this.getExportRows(auth, reportType, filter);

    await auditService.log({
      householdId: auth.householdId,
      actorId: auth.operatorId,
      accountOwnerId: auth.accountOwnerId,
      actionType: 'REPORT_EXPORTED',
      module: 'REPORTS',
      metadata: { format, reportType, rowCount: items.length },
    });

    const timestamp = new Date().toISOString().slice(0, 10);
    const baseName = `family_expense_${reportType}_${timestamp}`;

    if (format === 'csv') {
      const csvText = stringify(items, { header: true });
      return {
        buffer: Buffer.from(csvText, 'utf-8'),
        mimeType: 'text/csv',
        fileName: `${baseName}.csv`,
      };
    }

    if (format === 'xlsx') {
      const workbook = new ExcelJS.Workbook();
      const sheet = workbook.addWorksheet(reportType.toUpperCase());
      if (items.length > 0) {
        sheet.columns = Object.keys(items[0]).map((key) => ({
          header: key,
          key,
          width: 22,
        }));
        items.forEach((row) => sheet.addRow(row));
      } else {
        sheet.addRow(['No records found for selected filters']);
      }
      const arrayBuf = await workbook.xlsx.writeBuffer();
      return {
        buffer: Buffer.from(arrayBuf),
        mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        fileName: `${baseName}.xlsx`,
      };
    }

    // PDF export using pdfkit
    const buffer = await new Promise<Buffer>((resolve, reject) => {
      const doc = new PDFDocument({ margin: 40, size: 'A4' });
      const chunks: Buffer[] = [];
      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      doc.fontSize(18).fillColor('#0D9488').text('Family Expense Manager Report');
      doc.fontSize(11).fillColor('#334155').text(`Report Type: ${reportType.toUpperCase()}`);
      doc.text(`Generated At (UTC): ${new Date().toISOString()}`);
      doc.moveDown();

      if (items.length === 0) {
        doc.fontSize(12).text('No records found for the selected filters.');
      } else {
        items.slice(0, 200).forEach((row, index) => {
          const line = Object.entries(row)
            .map(([k, v]) => `${k}: ${v}`)
            .join(' | ');
          doc.fontSize(9).fillColor('#0F172A').text(`${index + 1}. ${line}`);
          doc.moveDown(0.35);
        });
      }

      doc.end();
    });

    return {
      buffer,
      mimeType: 'application/pdf',
      fileName: `${baseName}.pdf`,
    };
  }

  private async getExportRows(
    auth: AuthenticatedContext,
    reportType: string,
    filter: ReportFilter,
  ): Promise<{ items: Array<Record<string, string | number>> }> {
    if (reportType === 'passbook') {
      const r = await this.getPassbook(auth, filter);
      return {
        items: r.rows.map((row) => ({
          Date: row.date.toISOString().slice(0, 10),
          Type: row.entryType,
          Particulars: row.particulars,
          Category: row.category,
          PaymentMethod: row.paymentMethod,
          PaymentSource: row.paymentSource,
          Member: row.memberName,
          DebitINR: row.debit,
          CreditINR: row.credit,
          NetBalanceINR: row.runningBalance,
        })),
      };
    }
    if (reportType === 'category') {
      const r = await this.getCategoryReport(auth, filter);
      return {
        items: r.items.map((i) => ({
          Category: i.name,
          Scope: i.scope,
          Transactions: i.count,
          TotalAmountINR: i.total,
        })),
      };
    }
    if (reportType === 'member') {
      const r = await this.getMemberReport(auth, filter);
      return {
        items: r.items.map((i) => ({
          Member: i.fullName,
          Transactions: i.count,
          TotalAmountINR: i.total,
        })),
      };
    }
    if (reportType === 'debt') {
      const r = await this.getDebtReport(auth);
      return {
        items: r.items.map((d) => ({
          Type: d.type,
          Counterparty: d.counterpartyName,
          OriginalAmountINR: d.originalAmount,
          OutstandingAmountINR: d.outstandingAmount,
          Status: d.status,
          Date: d.debtDate.toISOString().slice(0, 10),
        })),
      };
    }
    if (reportType === 'personal_expenses') {
      const where = this.buildExpenseWhere(auth.householdId, filter);
      const { range: _r, ...cleanWhere } = where;
      const rows = await prisma.personalExpense.findMany({
        where: { ...cleanWhere, accountOwnerId: auth.accountOwnerId },
        include: { category: true, paymentSource: true },
        orderBy: { expenseDate: 'desc' },
      });
      return {
        items: rows.map((e) => ({
          Date: e.expenseDate.toISOString().slice(0, 10),
          Category: e.category.name,
          Description: e.description,
          PaymentMethod: e.paymentMethod,
          PaymentSource: e.paymentSource?.nickname ?? 'N/A',
          AmountINR: toMoneyNumber(e.amount),
        })),
      };
    }

    const where = this.buildExpenseWhere(auth.householdId, filter);
    const { range: _r, ...cleanWhere } = where;
    const rows = await prisma.homeExpense.findMany({
      where: cleanWhere,
      include: { category: true, paymentSource: true, accountOwner: true, actualOperator: true },
      orderBy: { expenseDate: 'desc' },
    });
    return {
      items: rows.map((e) => ({
        Date: e.expenseDate.toISOString().slice(0, 10),
        Category: e.category.name,
        Description: e.description,
        PaymentMethod: e.paymentMethod,
        PaymentSource: e.paymentSource?.nickname ?? 'N/A',
        Owner: e.accountOwner.displayName,
        AddedBy: e.actualOperator.displayName,
        EntryMode: e.entryMode,
        AmountINR: toMoneyNumber(e.amount),
      })),
    };
  }
}

export const reportService = new ReportService();
