import { PrismaClient, UserRole } from '@prisma/client';
import * as bcrypt from 'bcrypt';

// Usuários de teste para QA. Rodar a partir da raiz do projeto:
//   pnpm -F server with-env ts-node prisma/seed-qa.ts
// Pode rodar quantas vezes quiser: não duplica nada, reativa o que foi arquivado/excluído
// e redefine as senhas para "senha123".

const prisma = new PrismaClient();
const PASSWORD = 'senha123';

const CONSULTANTS = [
  { fullName: 'Consultora Teste', email: 'consultora@foodqualid.com' },
  { fullName: 'Consultora Dois', email: 'consultora2@foodqualid.com' },
  { fullName: 'Consultora Três', email: 'consultora3@foodqualid.com' }, // sem empresas (lista vazia)
];

const COMPANIES = [
  {
    consultantEmail: 'consultora@foodqualid.com',
    name: 'Restaurante Teste A',
    cnpj: '11222333000181',
    address: 'Rua das Flores, 100 - Fortaleza/CE',
    owner: { fullName: 'Proprietário A', email: 'proprietario@foodqualid.com' },
    employee: { fullName: 'Funcionário A', email: 'funcionario@foodqualid.com' },
    additionalEmployees: [
      {
        fullName: 'Marina Oliveira',
        email: 'marina.oliveira@example.com',
        jobTitle: 'Cozinheira',
      },
      {
        fullName: 'Rafael Nascimento',
        email: 'rafael.nascimento@example.com',
        jobTitle: 'Auxiliar de cozinha',
      },
      {
        fullName: 'Camila Ferreira',
        email: 'camila.ferreira@example.com',
        jobTitle: 'Nutricionista',
      },
      {
        fullName: 'Lucas Almeida',
        email: 'lucas.almeida@example.com',
        jobTitle: 'Estoquista',
      },
      {
        fullName: 'Beatriz Costa',
        email: 'beatriz.costa@example.com',
        jobTitle: 'Atendente',
      },
    ],
  },
  {
    // Mesma consultora, outra empresa: isolamento entre empresas
    consultantEmail: 'consultora@foodqualid.com',
    name: 'Restaurante Teste B',
    cnpj: '44555666000181',
    address: 'Av. Beira Mar, 200 - Fortaleza/CE',
    owner: { fullName: 'Proprietário B', email: 'proprietario.b@foodqualid.com' },
    employee: { fullName: 'Funcionário B', email: 'funcionario.b@foodqualid.com' },
    additionalEmployees: [],
  },
  {
    // Empresa de outra consultora: casos "empresa de outra Consultora"
    consultantEmail: 'consultora2@foodqualid.com',
    name: 'Restaurante Teste C',
    cnpj: '77888999000181',
    address: 'Rua do Sol, 300 - Fortaleza/CE',
    owner: { fullName: 'Proprietário C', email: 'proprietario.c@foodqualid.com' },
    employee: { fullName: 'Funcionário C', email: 'funcionario.c@foodqualid.com' },
    additionalEmployees: [],
  },
];

async function main(): Promise<void> {
  const password = await bcrypt.hash(PASSWORD, 10);
  const consultantIds = new Map<string, string>();

  for (const consultant of CONSULTANTS) {
    const user = await prisma.user.upsert({
      where: { email: consultant.email },
      update: { password, deletedAt: null },
      create: { ...consultant, password, role: UserRole.CONSULTANT },
    });
    consultantIds.set(consultant.email, user.id);
    console.log(`OK: consultora ${consultant.email}`);
  }

  for (const item of COMPANIES) {
    const owner = await prisma.user.upsert({
      where: { email: item.owner.email },
      update: { password, deletedAt: null },
      create: { ...item.owner, password, role: UserRole.OWNER },
    });

    const company = await prisma.company.upsert({
      where: { cnpj: item.cnpj },
      update: { archivedAt: null, deletedAt: null },
      create: {
        name: item.name,
        cnpj: item.cnpj,
        address: item.address,
        consultantId: consultantIds.get(item.consultantEmail)!,
        ownerId: owner.id,
      },
    });

    await prisma.user.upsert({
      where: { email: item.employee.email },
      update: { password, deletedAt: null, companyId: company.id },
      create: {
        ...item.employee,
        password,
        role: UserRole.EMPLOYEE,
        companyId: company.id,
      },
    });

    for (const employee of item.additionalEmployees ?? []) {
      await prisma.user.upsert({
        where: { email: employee.email },
        update: {
          password,
          deletedAt: null,
          companyId: company.id,
          jobTitle: employee.jobTitle,
        },
        create: {
          ...employee,
          password,
          role: UserRole.EMPLOYEE,
          companyId: company.id,
        },
      });
    }

    console.log(`OK: ${company.name} (${item.consultantEmail})`);
  }

  console.log(`Senha de todos: ${PASSWORD}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
