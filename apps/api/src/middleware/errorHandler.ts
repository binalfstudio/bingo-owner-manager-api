import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { logger } from '../lib/logger';

export function errorHandler(
  err: any,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  // Zod validation error — 400 with field details
  if (err instanceof ZodError) {
    res.status(400).json({
      error:  'Validation failed',
      fields: err.errors.map(e => ({ field: e.path.join('.'), message: e.message })),
    });
    return;
  }

  // Prisma unique constraint — 409
  if (err?.code === 'P2002') {
    const field = err.meta?.target?.[0] ?? 'field';
    res.status(409).json({ error: `${field} already exists` });
    return;
  }

  // Prisma record not found — 404
  if (err?.code === 'P2025') {
    res.status(404).json({ error: 'Record not found' });
    return;
  }

  // JWT errors
  if (err?.name === 'JsonWebTokenError' || err?.name === 'TokenExpiredError') {
    res.status(401).json({ error: 'Invalid or expired token' });
    return;
  }

  // Unknown — 500
  logger.error('Unhandled error', {
    message: err?.message,
    stack:   err?.stack,
    path:    req.path,
    method:  req.method,
    body:    req.body,
  });

  res.status(500).json({
    error: process.env.NODE_ENV === 'production'
      ? 'Internal server error'
      : err?.message ?? 'Internal server error',
    ...(process.env.NODE_ENV !== 'production' && { details: err?.toString() }),
  });
}
