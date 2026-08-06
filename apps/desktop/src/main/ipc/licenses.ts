import { ipcMain } from 'electron';
import { prisma } from '@bingo-owner/database';
import crypto from 'crypto';

/** Generates a license key in the format: BOM-XXXX-XXXX-XXXX */
function generateLicenseKey(): string {
  const segment = () => crypto.randomBytes(2).toString('hex').toUpperCase();
  return `BOM-${segment()}-${segment()}-${segment()}`;
}

/** Ensure uniqueness — retry up to 10 times */
async function uniqueLicenseKey(): Promise<string> {
  for (let i = 0; i < 10; i++) {
    const key = generateLicenseKey();
    const existing = await prisma.license.findUnique({ where: { licenseKey: key } });
    if (!existing) return key;
  }
  throw new Error('Unable to generate unique license key after 10 attempts');
}

export function registerLicenseHandlers() {
  ipcMain.handle('getLicenses', async () => {
    try {
      const licenses = await prisma.license.findMany({
        orderBy: { createdAt: 'desc' },
        include: { customer: true }
      });
      return { success: true, licenses };
    } catch (error) {
      console.error('Error fetching licenses:', error);
      return { success: false, error: 'Failed to fetch licenses: ' + (error as any).message };
    }
  });

  ipcMain.handle('generateLicenseKey', async () => {
    try {
      const key = await uniqueLicenseKey();
      return { success: true, key };
    } catch (error) {
      console.error('Error generating license key:', error);
      return { success: false, error: (error as any).message };
    }
  });

  ipcMain.handle('createLicense', async (_event, data: {
    customerId: string;
    licenseKey?: string;
    activationDate?: string;
    expiryDate?: string;
    status?: string;
  }) => {
    try {
      if (!data.customerId) return { success: false, error: 'Customer is required' };

      const licenseKey = data.licenseKey?.trim() || await uniqueLicenseKey();

      // Validate key uniqueness if manually provided
      if (data.licenseKey?.trim()) {
        const existing = await prisma.license.findUnique({ where: { licenseKey } });
        if (existing) return { success: false, error: 'This license key already exists' };
      }

      const license = await prisma.license.create({
        data: {
          licenseKey,
          customerId: data.customerId,
          status: data.status || 'active',
          activationDate: data.activationDate ? new Date(data.activationDate) : new Date(),
          expiryDate: data.expiryDate ? new Date(data.expiryDate) : null
        },
        include: { customer: true }
      });
      return { success: true, license };
    } catch (error) {
      console.error('Error creating license:', error);
      return { success: false, error: 'Failed to create license: ' + (error as any).message };
    }
  });

  ipcMain.handle('updateLicense', async (_event, id: string, data: {
    customerId?: string;
    status?: string;
    activationDate?: string;
    expiryDate?: string;
  }) => {
    try {
      if (!id) return { success: false, error: 'License ID is required' };

      const license = await prisma.license.update({
        where: { id },
        data: {
          ...(data.customerId   && { customerId: data.customerId }),
          ...(data.status       && { status: data.status }),
          ...(data.activationDate !== undefined && {
            activationDate: data.activationDate ? new Date(data.activationDate) : null
          }),
          ...(data.expiryDate !== undefined && {
            expiryDate: data.expiryDate ? new Date(data.expiryDate) : null
          })
        },
        include: { customer: true }
      });
      return { success: true, license };
    } catch (error) {
      console.error('Error updating license:', error);
      return { success: false, error: 'Failed to update license: ' + (error as any).message };
    }
  });

  ipcMain.handle('deleteLicense', async (_event, id: string) => {
    try {
      await prisma.license.delete({ where: { id } });
      return { success: true };
    } catch (error) {
      console.error('Error deleting license:', error);
      return { success: false, error: 'Failed to delete license: ' + (error as any).message };
    }
  });
}
