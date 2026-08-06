import { Router, IRouter, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../db/prisma';
import { requireApiKey } from '../middleware/auth';
import { validate } from '../lib/validate';
import { logger } from '../lib/logger';

const router: IRouter = Router();
router.use(requireApiKey);

// ─── Zod schemas ─────────────────────────────────────────────────────────────
const customerSyncSchema = z.object({
  customers: z.array(z.object({
    id:        z.string().min(1),
    hallName:  z.string().min(1),
    ownerName: z.string().min(1),
    phone:     z.string(),          // allow empty — desktop may not enforce
    location:  z.string(),          // allow empty — desktop may not enforce
    email:     z.union([z.string().email(), z.literal(''), z.null()]).optional().transform(v => (!v || v === '') ? null : v),
    status:    z.string().default('active'),
  })).min(1, 'customers array must not be empty'),
});

const licenseSyncSchema = z.object({
  licenses: z.array(z.object({
    id:             z.string().min(1),
    licenseKey:     z.string().min(1),
    customerId:     z.string().min(1),
    status:         z.string().default('active'),
    activationDate: z.string().datetime().nullable().optional(),
    expiryDate:     z.string().datetime().nullable().optional(),
  })).min(1, 'licenses array must not be empty'),
});

const rechargeCodeSyncSchema = z.object({
  codes: z.array(z.object({
    id:         z.string().min(1),
    code:       z.string().min(1),
    customerId: z.string().min(1),
    packageId:  z.string().min(1),
    points:     z.number().int().positive(),
    status:     z.string().default('unused'),
    usedAt:     z.string().datetime().nullable().optional(),
  })).min(1, 'codes array must not be empty'),
});

// ── POST /api/sync/customers ─────────────────────────────────────────────────
router.post('/customers', validate(customerSyncSchema), async (
  req: Request, res: Response, next: NextFunction
): Promise<void> => {
  try {
    const { customers } = req.body as z.infer<typeof customerSyncSchema>;
    let synced = 0;

    for (const c of customers) {
      await prisma.customer.upsert({
        where:  { id: c.id },
        update: { hallName: c.hallName, ownerName: c.ownerName, phone: c.phone,
                  location: c.location, email: c.email ?? null, status: c.status,
                  syncedAt: new Date() },
        create: { id: c.id, hallName: c.hallName, ownerName: c.ownerName,
                  phone: c.phone, location: c.location, email: c.email ?? null,
                  status: c.status },
      });
      synced++;
    }

    await prisma.auditLog.create({ data: {
      action: 'sync_customers', entityType: 'Customer',
      entityId: 'batch', detail: `${synced} synced`, ip: req.ip,
    }});

    logger.info(`Sync: ${synced} customers from ${req.ip}`);
    res.json({ success: true, synced });
  } catch (err) { next(err); }
});

// ── POST /api/sync/licenses ──────────────────────────────────────────────────
router.post('/licenses', validate(licenseSyncSchema), async (
  req: Request, res: Response, next: NextFunction
): Promise<void> => {
  try {
    const { licenses } = req.body as z.infer<typeof licenseSyncSchema>;
    let synced = 0, skipped = 0;

    for (const l of licenses) {
      const customer = await prisma.customer.findUnique({ where: { id: l.customerId } });
      if (!customer) { skipped++; continue; }

      await prisma.license.upsert({
        where:  { id: l.id },
        update: { status: l.status,
                  activationDate: l.activationDate ? new Date(l.activationDate) : null,
                  expiryDate:     l.expiryDate     ? new Date(l.expiryDate)     : null,
                  syncedAt: new Date() },
        create: { id: l.id, licenseKey: l.licenseKey, customerId: l.customerId,
                  status: l.status,
                  activationDate: l.activationDate ? new Date(l.activationDate) : null,
                  expiryDate:     l.expiryDate     ? new Date(l.expiryDate)     : null },
      });
      synced++;
    }

    await prisma.auditLog.create({ data: {
      action: 'sync_licenses', entityType: 'License',
      entityId: 'batch', detail: `${synced} synced, ${skipped} skipped`, ip: req.ip,
    }});

    logger.info(`Sync: ${synced} licenses, ${skipped} skipped (customer not found)`);
    res.json({ success: true, synced, skipped });
  } catch (err) { next(err); }
});

// ── POST /api/sync/recharge-codes ────────────────────────────────────────────
router.post('/recharge-codes', validate(rechargeCodeSyncSchema), async (
  req: Request, res: Response, next: NextFunction
): Promise<void> => {
  try {
    const { codes } = req.body as z.infer<typeof rechargeCodeSyncSchema>;
    let synced = 0, skipped = 0;

    for (const c of codes) {
      const customer = await prisma.customer.findUnique({ where: { id: c.customerId } });
      if (!customer) { skipped++; continue; }

      // Ensure package row exists (create a placeholder if not yet synced)
      await prisma.package.upsert({
        where:  { id: c.packageId },
        update: {},
        create: { id: c.packageId, name: `Package ${c.packageId.slice(0,8)}`,
                  price: 0, points: c.points },
      });

      await prisma.rechargeCode.upsert({
        where:  { id: c.id },
        update: { status: c.status, usedAt: c.usedAt ? new Date(c.usedAt) : null,
                  syncedAt: new Date() },
        create: { id: c.id, code: c.code, customerId: c.customerId,
                  packageId: c.packageId, points: c.points,
                  status: c.status, usedAt: c.usedAt ? new Date(c.usedAt) : null },
      });
      synced++;
    }

    await prisma.auditLog.create({ data: {
      action: 'sync_recharge_codes', entityType: 'RechargeCode',
      entityId: 'batch', detail: `${synced} synced, ${skipped} skipped`, ip: req.ip,
    }});

    logger.info(`Sync: ${synced} recharge codes, ${skipped} skipped`);
    res.json({ success: true, synced, skipped });
  } catch (err) { next(err); }
});

export default router;
