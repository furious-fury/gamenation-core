// backend/src/middlewares/errorHandler.ts
import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';

type HttpError = Error & { status?: number; statusCode?: number };

export function errorHandler(
  err: HttpError,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  // A schema.parse() in a handler failed: the client sent bad input. Same
  // body shape as the validate() middleware.
  if (err instanceof ZodError) {
    res.status(400).json({
      message: 'Validation failed',
      errors: err.errors.map((e) => ({ field: e.path.join('.'), message: e.message })),
    });
    return;
  }

  console.error(err.stack);
  // Our error classes set statusCode (e.g. TooManyRequests); some libraries
  // set status.
  res.status(err.statusCode ?? err.status ?? 500).json({
    error: {
      message: err.message || 'Internal Server Error',
    },
  });
}
