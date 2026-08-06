import { PrismaClient } from '../../prisma/generated/client';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import dotenv from 'dotenv';
dotenv.config();

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding production database...');

  // ── Default owner user ────────────────────────────────────────────────────
  const email    = process.env.SEED_OWNER_EMAIL    ?? 'owner@bingoowner.com';
  const password = process.env.SEED_OWNER_PASSWORD ?? 'ChangeMe123!';
  const hash     = await bcrypt.hash(password, 12);

  const owner = await prisma.ownerUser.upsert({
    where:  { email },
    update: {},
    create: { email, passwordHash: hash },
  });
  console.log('✓ Owner user:', owner.email);

  // ── Default API key ───────────────────────────────────────────────────────
  const existingKey = await prisma.apiKey.findFirst({ where: { label: 'Owner Manager Desktop' } });
  if (!existingKey) {
    const key = 'BINGO-' + crypto.randomBytes(16).toString('hex').toUpperCase();
    const apiKey = await prisma.apiKey.create({
      data: { key, label: 'Owner Manager Desktop', active: true },
    });
    console.log('✓ API Key created:', apiKey.key);
    console.log('  → Copy this into Owner Manager Desktop Settings');
  } else {
    console.log('✓ API Key already exists:', existingKey.key);
  }

  console.log('\nSeed complete. Change the owner password after first login!');
}

main()
  .catch(e => { console.error('Seed failed:', e); process.exit(1); })
  .finally(() => prisma.$disconnect());
