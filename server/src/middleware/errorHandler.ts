import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../utils/AppError.js';

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ZodError) {
    return res.status(400).json({ message: 'Invalid input', details: err.flatten() });
  }
  const isAppError = err instanceof AppError;
  const status = isAppError ? err.statusCode : 500;
  const message = isAppError ? err.message : 'Something went wrong';
  if (!isAppError) console.error(err);
  res.status(status).json({
    message,
    ...(isAppError && err.details ? { details: err.details } : {}),
  });
}
