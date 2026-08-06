import { ipcMain } from 'electron';
import { prisma } from '@bingo-owner/database';

export function registerDashboardHandlers() {
  ipcMain.handle('getDashboardStats', async () => {
    try {
      const [
        totalCustomers,
        activeLicenses,
        expiredLicenses,
        packagesSold,
        totalRevenue,
        totalRechargeCodes,
        usedRechargeCodes
      ] = await Promise.all([
        prisma.customer.count(),
        prisma.license.count({ where: { status: 'active' } }),
        prisma.license.count({ where: { status: 'expired' } }),
        prisma.payment.count(),
        prisma.payment.aggregate({ _sum: { amount: true } }),
        prisma.rechargeCode.count(),
        prisma.rechargeCode.count({ where: { status: 'used' } })
      ]);

      return {
        success: true,
        stats: {
          totalCustomers,
          activeLicenses,
          expiredLicenses,
          packagesSold,
          totalRevenue: totalRevenue._sum.amount || 0,
          totalRechargeCodes,
          usedRechargeCodes,
          unusedRechargeCodes: totalRechargeCodes - usedRechargeCodes
        }
      };
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
      return { success: false, error: 'Failed to fetch dashboard stats' };
    }
  });
}
