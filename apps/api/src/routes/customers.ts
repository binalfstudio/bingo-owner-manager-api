import { Router, IRouter, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../db/prisma';
import { requireJwt } from '../middleware/auth';
import { validate } from '../lib/validate';
import { createId } from '@paralleldrive/cuid2';

const router: IRouter = Router();
router.use(requireJwt);

const customerSchema = z.object({
  id:        z.string().optional(),
  hallName:  z.string().min(1, 'Hall name is required').max(100),
  ownerName: z.string().min(1, 'Owner name is required').max(100),
  phone:     z.string().min(1, 'Phone is required').max(20),
  location:  z.string().min(1, 'Location is required').max(100),
  email:     z.string().email().optional().nullable(),
  status:    z.enum(['active', 'inactive']).default('active'),
});

const updateSchema = customerSchema.partial().omit({ id: true });

// ── GET /api/customers ────────────────────────────────────────────────────────
router.get('/', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { search, status, page = '1', limit = '20' } = req.query as Record<string, string>;
    const skip = (Number(page) - 1) * Number(limit);

    const where: any = {};
    if (status) where.status = status;
    if (search) {
      where.OR = [
        { hallName:  { contains: search, mode: 'insensitive' } },
        { ownerName: { contains: search, mode: 'insensitive' } },
        { phone:     { contains: search } },
        { location:  { contains: search, mode: 'insensitive' } },
      ];
    }

    const [customers, total] = await Promise.all([
      prisma.customer.findMany({
        where,
        skip,
        take: Number(limit),
        orderBy: { createdAt: 'desc' },
        include: {
          _count: { select: { licenses: true, rechargeCodes: true, payments: true } },
        },
      }),
      prisma.customer.count({ where }),
    ]);

    res.json({ success: true, customers, total, page: Number(page), limit: Number(limit) });
  } catch (err) { next(err); }
});

// ── GET /api/customers/:id ────────────────────────────────────────────────────
router.get('/:id', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const customer = await prisma.customer.findUnique({
      where: { id: req.params.id },
      include: {
        licenses:      { orderBy: { createdAt: 'desc' } },
        rechargeCodes: { orderBy: { createdAt: 'desc' }, take: 10 },
        payments:      { orderBy: { date: 'desc' }, take: 10 },
      },
    });
    if (!customer) { res.status(404).json({ error: 'Customer not found' }); return; }
    res.json({ success: true, customer });
  } catch (err) { next(err); }
});

// ── POST /api/customers ───────────────────────────────────────────────────────
router.post('/', validate(customerSchema), async (
  req: Request, res: Response, next: NextFunction
): Promise<void> => {
  try {
    const data = req.body as z.infer<typeof customerSchema>;
    const customer = await prisma.customer.create({
      data: {
        id:        createId(),
        hallName:  data.hallName,
        ownerName: data.ownerName,
        phone:     data.phone,
        location:  data.location,
        email:     data.email ?? null,
        status:    data.status,
      }
    });
    res.status(201).json({ success: true, customer });
  } catch (err) { next(err); }
});

// ── PUT /api/customers/:id ────────────────────────────────────────────────────
router.put('/:id', validate(updateSchema), async (
  req: Request, res: Response, next: NextFunction
): Promise<void> => {
  try {
    const customer = await prisma.customer.update({
      where: { id: req.params.id },
      data:  req.body,
    });
    res.json({ success: true, customer });
  } catch (err) { next(err); }
});

// ── DELETE /api/customers/:id ─────────────────────────────────────────────────
router.delete('/:id', async (
  req: Request, res: Response, next: NextFunction
): Promise<void> => {
  try {
    await prisma.customer.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (err) { next(err); }
});

export default router;
