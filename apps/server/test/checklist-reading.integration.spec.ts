import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { PrismaClient, UserRole } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import * as jwt from 'jsonwebtoken';
import * as bcrypt from 'bcrypt';
import { AppModule } from '../src/app.module';
import { StorageService } from '../src/shared/storage/storage.service';
const url = process.env.TEST_DATABASE_URL;
const suite = url ? describe : describe.skip;
suite(
  'leitura: HTTP e PostgreSQL reais (assinatura de storage simulada)',
  () => {
    let app: INestApplication, db: PrismaClient, base: string;
    let companyId: string,
      otherCompanyId: string,
      checklistId: string,
      employeeId: string;
    const tokens: Record<string, string> = {};
    const secret = 'checklist-reading-local-test-only';
    const signed = jest.fn().mockResolvedValue({
      downloadUrl: 'https://fixture.invalid/signed-photo',
      expiresAt: new Date(),
    });
    async function request(
      path: string,
      token?: string,
      method = 'GET',
      body?: unknown,
    ) {
      const r = await fetch(base + path, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      return {
        status: r.status,
        body: r.status === 204 ? null : await r.json(),
      };
    }
    beforeAll(async () => {
      const target = new URL(url!);
      if (
        target.hostname !== '127.0.0.1' ||
        target.port !== '55439' ||
        target.pathname !== '/foodqualid_employees_test'
      )
        throw new Error('Banco descartável não confirmado');
      process.env.DATABASE_URL = url;
      process.env.JWT_SECRET = secret;
      process.env.JWT_REFRESH_SECRET = secret + '-refresh';
      execFileSync(
        process.execPath,
        [require.resolve('prisma/build/index.js'), 'migrate', 'deploy'],
        { env: process.env, stdio: 'pipe' },
      );
      db = new PrismaClient({ datasourceUrl: url });
      const actual = await db.$queryRaw<
        { name: string }[]
      >`SELECT current_database() AS name`;
      if (actual[0].name !== 'foodqualid_employees_test')
        throw new Error('Banco incorreto');
      const users: Record<
        string,
        { id: string; email: string; role: UserRole }
      > = {};
      for (const [name, role] of Object.entries({
        owner: UserRole.OWNER,
        otherOwner: UserRole.OWNER,
        consultant: UserRole.CONSULTANT,
        otherConsultant: UserRole.CONSULTANT,
        employee: UserRole.EMPLOYEE,
      })) {
        users[name] = await db.user.create({
          data: {
            fullName: name,
            email: `${name}-${randomUUID()}@test.invalid`,
            role,
            password: await bcrypt.hash('Local-test-password-123!', 4),
          },
        });
        tokens[name] = jwt.sign(
          { sub: users[name].id, email: users[name].email, role },
          secret,
          { expiresIn: 3600 },
        );
      }
      const company = await db.company.create({
        data: {
          name: 'Checklist leitura teste',
          cnpj: randomUUID(),
          ownerId: users.owner.id,
          consultantId: users.consultant.id,
        },
      });
      companyId = company.id;
      otherCompanyId = (
        await db.company.create({
          data: {
            name: 'Outra empresa',
            cnpj: randomUUID(),
            ownerId: users.otherOwner.id,
            consultantId: users.otherConsultant.id,
          },
        })
      ).id;
      employeeId = users.employee.id;
      await db.user.update({ where: { id: employeeId }, data: { companyId } });
      const category = await db.checklistCategory.create({
        data: {
          name: 'Higiene',
          companyId,
          items: {
            create: [
              { statement: 'Bancada limpa?' },
              { statement: 'Utensílios limpos?' },
              { statement: 'Não aplicável?' },
              { statement: 'Item excluído', deletedAt: new Date() },
            ],
          },
        },
        include: { items: true },
      });
      const checklist = await db.checklist.create({
        data: {
          companyId,
          answers: {
            create: category.items.map((item, index) => ({
              item: { connect: { id: item.id } },
              type:
                index === 0
                  ? 'NON_COMPLIANT'
                  : index === 1
                    ? 'COMPLIANT'
                    : 'NOT_APPLICABLE',
              notes: index === 0 ? 'Limpar bancada' : null,
              ...(index === 0
                ? {
                    storageFile: {
                      create: {
                        externalId: `test/${randomUUID()}.png`,
                        mimetype: 'image/png',
                        size: 100,
                      },
                    },
                  }
                : {}),
            })),
          },
        },
      });
      checklistId = checklist.id;
      const module = await Test.createTestingModule({ imports: [AppModule] })
        .overrideProvider(StorageService)
        .useValue({ generatePresignedDownloadUrl: signed })
        .compile();
      app = module.createNestApplication();
      app.useGlobalPipes(
        new ValidationPipe({ whitelist: true, transform: true }),
      );
      await app.listen(0, '127.0.0.1');
      base = await app.getUrl();
    }, 60000);
    afterAll(async () => {
      await app?.close();
      await db?.$disconnect();
    });
    it('Proprietário e Consultora vinculados consultam histórico e detalhe completo', async () => {
      for (const role of ['owner', 'consultant']) {
        const list = await request(
          `/companies/${companyId}/checklists`,
          tokens[role],
        );
        expect(list.status).toBe(200);
        expect(list.body).toEqual([
          expect.objectContaining({ id: checklistId, categoriesCount: 1 }),
        ]);
        const detail = await request(
          `/companies/${companyId}/checklists/${checklistId}`,
          tokens[role],
        );
        expect(detail.status).toBe(200);
        expect(detail.body.categories[0].items).toHaveLength(3);
        expect(
          detail.body.categories[0].items
            .map((x: { answer: string }) => x.answer)
            .sort(),
        ).toEqual(['COMPLIANT', 'NON_COMPLIANT', 'NOT_APPLICABLE']);
        expect(detail.body.categories[0].items).toEqual(
          expect.arrayContaining([
            expect.objectContaining({
              notes: 'Limpar bancada',
              photo: {
                url: 'https://fixture.invalid/signed-photo',
                unavailable: false,
              },
            }),
          ]),
        );
        expect(detail.body.report).toEqual({ available: false, url: null });
      }
    });
    it('descoberta de empresa e acesso são limitados pelo usuário autenticado', async () => {
      expect(
        (await request('/checklists/companies', tokens.owner)).body,
      ).toEqual([{ id: companyId, name: 'Checklist leitura teste' }]);
      expect(
        (
          await request(
            `/companies/${companyId}/checklists/access`,
            tokens.owner,
          )
        ).body.canManage,
      ).toBe(false);
      expect(
        (
          await request(
            `/companies/${companyId}/checklists/access`,
            tokens.consultant,
          )
        ).body.canManage,
      ).toBe(true);
      expect(
        (await request('/checklists/companies', tokens.employee)).status,
      ).toBe(403);
    });
    it('nega empresa alheia, funcionário e checklist trocado entre empresas', async () => {
      for (const role of ['otherOwner', 'otherConsultant', 'employee'])
        for (const tail of ['', '/access', `/${checklistId}`])
          expect(
            (
              await request(
                `/companies/${companyId}/checklists${tail}`,
                tokens[role],
              )
            ).status,
          ).toBe(role === 'employee' ? 403 : 404);
      expect(
        (
          await request(
            `/companies/${otherCompanyId}/checklists/${checklistId}`,
            tokens.otherOwner,
          )
        ).status,
      ).toBe(404);
      expect(
        (
          await request(
            `/companies/${otherCompanyId}/checklists`,
            tokens.otherOwner,
          )
        ).body,
      ).toEqual([]);
    });
    it('valida UUIDs e checklist inexistente', async () => {
      for (const path of [
        '/companies/invalid/checklists',
        `/companies/${companyId}/checklists/invalid`,
        '/companies/invalid/checklists/access',
      ])
        expect((await request(path, tokens.owner)).status).toBe(400);
      expect(
        (
          await request(
            `/companies/${companyId}/checklists/${randomUUID()}`,
            tokens.owner,
          )
        ).status,
      ).toBe(404);
    });
    it('preserva negativas de escrita, categorias e template para Proprietário', async () => {
      for (const [path, method] of [
        [`/companies/${companyId}/checklists`, 'POST'],
        [`/companies/${companyId}/checklist-categories`, 'GET'],
        [`/companies/${companyId}/checklist-categories`, 'POST'],
        [`/companies/${companyId}/checklists/template`, 'GET'],
      ])
        expect(
          (
            await request(
              path,
              tokens.owner,
              method,
              method === 'POST'
                ? path.endsWith('checklists')
                  ? { answers: [{ itemId: randomUUID(), type: 'COMPLIANT' }] }
                  : {
                      name: 'Categoria proibida',
                      items: [{ statement: 'Item' }],
                    }
                : undefined,
            )
          ).status,
        ).toBe(403);
      for (const method of ['PUT', 'DELETE'])
        expect(
          (
            await request(
              `/companies/${companyId}/checklists/${checklistId}`,
              tokens.owner,
              method,
            )
          ).status,
        ).toBe(404);
    });
    it('token ausente, inválido e expirado: leitura de checklist e todas as rotas de funcionários', async () => {
      const expired = jwt.sign(
        { sub: 'expired', role: 'OWNER', email: 'expired@test.invalid' },
        secret,
        { expiresIn: -1 },
      );
      for (const token of [undefined, 'invalid', expired])
        for (const [path, method] of [
          [`/companies/${companyId}/checklists`, 'GET'],
          [`/companies/${companyId}/checklists/${checklistId}`, 'GET'],
          [`/companies/${companyId}/checklists/access`, 'GET'],
          ['/checklists/companies', 'GET'],
          ['/employees', 'GET'],
          ['/employees', 'POST'],
          [`/employees/${employeeId}`, 'PUT'],
          [`/employees/${employeeId}`, 'DELETE'],
        ])
          expect(
            (
              await request(
                path,
                token,
                method,
                ['POST', 'PUT'].includes(method) ? {} : undefined,
              )
            ).status,
          ).toBe(401);
    });
  },
);
