import { PrismaClient, UserRole } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();
const PASSWORD_SALT_ROUNDS = 10;

async function main(): Promise<void> {
  const password = await bcrypt.hash('senha123', PASSWORD_SALT_ROUNDS);

  await prisma.user.upsert({
    where: { email: 'consultora@foodqualid.com' },
    update: {},
    create: {
      fullName: 'Consultora Teste',
      email: 'consultora@foodqualid.com',
      password,
      role: UserRole.CONSULTANT,
    },
  });

  console.log('Seed OK: consultora@foodqualid.com / senha123');
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
