import { Router, IRouter, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../db/prisma';
import { requireJwt } from '../middleware/auth';
import { validate } from '../lib/validate';

const router: IRouter = Router();
router.use(requireJwt);

const packageSchema = z.object({
  name:   z.string().min(1, 'Name is required').max(100),
  price:  z.number().int().positive('Price must be positive'),
  points: z.number().int().positive('Points must be positive'),
  active: z.boolean().optional().default(true),
});

const updateSchema = packageSchema.partial();

// ── GET /api/packages ─────────────────────────────────────────────────────────
router.get('/', async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const packages = await prisma.package.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        _count: { select: { payments: true, rechargeCodes: true } },
      },
    });
    res.json({ success: true, packages });
  } catch (err) { next(err); }
});

// ── GET /api/packages/:id ─────────────────────────────────────────────────────
router.get('/:id', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const pkg = await prisma.package.findUnique({ where: { id: req.params.id } });
    if (!pkg) { res.status(404).json({ error: 'Package not found' }); return; }
    res.json({ success: true, package: pkg });
  } catch (err) { next(err); }
});

// ── POST /api/packages ────────────────────────────────────────────────────────
router.post('/', validate(packageSchema), async (
  req: Request, res: Response, next: NextFunction
): Promise<void> => {
  try {
    const pkg = await prisma.package.create({ data: req.body });
    res.status(201).json({ success: true, package: pkg });
  } catch (err) { next(err); }
});

// ── PUT /api/packages/:id ─────────────────────────────────────────────────────
router.put('/:id', validate(updateSchema), async (
  req: Request, res: Response, next: NextFunction
): Promise<void> => {
  try {
    const pkg = await prisma.package.update({
      where: { id: req.params.id },
      data:  req.body,
    });
    res.json({ success: true, package: pkg });
  } catch (err) { next(err); }
});

// ── DELETE /api/packages/:id ──────────────────────────────────────────────────
router.delete('/:id', async (
  req: Request, res: Response, next: NextFunction
): Promise<void> => {
  try {
    const inUse = await prisma.payment.count({ where: { packageId: req.params.id } });
    if (inUse > 0) {
      res.status(409).json({ error: 'Cannot delete: package has payments linked to it' });
      return;
    }
    await prisma.package.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (err) { next(err); }
});

export default router;
