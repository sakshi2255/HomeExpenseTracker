import { Request, Response } from 'express';
import { authService } from '../services/auth.service';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';

function getClientMeta(req: Request) {
  return {
    ipAddress: req.ip || req.socket.remoteAddress || undefined,
    userAgent: req.get('user-agent')?.slice(0, 255) || undefined,
    deviceInfo: typeof req.body?.deviceInfo === 'string' ? req.body.deviceInfo : undefined,
  };
}

export const getHouseholds = asyncHandler(async (_req: Request, res: Response) => {
  const households = await authService.getRegisteredHouseholds();
  return sendSuccess(res, households, 'Registered households retrieved');
});

export const getProfiles = asyncHandler(async (req: Request, res: Response) => {
  const rawHouseholdId = req.query.householdId;
  const parsedId =
    typeof rawHouseholdId === 'string' && /^\d+$/.test(rawHouseholdId)
      ? Number(rawHouseholdId)
      : undefined;
  const profiles = await authService.getSelectableProfiles(parsedId);
  return sendSuccess(res, profiles, 'Family member profiles retrieved');
});

export const verifyFamily = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.verifyFamilyAccess(req.body.familyName, req.body.familyPin);
  return sendSuccess(res, result, 'Family verified');
});

export const registerFamily = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.registerFamily(req.body, getClientMeta(req));
  return sendSuccess(res, result, 'Family and administrator registered successfully', 201);
});

export const registerMember = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.registerMember(req.body, getClientMeta(req));
  return sendSuccess(res, result, 'Family member registered successfully', 201);
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.loginWithPassword(req.body, getClientMeta(req));
  return sendSuccess(res, result, 'Login successful');
});

export const pinLogin = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.loginWithPin(req.body, getClientMeta(req));
  return sendSuccess(res, result, 'PIN login successful');
});

export const familyLogin = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.loginWithFamilyPin(req.body, getClientMeta(req));
  return sendSuccess(res, result, 'Signed in with Family PIN');
});

export const refresh = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.refreshAccessToken(req.body.refreshToken, getClientMeta(req));
  return sendSuccess(res, result, 'Token refreshed');
});

export const logout = asyncHandler(async (req: Request, res: Response) => {
  await authService.logout(
    req.auth!.operatorId,
    req.auth!.householdId,
    req.auth!.sessionId,
    getClientMeta(req),
  );
  return sendSuccess(res, null, 'Logged out successfully');
});

export const assistedAccess = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.startAssistedAccess(
    req.auth!.operatorId,
    req.auth!.householdId,
    req.auth!.role,
    req.auth!.sessionId,
    req.body,
    getClientMeta(req),
  );
  return sendSuccess(res, result, 'Assisted access session started');
});

export const endAssistedAccess = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.endAssistedAccess(
    req.auth!.operatorId,
    req.auth!.householdId,
    req.auth!.role,
    req.auth!.sessionId,
    req.auth!.accountOwnerId,
    getClientMeta(req),
  );
  return sendSuccess(res, result, 'Returned to own member session');
});

export const resetPin = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.resetPin(
    req.auth!.operatorId,
    req.auth!.householdId,
    req.auth!.role,
    req.body,
    getClientMeta(req),
  );
  return sendSuccess(res, result, 'PIN reset successfully');
});

export const resetFamilyPin = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.resetFamilyPin(
    req.auth!.operatorId,
    req.auth!.householdId,
    req.body,
    getClientMeta(req),
  );
  return sendSuccess(res, result, 'Family PIN updated successfully');
});

export const getMe = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.getCurrentSessionContext(
    req.auth!.operatorId,
    req.auth!.accountOwnerId,
    req.auth!.entryMode,
  );
  return sendSuccess(res, result, 'Session context retrieved');
});
