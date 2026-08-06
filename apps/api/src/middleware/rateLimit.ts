import rateLimit from 'express-rate-limit';

/** General — 200 req/min per IP */
export const generalLimit = rateLimit({
  windowMs: 60_000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please slow down' },
});

/** Auth endpoints — 10 attempts/min to prevent brute force */
export const authLimit = rateLimit({
  windowMs: 60_000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many login attempts' },
});

/** Strict — license activate / recharge verify — 20/min */
export const strictLimit = rateLimit({
  windowMs: 60_000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests on this endpoint' },
});
