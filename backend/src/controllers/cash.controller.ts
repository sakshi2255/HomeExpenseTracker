import { Request, Response } from 'express';
import { cashService } from '../services/cash.service';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';

export const getCashOverview = asyncHandler(async (req: Request, res: Response) => {
  const data = await cashService.getCashOverview(req.auth!);
  return sendSuccess(res, data, 'Cash overview retrieved');
});

export const getBalance = asyncHandler(async (req: Request, res: Response) => {
  const data = await cashService.getVerifiedBalance(
    req.auth!,
    req.query.walletId ? Number(req.query.walletId) : undefined,
  );
  return sendSuccess(res, data, 'Verified cash balance calculated');
});

export const listTransactions = asyncHandler(async (req: Request, res: Response) => {
  const page = Number(req.query.page || 1);
  const limit = Number(req.query.limit || 25);
  const walletId = req.query.walletId ? Number(req.query.walletId) : undefined;
  const result = await cashService.listTransactions(req.auth!, { walletId, page, limit });
  return sendSuccess(res, result.items, 'Cash transactions retrieved', 200, result.meta);
});

export const createWallet = asyncHandler(async (req: Request, res: Response) => {
  const wallet = await cashService.createWallet(req.auth!, req.body);
  return sendSuccess(res, wallet, 'Cash wallet created', 201);
});

export const createTransaction = asyncHandler(async (req: Request, res: Response) => {
  const tx = await cashService.recordTransaction(req.auth!, req.body);
  return sendSuccess(res, tx, 'Cash transaction recorded', 201);
});

export const createTransfer = asyncHandler(async (req: Request, res: Response) => {
  const transfer = await cashService.recordTransfer(req.auth!, req.body);
  return sendSuccess(res, transfer, 'Transfer recorded (excluded from expenses)', 201);
});
