import { ipcMain } from 'electron';
import { prisma } from '@bingo-owner/database';

export function registerPackageHandlers() {
  ipcMain.handle('getPackages', async () => {
    try {
      const packages = await prisma.package.findMany({
        orderBy: { createdAt: 'desc' },
        include: {
          _count: {
            select: { payments: true, rechargeCodes: true }
          }
        }
      });
      return { success: true, packages };
    } catch (error) {
      console.error('Error fetching packages:', error);
      return { success: false, error: 'Failed to fetch packages: ' + (error as any).message };
    }
  });

  ipcMain.handle('createPackage', async (_event, data: { name: string; price: number; points: number }) => {
    try {
      if (!data.name?.trim()) {
        return { success: false, error: 'Package name is required' };
      }
      if (!data.price || data.price <= 0) {
        return { success: false, error: 'Price must be greater than 0' };
      }
      if (!data.points || data.points <= 0) {
        return { success: false, error: 'Points must be greater than 0' };
      }

      const existing = await prisma.package.findFirst({ where: { name: data.name.trim() } });
      if (existing) {
        return { success: false, error: 'A package with this name already exists' };
      }

      const pkg = await prisma.package.create({
        data: {
          name: data.name.trim(),
          price: Math.round(data.price),
          points: Math.round(data.points)
        }
      });
      return { success: true, package: pkg };
    } catch (error) {
      console.error('Error creating package:', error);
      return { success: false, error: 'Failed to create package: ' + (error as any).message };
    }
  });

  ipcMain.handle('updatePackage', async (_event, id: string, data: { name: string; price: number; points: number }) => {
    try {
      if (!id) return { success: false, error: 'Package ID is required' };
      if (!data.name?.trim()) return { success: false, error: 'Package name is required' };
      if (!data.price || data.price <= 0) return { success: false, error: 'Price must be greater than 0' };
      if (!data.points || data.points <= 0) return { success: false, error: 'Points must be greater than 0' };

      const duplicate = await prisma.package.findFirst({
        where: { name: data.name.trim(), NOT: { id } }
      });
      if (duplicate) {
        return { success: false, error: 'Another package with this name already exists' };
      }

      const pkg = await prisma.package.update({
        where: { id },
        data: {
          name: data.name.trim(),
          price: Math.round(data.price),
          points: Math.round(data.points)
        }
      });
      return { success: true, package: pkg };
    } catch (error) {
      console.error('Error updating package:', error);
      return { success: false, error: 'Failed to update package: ' + (error as any).message };
    }
  });

  ipcMain.handle('deletePackage', async (_event, id: string) => {
    try {
      // Check if package is in use
      const paymentsCount = await prisma.payment.count({ where: { packageId: id } });
      const rechargeCount = await prisma.rechargeCode.count({ where: { packageId: id } });
      if (paymentsCount > 0 || rechargeCount > 0) {
        return {
          success: false,
          error: `Cannot delete: this package has ${paymentsCount} payment(s) and ${rechargeCount} recharge code(s) linked to it`
        };
      }

      await prisma.package.delete({ where: { id } });
      return { success: true };
    } catch (error) {
      console.error('Error deleting package:', error);
      return { success: false, error: 'Failed to delete package: ' + (error as any).message };
    }
  });
}
