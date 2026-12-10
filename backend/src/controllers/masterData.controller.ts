import { Request, Response } from 'express';
import { CategoryScope } from '@prisma/client';
import { masterDataService } from '../services/masterData.service';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';

export const listCategories = asyncHandler(async (req: Request, res: Response) => {
  const scope = req.query.scope as CategoryScope | undefined;
  const includeInactive = req.query.includeInactive === 'true';
  const includeArchived = req.query.includeArchived === 'true';
  const categories = await masterDataService.listCategories(req.auth!.householdId, {
    scope,
    includeInactive,
    includeArchived,
  });
  return sendSuccess(res, categories, 'Categories retrieved');
});

export const createCategory = asyncHandler(async (req: Request, res: Response) => {
  const category = await masterDataService.createCategory(
    req.auth!.householdId,
    req.auth!.operatorId,
    req.body,
  );
  return sendSuccess(res, category, 'Category created', 201);
});

export const updateCategory = asyncHandler(async (req: Request, res: Response) => {
  const category = await masterDataService.updateCategory(
    req.auth!.householdId,
    req.auth!.operatorId,
    Number(req.params.id),
    req.body,
  );
  return sendSuccess(res, category, 'Category updated');
});

export const updateCategoryStatus = asyncHandler(async (req: Request, res: Response) => {
  const category = await masterDataService.updateCategoryStatus(
    req.auth!.householdId,
    req.auth!.operatorId,
    Number(req.params.id),
    req.body,
  );
  return sendSuccess(res, category, 'Category status updated');
});

export const deleteCategory = asyncHandler(async (req: Request, res: Response) => {
  const result = await masterDataService.deleteOrArchiveCategory(
    req.auth!.householdId,
    req.auth!.operatorId,
    Number(req.params.id),
  );
  return sendSuccess(res, result, 'Category processed');
});

export const listPaymentSources = asyncHandler(async (req: Request, res: Response) => {
  const includeInactive = req.query.includeInactive === 'true';
  const sources = await masterDataService.listPaymentSources(
    req.auth!.householdId,
    includeInactive,
  );
  return sendSuccess(res, sources, 'Payment sources retrieved');
});

export const createPaymentSource = asyncHandler(async (req: Request, res: Response) => {
  const source = await masterDataService.createPaymentSource(
    req.auth!.householdId,
    req.auth!.operatorId,
    req.body,
  );
  return sendSuccess(res, source, 'Payment source created', 201);
});

export const updatePaymentSource = asyncHandler(async (req: Request, res: Response) => {
  const source = await masterDataService.updatePaymentSource(
    req.auth!.householdId,
    req.auth!.operatorId,
    Number(req.params.id),
    req.body,
  );
  return sendSuccess(res, source, 'Payment source updated');
});

export const deletePaymentSource = asyncHandler(async (req: Request, res: Response) => {
  const source = await masterDataService.deletePaymentSource(
    req.auth!.householdId,
    req.auth!.operatorId,
    Number(req.params.id),
  );
  return sendSuccess(res, source, 'Payment source removed');
});
