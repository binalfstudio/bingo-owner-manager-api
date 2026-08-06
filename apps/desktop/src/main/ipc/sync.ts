import { ipcMain } from 'electron';
import { prisma } from '@bingo-owner/database';

async function getApiConfig(): Promise<{ serverUrl: string; apiKey: string } | null> {
  const rows = await prisma.settings.findMany({ where: { key: { in: ['serverUrl','apiKey'] } } });
  const m: Record<string,string> = {};
  rows.forEach(r => { m[r.key] = r.value; });
  if (!m['serverUrl'] || !m['apiKey']) return null;
  return { serverUrl: m['serverUrl'], apiKey: m['apiKey'] };
}

export function registerSyncHandlers() {

  // ── getSyncStatus ─────────────────────────────────────────────────────────
  ipcMain.handle('getSyncStatus', async () => {
    try {
      const [pc, pl, prc, lastRow] = await Promise.all([
        prisma.customer.count({ where: { OR: [{ syncStatus: 'pending' }, { syncStatus: null }] } }),
        prisma.license.count({ where: { OR: [{ syncStatus: 'pending' }, { syncStatus: null }] } }),
        prisma.rechargeCode.count({ where: { OR: [{ syncStatus: 'pending' }, { syncStatus: null }] } }),
        prisma.settings.findUnique({ where: { key: 'lastSyncAt' } }),
      ]);
      const cfg = await getApiConfig();
      return {
        success: true,
        status: {
          configured: !!cfg,
          pendingCustomers: pc,
          pendingLicenses: pl,
          pendingCodes: prc,
          lastSyncAt: lastRow?.value ?? null,
        }
      };
    } catch (error) {
      return { success: false, error: (error as any).message };
    }
  });

  // ── syncToServer ──────────────────────────────────────────────────────────
  ipcMain.handle('syncToServer', async () => {
    try {
      const cfg = await getApiConfig();
      if (!cfg) return { success: false, error: 'API not configured. Set serverUrl and apiKey in Settings.' };

      // Dynamic import so desktop still runs offline if api-client is absent
      let ApiClient: any;
      try { ApiClient = require('@bingo-owner/api-client').ApiClient; }
      catch { return { success: false, error: 'api-client package not available' }; }

      const client = new ApiClient({ serverUrl: cfg.serverUrl, apiKey: cfg.apiKey });

      // Ping first
      const ping = await client.ping();
      if (!ping.success) return { success: false, error: 'Cannot reach API server: ' + ping.error };

      let syncedCustomers = 0, syncedLicenses = 0, syncedCodes = 0;
      const errors: string[] = [];

      // ── Sync customers ────────────────────────────────────────────────────
      const customers = await prisma.customer.findMany({ where: { OR: [{ syncStatus: 'pending' }, { syncStatus: null }] } });
      if (customers.length > 0) {
        const r = await client.syncCustomers(customers.map((c: any) => ({
          id: c.id, hallName: c.hallName, ownerName: c.ownerName,
          phone: c.phone, location: c.location, email: c.email, status: c.status,
        })));
        if (r.success) {
          syncedCustomers = r.data?.synced ?? 0;
          await prisma.customer.updateMany({
            where: { id: { in: customers.map((c: any) => c.id) } },
            data:  { syncStatus: 'synced', syncedAt: new Date() },
          });
        } else {
          errors.push('Customers: ' + r.error);
          await prisma.customer.updateMany({
            where: { id: { in: customers.map((c: any) => c.id) } },
            data:  { syncStatus: 'failed' },
          });
        }
      }

      // ── Sync licenses ─────────────────────────────────────────────────────
      const licenses = await prisma.license.findMany({ where: { OR: [{ syncStatus: 'pending' }, { syncStatus: null }] } });
      if (licenses.length > 0) {
        const r = await client.syncLicenses(licenses.map((l: any) => ({
          id: l.id, licenseKey: l.licenseKey, customerId: l.customerId,
          status: l.status,
          activationDate: l.activationDate?.toISOString() ?? null,
          expiryDate:     l.expiryDate?.toISOString()     ?? null,
        })));
        if (r.success) {
          syncedLicenses = r.data?.synced ?? 0;
          await prisma.license.updateMany({
            where: { id: { in: licenses.map((l: any) => l.id) } },
            data:  { syncStatus: 'synced', syncedAt: new Date() },
          });
        } else {
          errors.push('Licenses: ' + r.error);
          await prisma.license.updateMany({
            where: { id: { in: licenses.map((l: any) => l.id) } },
            data:  { syncStatus: 'failed' },
          });
        }
      }

      // ── Sync recharge codes ───────────────────────────────────────────────
      const codes = await prisma.rechargeCode.findMany({ where: { OR: [{ syncStatus: 'pending' }, { syncStatus: null }] } });
      if (codes.length > 0) {
        const r = await client.syncRechargeCodes(codes.map((c: any) => ({
          id: c.id, code: c.code, customerId: c.customerId,
          packageId: c.packageId, points: c.points, status: c.status,
          usedAt: c.usedAt?.toISOString() ?? null,
        })));
        if (r.success) {
          syncedCodes = r.data?.synced ?? 0;
          await prisma.rechargeCode.updateMany({
            where: { id: { in: codes.map((c: any) => c.id) } },
            data:  { syncStatus: 'synced', syncedAt: new Date() },
          });
        } else {
          errors.push('Recharge codes: ' + r.error);
          await prisma.rechargeCode.updateMany({
            where: { id: { in: codes.map((c: any) => c.id) } },
            data:  { syncStatus: 'failed' },
          });
        }
      }

      // Record last sync time
      await prisma.settings.upsert({
        where:  { key: 'lastSyncAt' },
        update: { value: new Date().toISOString() },
        create: { key: 'lastSyncAt', value: new Date().toISOString() },
      });

      const summary = { syncedCustomers, syncedLicenses, syncedCodes, errors };
      return { success: errors.length === 0, summary };

    } catch (error) {
      return { success: false, error: (error as any).message };
    }
  });
}