import { Router, IRouter, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../db/prisma';
import { requireJwt, requireLicenseKey } from '../middleware/auth';
import { strictLimit } from '../middleware/rateLimit';
import { validate } from '../lib/validate';
import { logger } from '../lib/logger';

const router: IRouter = Router();

const activateSchema = z.object({
  licenseKey: z.string().min(1),
  machineId:  z.string().min(1, 'machineId is required'),
});

// ── POST /api/licenses/activate  (Bingo Hall Desktop) ────────────────────────
router.post('/activate', strictLimit, validate(activateSchema), requireLicenseKey, async (
  req: Request, res: Response, next: NextFunction
): Promise<void> => {
  try {
    const license  = (req as any).license;
    const { machineId } = req.body as z.infer<typeof activateSchema>;

    if (license.machineId && license.machineId !== machineId) {
      res.status(409).json({ error: 'License already activated on a different machine' });
      return;
    }
    if (license.status === 'expired') {
      res.status(403).json({ error: 'License has expired' });
      return;
    }
    if (license.status === 'disabled') {
      res.status(403).json({ error: 'License is disabled' });
      return;
    }

    const updated = await prisma.license.update({
      where: { id: license.id },
      data:  { machineId, activatedAt: license.activatedAt ?? new Date(), status: 'active' },
    });

    await prisma.auditLog.create({ data: {
      action: 'activate_license', entityType: 'License',
      entityId: license.id, detail: machineId, ip: req.ip,
    }});

    logger.info(`License activated: ${license.licenseKey} on machine ${machineId}`);
    res.json({ success: true, customerId: updated.customerId,
               expiryDate: updated.expiryDate?.toISOString() ?? null });
  } catch (err) { next(err); }
});

// ── GET /api/licenses/validate/:licenseKey  (Bingo Hall Desktop) ──────────────
router.get('/validate/:licenseKey', strictLimit, requireLicenseKey, async (
  req: Request, res: Response, next: NextFunction
): Promise<void> => {
  try {
    const license = (req as any).license;
    const expired = license.expiryDate && new Date(license.expiryDate) < new Date();
    res.json({
      success:    true,
      valid:      !expired && license.status === 'active',
      status:     expired ? 'expired' : license.status,
      expiryDate: license.expiryDate?.toISOString() ?? null,
    });
  } catch (err) { next(err); }
});

// ── GET /api/licenses  (Owner JWT — list all) ─────────────────────────────────
router.get('/', requireJwt, async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { customerId, status, page = '1', limit = '20' } = req.query as Record<string, string>;
    const where: any = {};
    if (customerId) where.customerId = customerId;
    if (status)     where.status     = status;

    const [licenses, total] = await Promise.all([
      prisma.license.findMany({
        where, skip: (Number(page) - 1) * Number(limit), take: Number(limit),
        orderBy: { createdAt: 'desc' },
        include: { customer: { select: { id: true, hallName: true } } },
      }),
      prisma.license.count({ where }),
    ]);
    res.json({ success: true, licenses, total });
  } catch (err) { next(err); }
});

// ── PUT /api/licenses/:id/status  (Owner JWT — enable/disable) ────────────────
router.put('/:id/status', requireJwt, async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const statusSchema = z.object({ status: z.enum(['active', 'disabled', 'expired']) });
    const { status } = statusSchema.parse(req.body);

    const license = await prisma.license.update({
      where: { id: req.params.id }, data: { status },
    });

    await prisma.auditLog.create({ data: {
      action: `license_status_${status}`, entityType: 'License',
      entityId: req.params.id, detail: status, ip: req.ip,
    }});

    res.json({ success: true, license });
  } catch (err) { next(err); }
});

export default router;
