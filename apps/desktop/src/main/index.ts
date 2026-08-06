import { app, BrowserWindow } from 'electron';
import path from 'path';
import fs from 'fs';
import { registerAuthHandlers } from './ipc/auth';
import { registerDashboardHandlers } from './ipc/dashboard';
import { registerCustomerHandlers } from './ipc/customers';
import { registerPackageHandlers } from './ipc/packages';
import { registerLicenseHandlers } from './ipc/licenses';
import { registerRechargeHandlers } from './ipc/recharge';
import { registerPaymentHandlers } from './ipc/payments';
import { registerReportHandlers } from './ipc/reports';
import { registerSettingsHandlers } from './ipc/settings';
import { registerSyncHandlers } from './ipc/sync';

let mainWindow: BrowserWindow | null = null;

// Copy database to userData directory on startup
function setupDatabase() {
  const userDataPath = app.getPath('userData');
  const dbDestPath = path.join(userDataPath, 'database.db');

  // Resolve source DB: works in both dev (source tree) and production (resources/)
  const candidates = [
    path.join(process.resourcesPath, 'database.db'),                           // packaged app
    path.join(__dirname, '../../../../packages/database/prisma/database.db'),  // dev: pnpm run dev
    path.join(__dirname, '../../../packages/database/prisma/database.db'),     // dev: alternate depth
  ];
  const dbSourcePath = candidates.find(p => fs.existsSync(p)) ?? '';

  console.log('Database source:', dbSourcePath || '(not found)');
  console.log('Database destination:', dbDestPath);

  // Create userData directory if it doesn't exist
  if (!fs.existsSync(userDataPath)) {
    fs.mkdirSync(userDataPath, { recursive: true });
  }

  // Copy database if it doesn't exist in userData and a source was found
  if (!fs.existsSync(dbDestPath) && dbSourcePath) {
    fs.copyFileSync(dbSourcePath, dbDestPath);
    console.log('Database copied to userData directory');
  } else if (!dbSourcePath) {
    console.error('WARNING: database.db source not found in any candidate path');
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true
    },
    title: 'Bingo Owner Manager'
  });

  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  setupDatabase();
  registerAuthHandlers();
  registerDashboardHandlers();
  registerCustomerHandlers();
  registerPackageHandlers();
  registerLicenseHandlers();
  registerRechargeHandlers();
  registerPaymentHandlers();
  registerReportHandlers();
  registerSettingsHandlers();
  registerSyncHandlers();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
