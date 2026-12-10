import { Request, Response } from 'express';
import { reportService } from '../services/report.service';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';

export const getDashboard = asyncHandler(async (req: Request, res: Response) => {
  const data = await reportService.getDashboard(req.auth!, req.query as never);
  return sendSuccess(res, data, 'Dashboard data calculated');
});

export const getMonthlyReport = asyncHandler(async (req: Request, res: Response) => {
  const data = await reportService.getMonthlyReport(req.auth!, req.query as never);
  return sendSuccess(res, data, 'Monthly expenditure report retrieved');
});

export const getCategoryReport = asyncHandler(async (req: Request, res: Response) => {
  const data = await reportService.getCategoryReport(req.auth!, req.query as never);
  return sendSuccess(res, data, 'Category report retrieved');
});

export const getMemberReport = asyncHandler(async (req: Request, res: Response) => {
  const data = await reportService.getMemberReport(req.auth!, req.query as never);
  return sendSuccess(res, data, 'Member contribution report retrieved');
});

export const getPaymentSourceReport = asyncHandler(async (req: Request, res: Response) => {
  const data = await reportService.getPaymentSourceReport(req.auth!, req.query as never);
  return sendSuccess(res, data, 'Payment source report retrieved');
});

export const getDebtReport = asyncHandler(async (req: Request, res: Response) => {
  const data = await reportService.getDebtReport(req.auth!);
  return sendSuccess(res, data, 'Debt report retrieved');
});

export const getPassbook = asyncHandler(async (req: Request, res: Response) => {
  const data = await reportService.getPassbook(req.auth!, req.query as never);
  return sendSuccess(res, data, 'Passbook ledger retrieved');
});

export const exportReport = asyncHandler(async (req: Request, res: Response) => {
  const format = (req.query.format as 'pdf' | 'xlsx' | 'csv') ?? 'csv';
  const reportType = (req.query.reportType as string) ?? 'home_expenses';
  const file = await reportService.exportReport(req.auth!, format, reportType, req.query as never);

  res.setHeader('Content-Type', file.mimeType);
  res.setHeader('Content-Disposition', `attachment; filename="${file.fileName}"`);
  return res.status(200).send(file.buffer);
});
