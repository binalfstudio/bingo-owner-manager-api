import { ipcMain } from 'electron';
import { prisma } from '@bingo-owner/database';
import crypto from 'crypto';

/** Generates a recharge code in format: BG-XXXX-XXXX-XXXX */
function generateCode(): string {
  const seg = () => crypto.randomBytes(2).toString('hex').toUpperCase();
  return `BG-${seg()}-${seg()}-${seg()}`;
}

async function uniqueCode(): Promise<string> {
  for (let i = 0; i < 20; i++) {
    const code = generateCode();
    const existing = await prisma.rechargeCode.findUnique({ where: { code } });
    if (!existing) return code;
  }
  throw new Error('Unable to generate unique recharge code after 20 attempts');
}

export function registerRechargeHandlers() {
  ipcMain.handle('getRechargeCodes', async () => {
    try {
      const codes = await prisma.rechargeCode.findMany({
        orderBy: { createdAt: 'desc' },
        include: {
          customer: { select: { id: true, hallName: true, ownerName: true } },
          package:  { select: { id: true, name: true, points: true } }
        }
      });
      return { success: true, codes };
    } catch (error) {
      console.error('Error fetching recharge codes:', error);
      return { success: false, error: 'Failed to fetch recharge codes: ' + (error as any).message };
    }
  });

  ipcMain.handle('createRechargeCode', async (_event, data: {
    customerId: string;
    packageId: string;
    count?: number;          // how many codes to generate in one batch (default 1)
  }) => {
    try {
      if (!data.customerId) return { success: false, error: 'Customer is required' };
      if (!data.packageId)  return { success: false, error: 'Package is required' };

      const pkg = await prisma.package.findUnique({ where: { id: data.packageId } });
      if (!pkg) return { success: false, error: 'Package not found' };

      const count = Math.min(Math.max(Number(data.count) || 1, 1), 50); // clamp 1–50

      const created = [];
      for (let i = 0; i < count; i++) {
        const code = await uniqueCode();
        const rc = await prisma.rechargeCode.create({
          data: {
            code,
            customerId: data.customerId,
            packageId:  data.packageId,
            points:     pkg.points,
            status:     'unused'
          },
          include: {
            customer: { select: { id: true, hallName: true, ownerName: true } },
            package:  { select: { id: true, name: true, points: true } }
          }
        });
        created.push(rc);
      }

      return { success: true, codes: created };
    } catch (error) {
      console.error('Error creating recharge code:', error);
      return { success: false, error: 'Failed to create recharge code: ' + (error as any).message };
    }
  });

  ipcMain.handle('markRechargeCodeUsed', async (_event, id: string) => {
    try {
      const existing = await prisma.rechargeCode.findUnique({ where: { id } });
      if (!existing) return { success: false, error: 'Code not found' };
      if (existing.status === 'used') return { success: false, error: 'Code is already marked as used' };

      const code = await prisma.rechargeCode.update({
        where: { id },
        data: { status: 'used', usedAt: new Date() }
      });
      return { success: true, code };
    } catch (error) {
      console.error('Error marking code used:', error);
      return { success: false, error: 'Failed to update code: ' + (error as any).message };
    }
  });

  ipcMain.handle('deleteRechargeCode', async (_event, id: string) => {
    try {
      const existing = await prisma.rechargeCode.findUnique({ where: { id } });
      if (!existing) return { success: false, error: 'Code not found' };
      if (existing.status === 'used') {
        return { success: false, error: 'Cannot delete a used recharge code' };
      }
      await prisma.rechargeCode.delete({ where: { id } });
      return { success: true };
    } catch (error) {
      console.error('Error deleting recharge code:', error);
      return { success: false, error: 'Failed to delete recharge code: ' + (error as any).message };
    }
  });
}
