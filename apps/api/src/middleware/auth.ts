import { Request, Response, NextFunction } from 'express';
import { verifyToken } from '../lib/jwt';
import { prisma } from '../db/prisma';

// ── JWT auth — Owner Manager Desktop human sessions ───────────────────────────
export function requireJwt(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers['authorization'] ?? '';
  const token  = header.startsWith('Bearer ') ? header.slice(7).trim() : '';

  if (!token) {
    res.status(401).json({ error: 'Missing Authorization header' });
    return;
  }

  try {
    const payload  = verifyToken(token);
    (req as any).owner = payload;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

// ── API key auth — desktop machine-to-server sync ─────────────────────────────
export async function requireApiKey(
  req: Request, res: Response, next: NextFunction
): Promise<void> {
  const header = req.headers['authorization'] ?? '';
  const key    = header.startsWith('Bearer ') ? header.slice(7).trim() : '';

  if (!key) {
    res.status(401).json({ error: 'Missing Authorization header' });
    return;
  }

  const record = await prisma.apiKey.findUnique({ where: { key } });
  if (!record || !record.active) {
    res.status(401).json({ error: 'Invalid or inactive API key' });
    return;
  }

  next();
}

// ── License key auth — Bingo Hall Desktop ─────────────────────────────────────
export async function requireLicenseKey(
  req: Request, res: Response, next: NextFunction
): Promise<void> {
  const licenseKey =
    (req.body?.licenseKey as string | undefined) ??
    (req.params?.licenseKey as string | undefined) ?? '';

  if (!licenseKey) {
    res.status(401).json({ error: 'Missing licenseKey' });
    return;
  }

  const license = await prisma.license.findUnique({ where: { licenseKey } });
  if (!license) {
    res.status(401).json({ error: 'License key not found' });
    return;
  }
  if (license.status === 'disabled') {
    res.status(403).json({ error: 'License is disabled' });
    return;
  }

  (req as any).license = license;
  next();
}
