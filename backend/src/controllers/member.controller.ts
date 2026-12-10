import { Request, Response } from 'express';
import { memberService } from '../services/member.service';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';

export const listMembers = asyncHandler(async (req: Request, res: Response) => {
  const members = await memberService.listMembers(req.auth!.householdId);
  return sendSuccess(res, members, 'Members retrieved');
});

export const getMember = asyncHandler(async (req: Request, res: Response) => {
  const member = await memberService.getMemberById(req.auth!.householdId, Number(req.params.id));
  return sendSuccess(res, member, 'Member retrieved');
});

export const createMember = asyncHandler(async (req: Request, res: Response) => {
  const member = await memberService.createMember(
    req.auth!.householdId,
    req.auth!.operatorId,
    req.auth!.role,
    req.body,
  );
  return sendSuccess(res, member, 'Member created successfully', 201);
});

export const updateMember = asyncHandler(async (req: Request, res: Response) => {
  const member = await memberService.updateMember(
    req.auth!.householdId,
    req.auth!.operatorId,
    req.auth!.role,
    Number(req.params.id),
    req.body,
  );
  return sendSuccess(res, member, 'Member updated successfully');
});

export const updateMemberStatus = asyncHandler(async (req: Request, res: Response) => {
  const member = await memberService.updateMemberStatus(
    req.auth!.householdId,
    req.auth!.operatorId,
    Number(req.params.id),
    req.body.status,
  );
  return sendSuccess(res, member, 'Member status updated');
});

export const updateMemberPermissions = asyncHandler(async (req: Request, res: Response) => {
  const member = await memberService.updateMemberPermissions(
    req.auth!.householdId,
    req.auth!.operatorId,
    Number(req.params.id),
    req.body.permissions,
  );
  return sendSuccess(res, member, 'Member permissions updated');
});

export const listAssistedGrants = asyncHandler(async (req: Request, res: Response) => {
  const targetId = req.params.id ? Number(req.params.id) : undefined;
  const grants = await memberService.listAssistedGrants(req.auth!.householdId, targetId);
  return sendSuccess(res, grants, 'Assisted access grants retrieved');
});

export const upsertAssistedGrant = asyncHandler(async (req: Request, res: Response) => {
  const grant = await memberService.upsertAssistedAccessGrant(
    req.auth!.householdId,
    req.auth!.operatorId,
    Number(req.params.id),
    req.body,
  );
  return sendSuccess(res, grant, 'Assisted access permission saved');
});

export const updateMyProfile = asyncHandler(async (req: Request, res: Response) => {
  const profile = await memberService.updateOwnProfile(
    req.auth!.householdId,
    req.auth!.operatorId,
    req.body,
  );
  return sendSuccess(res, profile, 'Profile updated');
});
