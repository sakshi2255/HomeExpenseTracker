import { Request, Response } from 'express';
import { DebtStatus, DebtType } from '@prisma/client';
import { debtService } from '../services/debt.service';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';

export const listDebts = asyncHandler(async (req: Request, res: Response) => {
  const debts = await debtService.listDebts(req.auth!.householdId, {
    type: req.query.type as DebtType | undefined,
    status: req.query.status as DebtStatus | undefined,
    search: req.query.search as string | undefined,
  });
  return sendSuccess(res, debts, 'Debts retrieved');
});

export const getDebt = asyncHandler(async (req: Request, res: Response) => {
  const debt = await debtService.getDebtById(req.auth!.householdId, Number(req.params.id));
  return sendSuccess(res, debt, 'Debt details retrieved');
});

export const createDebt = asyncHandler(async (req: Request, res: Response) => {
  const debt = await debtService.createDebt(req.auth!, req.body);
  return sendSuccess(res, debt, 'Debt record created', 201);
});

export const updateDebt = asyncHandler(async (req: Request, res: Response) => {
  const debt = await debtService.updateDebt(req.auth!, Number(req.params.id), req.body);
  return sendSuccess(res, debt, 'Debt record updated');
});

export const deleteDebt = asyncHandler(async (req: Request, res: Response) => {
  const result = await debtService.deleteDebt(req.auth!, Number(req.params.id));
  return sendSuccess(res, result, 'Debt record deleted');
});

export const recordRepayment = asyncHandler(async (req: Request, res: Response) => {
  const result = await debtService.recordRepayment(req.auth!, Number(req.params.id), req.body);
  return sendSuccess(res, result, 'Repayment recorded', 201);
});

export const listRepayments = asyncHandler(async (req: Request, res: Response) => {
  const repayments = await debtService.listRepayments(req.auth!.householdId, Number(req.params.id));
  return sendSuccess(res, repayments, 'Repayments retrieved');
});
