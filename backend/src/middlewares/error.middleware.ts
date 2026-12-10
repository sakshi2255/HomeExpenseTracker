import { NextFunction, Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import { AppError } from '../utils/appError';
import { sendError } from '../utils/apiResponse';
import { env } from '../config/env';

export function notFoundHandler(req: Request, res: Response): Response {
  return sendError(res, `Endpoint not found: ${req.method} ${req.originalUrl}`, 404, 'ROUTE_NOT_FOUND');
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): Response {
  if (err instanceof AppError) {
    return sendError(res, err.message, err.statusCode, err.code, err.details);
  }

  if (err instanceof ZodError) {
    return sendError(res, 'Validation failed', 422, 'VALIDATION_ERROR', err.flatten().fieldErrors);
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      return sendError(res, 'A duplicate record already exists', 409, 'DUPLICATE_RECORD', err.meta);
    }
    if (err.code === 'P2025') {
      return sendError(res, 'Requested record was not found', 404, 'NOT_FOUND');
    }
    if (err.code === 'P2003') {
      return sendError(res, 'Invalid reference to a related record', 400, 'INVALID_REFERENCE', err.meta);
    }
  }

  if (err instanceof Error && err.name === 'MulterError') {
    return sendError(res, err.message, 400, 'FILE_UPLOAD_ERROR');
  }

  const message =
    env.NODE_ENV === 'production'
      ? 'An unexpected server error occurred'
      : err instanceof Error
        ? err.message
        : 'Unknown server error';

  if (env.NODE_ENV !== 'test') {
    console.error('[Unhandled Error]', err);
  }

  return sendError(res, message, 500, 'INTERNAL_ERROR');
}
