import { ipcMain } from 'electron';
import { prisma } from '@bingo-owner/database';

export function registerReportHandlers() {
  ipcMain.handle('getReports', async () => {
    try {
      const [
        customers,
        packages,
        licenses,
        payments,
        rechargeCodes,
      ] = await Promise.all([
        prisma.customer.findMany({
          orderBy: { createdAt: 'desc' },
          include: {
            _count: { select: { licenses: true, payments: true, rechargeCodes: true } }
          }
        }),
        prisma.package.findMany({
          orderBy: { createdAt: 'desc' },
          include: {
            _count: { select: { payments: true, rechargeCodes: true } }
          }
        }),
        prisma.license.findMany({
          orderBy: { createdAt: 'desc' },
          include: { customer: { select: { id: true, hallName: true } } }
        }),
        prisma.payment.findMany({
          orderBy: { date: 'desc' },
          include: {
            customer: { select: { id: true, hallName: true } },
            package:  { select: { id: true, name: true } }
          }
        }),
        prisma.rechargeCode.findMany({
          orderBy: { createdAt: 'desc' },
          include: {
            customer: { select: { id: true, hallName: true } },
            package:  { select: { id: true, name: true } }
          }
        }),
      ]);

      // ── Customer summary ──────────────────────────────────────────
      const customerSummary = {
        total:    customers.length,
        active:   customers.filter(c => c.status === 'active').length,
        inactive: customers.filter(c => c.status !== 'active').length,
        rows:     customers,
      };

      // ── Package summary ───────────────────────────────────────────
      const packageSummary = {
        total: packages.length,
        rows:  packages.map(p => ({
          ...p,
          totalRevenue: payments
            .filter(pay => pay.packageId === p.id)
            .reduce((s, pay) => s + pay.amount, 0),
        })),
      };

      // ── License summary ───────────────────────────────────────────
      const licenseSummary = {
        total:    licenses.length,
        active:   licenses.filter(l => l.status === 'active').length,
        expired:  licenses.filter(l => l.status === 'expired').length,
        disabled: licenses.filter(l => l.status === 'disabled').length,
        rows:     licenses,
      };

      // ── Payment summary ───────────────────────────────────────────
      const totalRevenue = payments.reduce((s, p) => s + p.amount, 0);

      // Revenue by method
      const revenueByMethod: Record<string, number> = {};
      payments.forEach(p => {
        revenueByMethod[p.paymentMethod] = (revenueByMethod[p.paymentMethod] || 0) + p.amount;
      });

      // Revenue by month (last 12 months)
      const monthlyRevenue: Record<string, number> = {};
      payments.forEach(p => {
        const key = new Date(p.date).toISOString().slice(0, 7); // YYYY-MM
        monthlyRevenue[key] = (monthlyRevenue[key] || 0) + p.amount;
      });
      const monthlyRows = Object.entries(monthlyRevenue)
        .sort(([a], [b]) => a.localeCompare(b))
        .slice(-12);

      const paymentSummary = {
        total:         payments.length,
        totalRevenue,
        revenueByMethod,
        monthlyRows,
        rows:          payments,
      };

      // ── Recharge summary ──────────────────────────────────────────
      const rechargeSummary = {
        total:        rechargeCodes.length,
        unused:       rechargeCodes.filter(c => c.status === 'unused').length,
        used:         rechargeCodes.filter(c => c.status === 'used').length,
        totalPoints:  rechargeCodes.reduce((s, c) => s + c.points, 0),
        usedPoints:   rechargeCodes.filter(c => c.status === 'used').reduce((s, c) => s + c.points, 0),
        rows:         rechargeCodes,
      };

      return {
        success: true,
        reports: {
          customers:    customerSummary,
          packages:     packageSummary,
          licenses:     licenseSummary,
          payments:     paymentSummary,
          rechargeCodes: rechargeSummary,
        }
      };
    } catch (error) {
      console.error('Error generating reports:', error);
      return { success: false, error: 'Failed to generate reports: ' + (error as any).message };
    }
  });
}
