import { ipcMain } from 'electron';
import { prisma } from '@bingo-owner/database';

// Keys that are stored in the Settings table
const ALLOWED_KEYS = [
  'businessName',
  'businessEmail',
  'businessPhone',
  'businessAddress',
  'currency',
  'ownerName',
  'appVersion',
  'serverUrl',
  'apiKey',
  'lastSyncAt',
];

// Seed default settings if they don't exist
async function ensureDefaults() {
  const defaults: Record<string, string> = {
    businessName:    'Bingo Owner Solutions',
    businessEmail:   'owner@bingoowner.com',
    businessPhone:   '',
    businessAddress: '',
    currency:        'Birr',
    ownerName:       '',
    appVersion:      '1.0.0',
    serverUrl:       '',
    apiKey:          '',
  };
  for (const [key, value] of Object.entries(defaults)) {
    await prisma.settings.upsert({
      where:  { key },
      update: {},
      create: { key, value },
    });
  }
}

export function registerSettingsHandlers() {
  ipcMain.handle('getSettings', async () => {
    try {
      await ensureDefaults();
      const rows = await prisma.settings.findMany({ orderBy: { key: 'asc' } });
      // Convert array to a flat object: { businessName: '...', ... }
      const settings: Record<string, string> = {};
      rows.forEach(r => { settings[r.key] = r.value; });
      return { success: true, settings };
    } catch (error) {
      console.error('Error fetching settings:', error);
      return { success: false, error: 'Failed to fetch settings: ' + (error as any).message };
    }
  });

  ipcMain.handle('updateSettings', async (_event, updates: Record<string, string>) => {
    try {
      const invalid = Object.keys(updates).filter(k => !ALLOWED_KEYS.includes(k));
      if (invalid.length > 0) {
        return { success: false, error: `Unknown settings key(s): ${invalid.join(', ')}` };
      }

      for (const [key, value] of Object.entries(updates)) {
        await prisma.settings.upsert({
          where:  { key },
          update: { value: String(value) },
          create: { key, value: String(value) },
        });
      }

      // Return the full updated settings object
      const rows = await prisma.settings.findMany({ orderBy: { key: 'asc' } });
      const settings: Record<string, string> = {};
      rows.forEach(r => { settings[r.key] = r.value; });
      return { success: true, settings };
    } catch (error) {
      console.error('Error updating settings:', error);
      return { success: false, error: 'Failed to update settings: ' + (error as any).message };
    }
  });
}
