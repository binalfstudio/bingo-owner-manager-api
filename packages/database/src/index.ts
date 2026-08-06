import { PrismaClient } from '@prisma/client';
import path from 'path';

// Determine database path based on environment
let databaseUrl = 'file:./database.db';

try {
  // Check if running in Electron main process
  if (typeof process !== 'undefined' && process.versions && process.versions.electron) {
    const { app } = require('electron');
    const userDataPath = app.getPath('userData');
    const dbPath = path.join(userDataPath, 'database.db');
    databaseUrl = `file:${dbPath}`;
    console.log('Electron detected, using database path:', dbPath);
  }
} catch (e) {
  console.log('Not running in Electron, using relative database path');
}

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: databaseUrl
    }
  }
});

export * from '@prisma/client';
export { prisma };
