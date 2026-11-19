import { PrismaClient, UserRole } from '@prisma/client';
import * as bcrypt from 'bcrypt';

// Dados de desenvolvimento. Rodar a partir da raiz do projeto:
//   pnpm db:seed
// Pode rodar quantas vezes quiser: não duplica nada, reativa o que foi arquivado/excluído
// e redefine as senhas para "senha123".

const prisma = new PrismaClient();
const PASSWORD = 'senha123';

const CONSULTANTS = [
  { fullName: 'Mariana Alves Monteiro', email: 'consultora@foodqualid.com' },
  { fullName: 'Patrícia Nunes de Carvalho', email: 'consultora2@foodqualid.com' },
  { fullName: 'Renata Lima Barros', email: 'consultora3@foodqualid.com' }, // sem empresas (lista vazia)
];

const COMPANIES = [
  {
    consultantEmail: 'consultora@foodqualid.com',
    name: 'Restaurante Flor do Sertão',
    cnpj: '11222333000181',
    address: 'Rua das Flores, 100 - Fortaleza/CE',
    owner: { fullName: 'Eduardo Gomes Cavalcante', email: 'proprietario@foodqualid.com' },
    employee: { fullName: 'Ricardo Menezes Lima', email: 'funcionario@foodqualid.com' },
    additionalEmployees: [
      {
        fullName: 'Ana Paula Ribeiro de Souza',
        email: 'ana.paula.ribeiro@example.com',
        jobTitle: 'Cozinheira',
      },
      {
        fullName: 'João Pedro Martins Ferreira',
        email: 'joao.pedro.martins@example.com',
        jobTitle: 'Auxiliar de cozinha',
      },
      {
        fullName: 'Letícia Carvalho Mendes',
        email: 'leticia.carvalho.mendes@example.com',
        jobTitle: 'Nutricionista',
      },
      {
        fullName: 'Diego Rodrigues de Almeida',
        email: 'diego.rodrigues.almeida@example.com',
        jobTitle: 'Estoquista',
      },
      {
        fullName: 'Fernanda Gomes Cavalcante',
        email: 'fernanda.gomes.cavalcante@example.com',
        jobTitle: 'Atendente',
      },
    ],
  },
  {
    // Mesma consultora, outra empresa: isolamento entre empresas
    consultantEmail: 'consultora@foodqualid.com',
    name: 'Cantina Maré Alta',
    cnpj: '44555666000181',
    address: 'Av. Beira Mar, 200 - Fortaleza/CE',
    owner: { fullName: 'Sérgio Augusto Tavares', email: 'proprietario.b@foodqualid.com' },
    employee: { fullName: 'Cláudia Ribeiro Farias', email: 'funcionario.b@foodqualid.com' },
    additionalEmployees: [
      {
        fullName: 'Camila Oliveira Freitas',
        email: 'camila.oliveira.freitas@example.com',
        jobTitle: 'Cozinheira',
      },
      {
        fullName: 'Rafael Costa Nascimento',
        email: 'rafael.costa.nascimento@example.com',
        jobTitle: 'Auxiliar de cozinha',
      },
      {
        fullName: 'Beatriz Sousa Azevedo',
        email: 'beatriz.sousa.azevedo@example.com',
        jobTitle: 'Atendente',
      },
      {
        fullName: 'Lucas Henrique Batista',
        email: 'lucas.henrique.batista@example.com',
        jobTitle: 'Estoquista',
      },
    ],
  },
  {
    // Empresa de outra consultora: casos "empresa de outra Consultora"
    consultantEmail: 'consultora2@foodqualid.com',
    name: 'Cozinha Raízes do Ceará',
    cnpj: '77888999000181',
    address: 'Rua do Sol, 300 - Fortaleza/CE',
    owner: { fullName: 'Marta Helena Bezerra', email: 'proprietario.c@foodqualid.com' },
    employee: { fullName: 'André Luiz Sampaio', email: 'funcionario.c@foodqualid.com' },
    additionalEmployees: [
      {
        fullName: 'Isabela Martins Cavalcante',
        email: 'isabela.martins.cavalcante@example.com',
        jobTitle: 'Cozinheira',
      },
      {
        fullName: 'Gustavo Almeida Rocha',
        email: 'gustavo.almeida.rocha@example.com',
        jobTitle: 'Auxiliar de cozinha',
      },
      {
        fullName: 'Luana Pereira Vasconcelos',
        email: 'luana.pereira.vasconcelos@example.com',
        jobTitle: 'Nutricionista',
      },
      {
        fullName: 'Pedro Miguel Correia',
        email: 'pedro.miguel.correia@example.com',
        jobTitle: 'Atendente',
      },
    ],
  },
];

async function main(): Promise<void> {
  const password = await bcrypt.hash(PASSWORD, 10);
  const consultantIds = new Map<string, string>();

  for (const consultant of CONSULTANTS) {
    const user = await prisma.user.upsert({
      where: { email: consultant.email },
      update: {
        fullName: consultant.fullName,
        password,
        role: UserRole.CONSULTANT,
        deletedAt: null,
      },
      create: { ...consultant, password, role: UserRole.CONSULTANT },
    });
    consultantIds.set(consultant.email, user.id);
    console.log(`OK: consultora ${consultant.email}`);
  }

  for (const item of COMPANIES) {
    const owner = await prisma.user.upsert({
      where: { email: item.owner.email },
      update: {
        fullName: item.owner.fullName,
        password,
        role: UserRole.OWNER,
        deletedAt: null,
      },
      create: { ...item.owner, password, role: UserRole.OWNER },
    });

    const company = await prisma.company.upsert({
      where: { cnpj: item.cnpj },
      update: {
        name: item.name,
        address: item.address,
        consultant: { connect: { id: consultantIds.get(item.consultantEmail)! } },
        owner: { connect: { id: owner.id } },
        archivedAt: null,
        deletedAt: null,
      },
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
      update: {
        fullName: item.employee.fullName,
        password,
        role: UserRole.EMPLOYEE,
        deletedAt: null,
        employer: { connect: { id: company.id } },
      },
      create: {
        ...item.employee,
        password,
        role: UserRole.EMPLOYEE,
        employer: { connect: { id: company.id } },
      },
    });

    for (const employee of item.additionalEmployees ?? []) {
      await prisma.user.upsert({
        where: { email: employee.email },
        update: {
          fullName: employee.fullName,
          password,
          role: UserRole.EMPLOYEE,
          deletedAt: null,
          employer: { connect: { id: company.id } },
          jobTitle: employee.jobTitle,
        },
        create: {
          ...employee,
          password,
          role: UserRole.EMPLOYEE,
          employer: { connect: { id: company.id } },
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
