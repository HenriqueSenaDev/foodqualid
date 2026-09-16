import { PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const password = await bcrypt.hash('senha123', 10);

  await prisma.user.upsert({
    where: { email: 'consultora@foodqualid.com' },
    update: {},
    create: {
      name: 'Consultora Teste',
      email: 'consultora@foodqualid.com',
      password,
      role: Role.CONSULTOR,
    },
  });

  console.log('Seed OK → consultora@foodqualid.com / senha123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());