import { RoleCode, SubmissionStatus, UserStatus } from '@prisma/client';
import { prisma } from '../database/prisma';
import { auditService } from './audit.service';
import { toDecimal, toMoneyNumber } from '../utils/decimal';
import { ForbiddenError, NotFoundError } from '../utils/appError';
import { AuthenticatedContext } from '../types/auth.types';

export class AdminService {
  async getAdminDashboard(householdId: number) {
    const now = new Date();
    const year = now.getUTCFullYear();
    const month = now.getUTCMonth() + 1;

    const [
      members,
      homeCount,
      personalCount,
      debtCount,
      submissions,
      recentEdits,
      recentDeletions,
      recentLogins,
      recentActivity,
    ] = await Promise.all([
      prisma.user.findMany({
        where: { householdId },
        include: { role: true },
        orderBy: { createdAt: 'asc' },
      }),
      prisma.homeExpense.count({ where: { householdId, isDeleted: false } }),
      prisma.personalExpense.count({ where: { householdId, isDeleted: false } }),
      prisma.debt.count({ where: { householdId, isDeleted: false } }),
      prisma.monthlySubmission.findMany({
        where: { householdId, year, month },
      }),
      prisma.activityLog.findMany({
        where: { householdId, actionType: { contains: 'UPDATED' } },
        include: { actor: { select: { id: true, displayName: true } } },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
      prisma.activityLog.findMany({
        where: { householdId, actionType: { contains: 'DELETED' } },
        include: { actor: { select: { id: true, displayName: true } } },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
      prisma.loginSession.findMany({
        where: { householdId },
        include: { user: { select: { id: true, displayName: true, fullName: true } } },
        orderBy: { createdAt: 'desc' },
        take: 15,
      }),
      prisma.activityLog.findMany({
        where: { householdId },
        include: {
          actor: { select: { id: true, displayName: true } },
          accountOwner: { select: { id: true, displayName: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 15,
      }),
    ]);

    const subMap = new Map(submissions.map((s) => [s.userId, s]));
    const activeMembers = members.filter((m) => m.status === UserStatus.ACTIVE);
    const inactiveMembers = members.filter((m) => m.status !== UserStatus.ACTIVE);

    const membersPendingSubmission = activeMembers.filter((m) => {
      const sub = subMap.get(m.id);
      return !sub || sub.status === SubmissionStatus.PENDING;
    });

    const membersSubmitted = activeMembers.filter((m) => {
      const sub = subMap.get(m.id);
      return sub && (sub.status === SubmissionStatus.COMPLETED || sub.status === SubmissionStatus.NO_EXPENSES);
    });

    return {
      counts: {
        registeredMembers: members.length,
        activeMembers: activeMembers.length,
        inactiveMembers: inactiveMembers.length,
        membersWithEntriesOrConfirmed: membersSubmitted.length,
        membersPendingSubmission: membersPendingSubmission.length,
        totalTransactions: homeCount + personalCount + debtCount,
        homeExpenseCount: homeCount,
        personalExpenseCount: personalCount,
        debtCount,
      },
      pendingSubmissionMembers: membersPendingSubmission.map((m) => ({
        id: m.id,
        displayName: m.displayName,
        fullName: m.fullName,
      })),
      recentEdits,
      recentDeletions,
      recentLogins,
      recentActivity,
    };
  }

  async listActivityLogs(
    householdId: number,
    query: {
      page?: number;
      limit?: number;
      module?: string;
      actionType?: string;
      actorId?: number;
    },
  ) {
    const page = query.page ?? 1;
    const limit = Math.min(100, query.limit ?? 30);
    const skip = (page - 1) * limit;

    const where = {
      householdId,
      ...(query.module ? { module: query.module } : {}),
      ...(query.actionType ? { actionType: query.actionType } : {}),
      ...(query.actorId ? { actorId: query.actorId } : {}),
    };

    const [items, total] = await Promise.all([
      prisma.activityLog.findMany({
        where,
        include: {
          actor: { select: { id: true, displayName: true, fullName: true } },
          accountOwner: { select: { id: true, displayName: true, fullName: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.activityLog.count({ where }),
    ]);

    return {
      items,
      meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    };
  }

  async getActivityLogById(householdId: number, id: number) {
    const log = await prisma.activityLog.findFirst({
      where: { id, householdId },
      include: {
        actor: { select: { id: true, displayName: true, fullName: true } },
        accountOwner: { select: { id: true, displayName: true, fullName: true } },
      },
    });
    if (!log) throw new NotFoundError('Activity log record not found');
    return log;
  }

  async getMemberActivityMonitoring(householdId: number) {
    const now = new Date();
    const year = now.getUTCFullYear();
    const month = now.getUTCMonth() + 1;

    const members = await prisma.user.findMany({
      where: { householdId },
      include: { role: true },
      orderBy: { createdAt: 'asc' },
    });

    const results = await Promise.all(
      members.map(async (m) => {
        const [addedCount, editCount, deleteCount, lastActivity, submission] = await Promise.all([
          prisma.homeExpense.count({
            where: { householdId, accountOwnerId: m.id, isDeleted: false },
          }),
          prisma.activityLog.count({
            where: { householdId, actorId: m.id, actionType: { contains: 'UPDATED' } },
          }),
          prisma.activityLog.count({
            where: { householdId, actorId: m.id, actionType: { contains: 'DELETED' } },
          }),
          prisma.activityLog.findFirst({
            where: { householdId, actorId: m.id },
            orderBy: { createdAt: 'desc' },
          }),
          prisma.monthlySubmission.findUnique({
            where: {
              householdId_userId_year_month: {
                householdId,
                userId: m.id,
                year,
                month,
              },
            },
          }),
        ]);

        return {
          memberId: m.id,
          fullName: m.fullName,
          displayName: m.displayName,
          roleCode: m.role.code,
          status: m.status,
          avatarColor: m.avatarColor,
          lastLoginAt: m.lastLoginAt,
          lastActivityAt: lastActivity?.createdAt ?? null,
          lastActionType: lastActivity?.actionType ?? null,
          transactionsAdded: addedCount,
          editsCount: editCount,
          deletionsCount: deleteCount,
          monthlySubmissionStatus: submission?.status ?? SubmissionStatus.PENDING,
        };
      }),
    );

    return results;
  }

  async getMonthlySubmissions(householdId: number, year?: number, month?: number) {
    const now = new Date();
    const targetYear = year ?? now.getUTCFullYear();
    const targetMonth = month ?? now.getUTCMonth() + 1;

    const [members, submissions] = await Promise.all([
      prisma.user.findMany({
        where: { householdId },
        select: { id: true, fullName: true, displayName: true, avatarColor: true, status: true },
        orderBy: { createdAt: 'asc' },
      }),
      prisma.monthlySubmission.findMany({
        where: { householdId, year: targetYear, month: targetMonth },
      }),
    ]);

    const subMap = new Map(submissions.map((s) => [s.userId, s]));
    return {
      year: targetYear,
      month: targetMonth,
      members: members.map((m) => {
        const sub = subMap.get(m.id);
        return {
          userId: m.id,
          fullName: m.fullName,
          displayName: m.displayName,
          avatarColor: m.avatarColor,
          userStatus: m.status,
          status:
            sub?.status ??
            (m.status !== UserStatus.ACTIVE ? SubmissionStatus.NOT_APPLICABLE : SubmissionStatus.PENDING),
          confirmedAt: sub?.confirmedAt ?? null,
          notes: sub?.notes ?? null,
        };
      }),
    };
  }

  async confirmMonthlySubmission(
    auth: AuthenticatedContext,
    input: {
      year: number;
      month: number;
      status: SubmissionStatus;
      notes?: string | null;
      targetUserId?: number;
    },
  ) {
    const targetId = input.targetUserId ?? auth.accountOwnerId;
    const isAdmin = auth.role === RoleCode.SUPER_ADMIN || auth.role === RoleCode.ADMIN;
    if (targetId !== auth.accountOwnerId && !isAdmin) {
      throw new ForbiddenError('Only administrators can update another member’s submission status');
    }

    const record = await prisma.$transaction(async (tx) => {
      const saved = await tx.monthlySubmission.upsert({
        where: {
          householdId_userId_year_month: {
            householdId: auth.householdId,
            userId: targetId,
            year: input.year,
            month: input.month,
          },
        },
        update: {
          status: input.status,
          notes: input.notes ?? null,
          confirmedAt: new Date(),
          updatedById: auth.operatorId,
        },
        create: {
          householdId: auth.householdId,
          userId: targetId,
          year: input.year,
          month: input.month,
          status: input.status,
          notes: input.notes ?? null,
          confirmedAt: new Date(),
          updatedById: auth.operatorId,
        },
      });

      await auditService.log(
        {
          householdId: auth.householdId,
          actorId: auth.operatorId,
          accountOwnerId: targetId,
          actionType: 'MONTHLY_SUBMISSION_CONFIRMED',
          module: 'SUBMISSIONS',
          affectedRecordId: saved.id,
          newValues: { year: input.year, month: input.month, status: input.status },
        },
        tx,
      );

      return saved;
    });

    return record;
  }

  async getHouseholdSettings(householdId: number) {
    const [household, settings] = await Promise.all([
      prisma.household.findUnique({ where: { id: householdId } }),
      prisma.householdSetting.findUnique({ where: { householdId } }),
    ]);

    return {
      householdName: household?.name ?? '',
      currency: household?.currency ?? 'INR',
      timezone: household?.timezone ?? 'Asia/Kolkata',
      ...(settings ?? {}),
      requireReceiptAboveAmount: settings?.requireReceiptAboveAmount
        ? toMoneyNumber(settings.requireReceiptAboveAmount)
        : null,
      monthlyBudgetLimit: settings?.monthlyBudgetLimit
        ? toMoneyNumber(settings.monthlyBudgetLimit)
        : null,
    };
  }

  async updateHouseholdSettings(
    auth: AuthenticatedContext,
    input: {
      householdName?: string;
      adminCanViewPersonalExpenses?: boolean;
      membersCanViewHouseholdCash?: boolean;
      enableIndividualCashWallets?: boolean;
      requireReceiptAboveAmount?: number | null;
      monthlyBudgetLimit?: number | null;
      submissionReminderDay?: number;
      defaultLanguage?: string;
    },
  ) {
    await prisma.$transaction(async (tx) => {
      if (input.householdName) {
        await tx.household.update({
          where: { id: auth.householdId },
          data: { name: input.householdName.trim() },
        });
      }

      const { householdName: _h, ...settingFields } = input;
      await tx.householdSetting.upsert({
        where: { householdId: auth.householdId },
        update: {
          ...settingFields,
          ...(input.requireReceiptAboveAmount !== undefined
            ? {
                requireReceiptAboveAmount:
                  input.requireReceiptAboveAmount !== null
                    ? toDecimal(input.requireReceiptAboveAmount)
                    : null,
              }
            : {}),
          ...(input.monthlyBudgetLimit !== undefined
            ? {
                monthlyBudgetLimit:
                  input.monthlyBudgetLimit !== null ? toDecimal(input.monthlyBudgetLimit) : null,
              }
            : {}),
        },
        create: {
          householdId: auth.householdId,
          adminCanViewPersonalExpenses: input.adminCanViewPersonalExpenses ?? false,
          membersCanViewHouseholdCash: input.membersCanViewHouseholdCash ?? true,
          enableIndividualCashWallets: input.enableIndividualCashWallets ?? false,
          submissionReminderDay: input.submissionReminderDay ?? 28,
          defaultLanguage: input.defaultLanguage ?? 'en',
        },
      });

      await auditService.log(
        {
          householdId: auth.householdId,
          actorId: auth.operatorId,
          actionType: 'HOUSEHOLD_SETTINGS_UPDATED',
          module: 'SETTINGS',
          affectedRecordId: auth.householdId,
          newValues: input,
        },
        tx,
      );
    });

    return this.getHouseholdSettings(auth.householdId);
  }

  async generateBackupSnapshot(auth: AuthenticatedContext) {
    const [
      household,
      settings,
      categories,
      paymentSources,
      homeExpenses,
      debts,
      cashWallets,
      cashTransactions,
      transfers,
    ] = await Promise.all([
      prisma.household.findUnique({
        where: { id: auth.householdId },
        select: { id: true, name: true, currency: true, timezone: true, isActive: true, createdAt: true, updatedAt: true },
      }),
      prisma.householdSetting.findUnique({ where: { householdId: auth.householdId } }),
      prisma.expenseCategory.findMany({ where: { householdId: auth.householdId } }),
      prisma.paymentSource.findMany({ where: { householdId: auth.householdId } }),
      prisma.homeExpense.findMany({ where: { householdId: auth.householdId } }),
      prisma.debt.findMany({
        where: { householdId: auth.householdId },
        include: { repayments: true },
      }),
      prisma.cashWallet.findMany({ where: { householdId: auth.householdId } }),
      prisma.cashTransaction.findMany({ where: { householdId: auth.householdId } }),
      prisma.financialTransfer.findMany({ where: { householdId: auth.householdId } }),
    ]);

    await auditService.log({
      householdId: auth.householdId,
      actorId: auth.operatorId,
      actionType: 'HOUSEHOLD_BACKUP_EXPORTED',
      module: 'SETTINGS',
      affectedRecordId: auth.householdId,
    });

    return {
      exportedAt: new Date().toISOString(),
      schemaVersion: '1.0.0',
      household,
      settings,
      categories,
      paymentSources,
      homeExpenses,
      debts,
      cashWallets,
      cashTransactions,
      transfers,
    };
  }
}

export const adminService = new AdminService();
