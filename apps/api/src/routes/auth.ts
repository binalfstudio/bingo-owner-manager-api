import { Router, IRouter, Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../db/prisma';
import { signToken } from '../lib/jwt';
import { requireJwt } from '../middleware/auth';
import { authLimit } from '../middleware/rateLimit';
import { validate } from '../lib/validate';

const router: IRouter = Router();

const loginSchema = z.object({
  email:    z.string().email('Invalid email'),
  password: z.string().min(1, 'Password is required'),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword:     z.string().min(8, 'New password must be at least 8 characters'),
});

// ── POST /api/auth/login ──────────────────────────────────────────────────────
router.post('/login', authLimit, validate(loginSchema), async (
  req: Request, res: Response, next: NextFunction
): Promise<void> => {
  try {
    const { email, password } = req.body as z.infer<typeof loginSchema>;

    const owner = await prisma.ownerUser.findUnique({ where: { email } });
    if (!owner) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    const valid = await bcrypt.compare(password, owner.passwordHash);
    if (!valid) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    const token = signToken({ ownerId: owner.id, email: owner.email });

    res.json({
      success: true,
      token,
      owner: { id: owner.id, email: owner.email },
    });
  } catch (err) { next(err); }
});

// ── GET /api/auth/me ──────────────────────────────────────────────────────────
router.get('/me', requireJwt, async (
  req: Request, res: Response, next: NextFunction
): Promise<void> => {
  try {
    const payload = (req as any).owner;
    const owner   = await prisma.ownerUser.findUnique({
      where:  { id: payload.ownerId },
      select: { id: true, email: true, createdAt: true },
    });
    if (!owner) { res.status(404).json({ error: 'Owner not found' }); return; }
    res.json({ success: true, owner });
  } catch (err) { next(err); }
});

// ── POST /api/auth/change-password ────────────────────────────────────────────
router.post('/change-password', requireJwt, validate(changePasswordSchema), async (
  req: Request, res: Response, next: NextFunction
): Promise<void> => {
  try {
    const payload = (req as any).owner;
    const { currentPassword, newPassword } = req.body as z.infer<typeof changePasswordSchema>;

    const owner = await prisma.ownerUser.findUnique({ where: { id: payload.ownerId } });
    if (!owner) { res.status(404).json({ error: 'Owner not found' }); return; }

    const valid = await bcrypt.compare(currentPassword, owner.passwordHash);
    if (!valid) { res.status(401).json({ error: 'Current password is incorrect' }); return; }

    const newHash = await bcrypt.hash(newPassword, 12);
    await prisma.ownerUser.update({
      where: { id: owner.id },
      data:  { passwordHash: newHash },
    });

    res.json({ success: true, message: 'Password changed successfully' });
  } catch (err) { next(err); }
});

export default router;
