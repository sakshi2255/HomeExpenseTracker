import { Request, Response } from 'express';
import { salaryService } from '../services/salary.service';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';

export const listSalaries = asyncHandler(async (req: Request, res: Response) => {
  const data = await salaryService.listUserSalaries(req.auth!);
  return sendSuccess(res, data, 'Salaries retrieved');
});

export const createSalary = asyncHandler(async (req: Request, res: Response) => {
  const salary = await salaryService.createSalary(req.auth!, req.body);
  return sendSuccess(res, salary, 'Salary setup saved', 201);
});

export const updateSalary = asyncHandler(async (req: Request, res: Response) => {
  const salary = await salaryService.updateSalary(req.auth!, Number(req.params.id), req.body);
  return sendSuccess(res, salary, 'Salary updated');
});

export const deleteSalary = asyncHandler(async (req: Request, res: Response) => {
  const result = await salaryService.deleteSalary(req.auth!, Number(req.params.id));
  return sendSuccess(res, result, 'Salary deleted');
});

export const creditSalary = asyncHandler(async (req: Request, res: Response) => {
  const result = await salaryService.creditSalary(req.auth!, Number(req.params.id), req.body);
  return sendSuccess(res, result, 'Salary credited to account balance', 201);
});

export const deleteSalaryCredit = asyncHandler(async (req: Request, res: Response) => {
  const result = await salaryService.deleteSalaryCredit(req.auth!, Number(req.params.id));
  return sendSuccess(res, result, 'Salary credit entry deleted');
});
