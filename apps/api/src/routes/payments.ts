import { Router, IRouter, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../db/prisma';
import { requireJwt } from '../middleware/auth';
import { validate } from '../lib/validate';

const router: IRouter = Router();
router.use(requireJwt);

const METHODS = ['Cash', 'Telebirr', 'CBE Birr', 'Bank Transfer', 'Other'] as const;

const paymentSchema = z.object({
  customerId:    z.string().min(1, 'Customer is required'),
  packageId:     z.string().min(1, 'Package is required'),
  amount:        z.number().int().positive('Amount must be positive'),
  paymentMethod: z.enum(METHODS, { errorMap: () => ({ message: 'Invalid payment method' }) }),
  date:          z.string().datetime().optional(),
  notes:         z.string().max(500).optional().nullable(),
});

// ── GET /api/payments ─────────────────────────────────────────────────────────
router.get('/', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { customerId, page = '1', limit = '50' } = req.query as Record<string, string>;
    const skip  = (Number(page) - 1) * Number(limit);
    const where = customerId ? { customerId } : {};

    const [payments, total, aggregate] = await Promise.all([
      prisma.payment.findMany({
        where,
        skip,
        take: Number(limit),
        orderBy: { date: 'desc' },
        include: {
          customer: { select: { id: true, hallName: true, ownerName: true } },
          package:  { select: { id: true, name: true, price: true } },
        },
      }),
      prisma.payment.count({ where }),
      prisma.payment.aggregate({ where, _sum: { amount: true } }),
    ]);

    res.json({
      success: true,
      payments,
      total,
      totalRevenue: aggregate._sum.amount ?? 0,
      page:  Number(page),
      limit: Number(limit),
    });
  } catch (err) { next(err); }
});

// ── POST /api/payments ────────────────────────────────────────────────────────
router.post('/', validate(paymentSchema), async (
  req: Request, res: Response, next: NextFunction
): Promise<void> => {
  try {
    const data = req.body as z.infer<typeof paymentSchema>;
    const payment = await prisma.payment.create({
      data: {
        customerId:    data.customerId,
        packageId:     data.packageId,
        amount:        data.amount,
        paymentMethod: data.paymentMethod,
        date:          data.date ? new Date(data.date) : new Date(),
        notes:         data.notes ?? null,
      },
      include: {
        customer: { select: { id: true, hallName: true } },
        package:  { select: { id: true, name: true } },
      },
    });
    res.status(201).json({ success: true, payment });
  } catch (err) { next(err); }
});

// ── DELETE /api/payments/:id ──────────────────────────────────────────────────
router.delete('/:id', async (
  req: Request, res: Response, next: NextFunction
): Promise<void> => {
  try {
    await prisma.payment.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (err) { next(err); }
});

export default router;
