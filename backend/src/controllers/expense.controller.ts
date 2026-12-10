import { Request, Response } from 'express';
import { expenseService } from '../services/expense.service';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import { ValidationError } from '../utils/appError';

export const listHomeExpenses = asyncHandler(async (req: Request, res: Response) => {
  const result = await expenseService.listHomeExpenses(req.auth!.householdId, req.query as never);
  return sendSuccess(res, result.items, 'Home expenses retrieved', 200, result.meta);
});

export const getHomeExpense = asyncHandler(async (req: Request, res: Response) => {
  const expense = await expenseService.getHomeExpenseById(req.auth!.householdId, Number(req.params.id));
  return sendSuccess(res, expense, 'Home expense retrieved');
});

export const createHomeExpense = asyncHandler(async (req: Request, res: Response) => {
  const expense = await expenseService.createHomeExpense(req.auth!, req.body);
  return sendSuccess(res, expense, 'Home expense recorded', 201);
});

export const updateHomeExpense = asyncHandler(async (req: Request, res: Response) => {
  const expense = await expenseService.updateHomeExpense(req.auth!, Number(req.params.id), req.body);
  return sendSuccess(res, expense, 'Home expense updated');
});

export const deleteHomeExpense = asyncHandler(async (req: Request, res: Response) => {
  const result = await expenseService.deleteHomeExpense(req.auth!, Number(req.params.id));
  return sendSuccess(res, result, 'Home expense deleted');
});

export const uploadHomeAttachment = asyncHandler(async (req: Request, res: Response) => {
  if (!req.file) throw new ValidationError('Receipt file is required');
  const attachment = await expenseService.addAttachment(req.auth!, 'HOME', Number(req.params.id), req.file);
  return sendSuccess(res, attachment, 'Receipt uploaded', 201);
});

// Personal Expenses
export const listPersonalExpenses = asyncHandler(async (req: Request, res: Response) => {
  const result = await expenseService.listPersonalExpenses(req.auth!, req.query as never);
  return sendSuccess(res, result.items, 'Personal expenses retrieved', 200, result.meta);
});

export const getPersonalExpense = asyncHandler(async (req: Request, res: Response) => {
  const expense = await expenseService.getPersonalExpenseById(req.auth!, Number(req.params.id));
  return sendSuccess(res, expense, 'Personal expense retrieved');
});

export const createPersonalExpense = asyncHandler(async (req: Request, res: Response) => {
  const expense = await expenseService.createPersonalExpense(req.auth!, req.body);
  return sendSuccess(res, expense, 'Personal expense recorded', 201);
});

export const updatePersonalExpense = asyncHandler(async (req: Request, res: Response) => {
  const expense = await expenseService.updatePersonalExpense(req.auth!, Number(req.params.id), req.body);
  return sendSuccess(res, expense, 'Personal expense updated');
});

export const deletePersonalExpense = asyncHandler(async (req: Request, res: Response) => {
  const result = await expenseService.deletePersonalExpense(req.auth!, Number(req.params.id));
  return sendSuccess(res, result, 'Personal expense deleted');
});

export const uploadPersonalAttachment = asyncHandler(async (req: Request, res: Response) => {
  if (!req.file) throw new ValidationError('Receipt file is required');
  const attachment = await expenseService.addAttachment(req.auth!, 'PERSONAL', Number(req.params.id), req.file);
  return sendSuccess(res, attachment, 'Receipt uploaded', 201);
});
