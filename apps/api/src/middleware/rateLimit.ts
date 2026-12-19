import rateLimit from 'express-rate-limit';
import { RequestHandler } from 'express';

/** General — 500 req/min per IP */
export const generalLimit: RequestHandler = rateLimit({
  windowMs: 60_000,
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please slow down' },
});

/** Auth endpoints — single-owner app, no need for aggressive limiting.
 *  200 attempts/min is generous enough to prevent abuse while never
 *  blocking a legitimate owner retrying login. */
export const authLimit: RequestHandler = rateLimit({
  windowMs: 60_000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many login attempts, please wait a moment' },
});

/** Strict — license activate / recharge verify — 100/min */
export const strictLimit: RequestHandler = rateLimit({
  windowMs: 60_000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests on this endpoint' },
});
