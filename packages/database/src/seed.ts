import { prisma } from './index';
import bcrypt from 'bcryptjs';

async function main() {
  console.log('Starting database seed...');

  // Create default owner user
  const defaultEmail = 'owner@bingoowner.com';
  const defaultPassword = 'admin123';

  const hashedPassword = await bcrypt.hash(defaultPassword, 10);

  const owner = await prisma.ownerUser.upsert({
    where: { email: defaultEmail },
    update: {},
    create: {
      email: defaultEmail,
      passwordHash: hashedPassword,
    },
  });

  console.log('✓ Owner user created/updated:', owner.email);
  console.log('✓ Default password:', defaultPassword);
  console.log('✓ Please change the password after first login');
  console.log('\nSeed completed successfully!');
}

main()
  .catch((e) => {
    console.error('Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
