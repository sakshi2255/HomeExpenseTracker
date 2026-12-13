import { Request, Response } from 'express';
import { adminService } from '../services/admin.service';
import { prisma } from '../database/prisma';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';

export const getAdminDashboard = asyncHandler(async (req: Request, res: Response) => {
  const data = await adminService.getAdminDashboard(req.auth!.householdId);
  return sendSuccess(res, data, 'Admin dashboard retrieved');
});

export const listActivityLogs = asyncHandler(async (req: Request, res: Response) => {
  const result = await adminService.listActivityLogs(req.auth!.householdId, {
    page: req.query.page ? Number(req.query.page) : 1,
    limit: req.query.limit ? Number(req.query.limit) : 30,
    module: req.query.module as string | undefined,
    actionType: req.query.actionType as string | undefined,
    actorId: req.query.actorId ? Number(req.query.actorId) : undefined,
    filterHouseholdId: req.query.householdId ? Number(req.query.householdId) : undefined,
  });
  return sendSuccess(res, result.items, 'Activity logs retrieved', 200, result.meta);
});

export const getActivityLogDetail = asyncHandler(async (req: Request, res: Response) => {
  const log = await adminService.getActivityLogById(req.auth!.householdId, Number(req.params.id));
  return sendSuccess(res, log, 'Activity log detail retrieved');
});

export const getMemberActivity = asyncHandler(async (req: Request, res: Response) => {
  const data = await adminService.getMemberActivityMonitoring(req.auth!.householdId);
  return sendSuccess(res, data, 'Member activity overview retrieved');
});

export const getSubmissions = asyncHandler(async (req: Request, res: Response) => {
  const year = req.query.year ? Number(req.query.year) : undefined;
  const month = req.query.month ? Number(req.query.month) : undefined;
  const data = await adminService.getMonthlySubmissions(req.auth!.householdId, year, month);
  return sendSuccess(res, data, 'Monthly submissions retrieved');
});

export const confirmSubmission = asyncHandler(async (req: Request, res: Response) => {
  const record = await adminService.confirmMonthlySubmission(req.auth!, req.body);
  return sendSuccess(res, record, 'Monthly submission status saved');
});

export const getHouseholdSettings = asyncHandler(async (req: Request, res: Response) => {
  const settings = await adminService.getHouseholdSettings(req.auth!.householdId);
  return sendSuccess(res, settings, 'Household settings retrieved');
});

export const updateHouseholdSettings = asyncHandler(async (req: Request, res: Response) => {
  const settings = await adminService.updateHouseholdSettings(req.auth!, req.body);
  return sendSuccess(res, settings, 'Household settings updated');
});

export const getBackupSnapshot = asyncHandler(async (req: Request, res: Response) => {
  const snapshot = await adminService.generateBackupSnapshot(req.auth!);
  return sendSuccess(res, snapshot, 'Household backup generated');
});

export const listNotifications = asyncHandler(async (req: Request, res: Response) => {
  const items = await prisma.notification.findMany({
    where: { householdId: req.auth!.householdId, userId: req.auth!.accountOwnerId },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
  return sendSuccess(res, items, 'Notifications retrieved');
});

export const markNotificationRead = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  await prisma.notification.updateMany({
    where: {
      id,
      householdId: req.auth!.householdId,
      userId: req.auth!.accountOwnerId,
    },
    data: { isRead: true, readAt: new Date() },
  });
  return sendSuccess(res, { id, isRead: true }, 'Notification marked as read');
});

export const updateNotificationPreferences = asyncHandler(async (req: Request, res: Response) => {
  const prefs = await prisma.notificationPreference.upsert({
    where: { userId: req.auth!.operatorId },
    update: req.body,
    create: {
      householdId: req.auth!.householdId,
      userId: req.auth!.operatorId,
      ...req.body,
    },
  });
  return sendSuccess(res, prefs, 'Notification preferences updated');
});
