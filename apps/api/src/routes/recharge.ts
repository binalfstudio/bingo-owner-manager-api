import { Router, IRouter, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../db/prisma';
import { requireLicenseKey, requireJwt } from '../middleware/auth';
import { strictLimit } from '../middleware/rateLimit';
import { validate } from '../lib/validate';
import { logger } from '../lib/logger';

const router: IRouter = Router();

const verifySchema = z.object({
  code:       z.string().min(1, 'code is required'),
  licenseKey: z.string().min(1, 'licenseKey is required'),
});

// ── POST /api/recharge/verify  (Bingo Hall Desktop) ──────────────────────────
router.post('/verify', strictLimit, validate(verifySchema), requireLicenseKey, async (
  req: Request, res: Response, next: NextFunction
): Promise<void> => {
  try {
    const license = (req as any).license;
    const { code } = req.body as z.infer<typeof verifySchema>;

    const rc = await prisma.rechargeCode.findUnique({ where: { code } });
    if (!rc) {
      res.status(404).json({ error: 'Recharge code not found' });
      return;
    }
    if (rc.customerId !== license.customerId) {
      res.status(403).json({ error: 'Code does not belong to this customer' });
      return;
    }
    if (rc.status === 'used') {
      res.status(409).json({ error: 'Recharge code has already been used' });
      return;
    }

    // Atomic update — mark used
    const updated = await prisma.rechargeCode.update({
      where: { id: rc.id },
      data:  { status: 'used', usedAt: new Date() },
    });

    await prisma.auditLog.create({ data: {
      action: 'verify_recharge', entityType: 'RechargeCode',
      entityId: rc.id, detail: `code=${code} points=${rc.points}`, ip: req.ip,
    }});

    logger.info(`Recharge code used: ${code} — ${rc.points} points for customer ${rc.customerId}`);
    res.json({ success: true, points: updated.points, packageId: updated.packageId });
  } catch (err) { next(err); }
});

// ── GET /api/recharge  (Owner JWT — list all) ─────────────────────────────────
router.get('/', requireJwt, async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { customerId, status, page = '1', limit = '20' } = req.query as Record<string, string>;
    const where: any = {};
    if (customerId) where.customerId = customerId;
    if (status)     where.status     = status;

    const [codes, total] = await Promise.all([
      prisma.rechargeCode.findMany({
        where, skip: (Number(page) - 1) * Number(limit), take: Number(limit),
        orderBy: { createdAt: 'desc' },
        include: {
          customer: { select: { id: true, hallName: true } },
          package:  { select: { id: true, name: true } },
        },
      }),
      prisma.rechargeCode.count({ where }),
    ]);
    res.json({ success: true, codes, total });
  } catch (err) { next(err); }
});

export default router;
