import { Router, IRouter, Request, Response, NextFunction } from 'express';
import { prisma } from '../db/prisma';
import { requireJwt } from '../middleware/auth';

const router: IRouter = Router();
router.use(requireJwt);

// ── GET /api/reports/dashboard ────────────────────────────────────────────────
router.get('/dashboard', async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const [
      totalCustomers,
      activeCustomers,
      totalLicenses,
      activeLicenses,
      expiredLicenses,
      totalRevenue,
      packagesSold,
      totalCodes,
      usedCodes,
    ] = await Promise.all([
      prisma.customer.count(),
      prisma.customer.count({ where: { status: 'active' } }),
      prisma.license.count(),
      prisma.license.count({ where: { status: 'active' } }),
      prisma.license.count({ where: { status: 'expired' } }),
      prisma.payment.aggregate({ _sum: { amount: true } }),
      prisma.payment.count(),
      prisma.rechargeCode.count(),
      prisma.rechargeCode.count({ where: { status: 'used' } }),
    ]);

    res.json({
      success: true,
      stats: {
        totalCustomers,
        activeCustomers,
        inactiveCustomers: totalCustomers - activeCustomers,
        totalLicenses,
        activeLicenses,
        expiredLicenses,
        disabledLicenses: totalLicenses - activeLicenses - expiredLicenses,
        totalRevenue:  totalRevenue._sum.amount ?? 0,
        packagesSold,
        totalCodes,
        usedCodes,
        unusedCodes: totalCodes - usedCodes,
      },
    });
  } catch (err) { next(err); }
});

// ── GET /api/reports/revenue ──────────────────────────────────────────────────
router.get('/revenue', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { months = '12' } = req.query as Record<string, string>;
    const since = new Date();
    since.setMonth(since.getMonth() - Number(months));

    const payments = await prisma.payment.findMany({
      where:   { date: { gte: since } },
      orderBy: { date: 'asc' },
      select:  { amount: true, date: true, paymentMethod: true },
    });

    // Group by month
    const monthly: Record<string, number> = {};
    const byMethod: Record<string, number> = {};
    for (const p of payments) {
      const key = p.date.toISOString().slice(0, 7);
      monthly[key]         = (monthly[key]         ?? 0) + p.amount;
      byMethod[p.paymentMethod] = (byMethod[p.paymentMethod] ?? 0) + p.amount;
    }

    res.json({
      success: true,
      monthly: Object.entries(monthly).map(([month, amount]) => ({ month, amount })),
      byMethod: Object.entries(byMethod).map(([method, amount]) => ({ method, amount })),
      total: payments.reduce((s, p) => s + p.amount, 0),
    });
  } catch (err) { next(err); }
});

// ── GET /api/reports/licenses ─────────────────────────────────────────────────
router.get('/licenses', async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const licenses = await prisma.license.findMany({
      orderBy: { createdAt: 'desc' },
      include: { customer: { select: { hallName: true, ownerName: true } } },
    });

    const expiringSoon = licenses.filter(l => {
      if (!l.expiryDate || l.status !== 'active') return false;
      const daysLeft = Math.ceil((l.expiryDate.getTime() - Date.now()) / 86_400_000);
      return daysLeft <= 30 && daysLeft >= 0;
    });

    res.json({
      success: true,
      total:        licenses.length,
      active:       licenses.filter(l => l.status === 'active').length,
      expired:      licenses.filter(l => l.status === 'expired').length,
      disabled:     licenses.filter(l => l.status === 'disabled').length,
      expiringSoon: expiringSoon.length,
      licenses,
    });
  } catch (err) { next(err); }
});

export default router;
