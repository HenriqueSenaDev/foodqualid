// Real app/API/PostgreSQL/MinIO. Only network failures are deliberately injected.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const { PrismaClient } = require('../../server/node_modules/@prisma/client');
const bcrypt = require('../../server/node_modules/bcrypt');
const assert = require('node:assert/strict'),
  fs = require('node:fs');
const { randomUUID } = require('node:crypto');
const dbUrl = process.env.TEST_DATABASE_URL;
const target = new URL(dbUrl);
assert.equal(target.hostname, '127.0.0.1');
assert.equal(target.port, '55439');
assert.equal(target.pathname, '/foodqualid_employees_test');
const api = process.env.API_URL || 'http://127.0.0.1:3010',
  web = process.env.WEB_URL || 'http://localhost:8091';
assert.ok(['localhost', '127.0.0.1'].includes(new URL(api).hostname));
assert.ok(['localhost', '127.0.0.1'].includes(new URL(web).hostname));
const db = new PrismaClient({ datasourceUrl: dbUrl });
const results = [],
  run = randomUUID(),
  password = 'Local-test-password-123!';
let browser, page;
function report() {
  fs.writeFileSync(
    '/private/tmp/foodqualid-checklist-real-results.json',
    JSON.stringify(
      { run, real: ['app', 'HTTP API', 'PostgreSQL', 'MinIO'], results },
      null,
      2,
    ),
  );
}
async function check(name, fn) {
  try {
    await fn();
    results.push({ name, status: 'PASS' });
    console.log('PASS', name);
    report();
  } catch (e) {
    results.push({ name, status: 'FAIL', error: e.message });
    report();
    await page?.screenshot({
      path: '/private/tmp/foodqualid-checklist-failure.png',
    });
    throw e;
  }
}
async function request(path, token, method = 'GET', body) {
  const r = await fetch(api + path, {
    method,
    headers: {
      ...(body instanceof FormData
        ? {}
        : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body:
      body === undefined
        ? undefined
        : body instanceof FormData
          ? body
          : JSON.stringify(body),
  });
  return { status: r.status, body: r.status === 204 ? null : await r.json() };
}
async function login(email) {
  await page.goto(web + '/login');
  await page.getByLabel('E-mail', { exact: true }).fill(email);
  await page.getByLabel('Senha', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
}
(async () => {
  try {
    assert.equal(
      (await db.$queryRaw`SELECT current_database() AS name`)[0].name,
      'foodqualid_employees_test',
    );
    const hash = await bcrypt.hash(password, 4);
    const user = async (name, role) =>
      db.user.create({
        data: {
          fullName: name,
          email: `${name}-${run}@test.invalid`,
          role,
          password: hash,
        },
      });
    const owner = await user('owner', 'OWNER'),
      consultant = await user('consultant', 'CONSULTANT');
    const company = await db.company.create({
      data: {
        name: `Empresa Leitura ${run.slice(0, 6)}`,
        cnpj: randomUUID(),
        ownerId: owner.id,
        consultantId: consultant.id,
      },
    });
    const employee = await db.user.create({
      data: {
        fullName: 'Pessoa Smoke',
        email: `employee-${run}@test.invalid`,
        role: 'EMPLOYEE',
        jobTitle: 'Cozinheira',
        password: hash,
        companyId: company.id,
      },
    });
    const auth = await request('/auth/sign-in', null, 'POST', {
      email: consultant.email,
      password,
    });
    assert.equal(auth.status, 200);
    const cat = await request(
      `/companies/${company.id}/checklist-categories`,
      auth.body.accessToken,
      'POST',
      {
        name: 'Higiene Smoke',
        items: [
          { statement: 'Bancada limpa?' },
          { statement: 'Utensílios limpos?' },
          { statement: 'Item não aplicável?' },
        ],
      },
    );
    assert.equal(cat.status, 201);
    const form = new FormData();
    form.append(
      'answers',
      JSON.stringify(
        cat.body.items.map((item, i) => ({
          itemId: item.id,
          type:
            i === 0
              ? 'NON_COMPLIANT'
              : i === 1
                ? 'COMPLIANT'
                : 'NOT_APPLICABLE',
          ...(i === 0 ? { notes: 'Limpar bancada', photoIndex: 0 } : {}),
        })),
      ),
    );
    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/lN8AAAAASUVORK5CYII=',
      'base64',
    );
    form.append('photos', new Blob([png], { type: 'image/png' }), 'photo.png');
    const created = await request(
      `/companies/${company.id}/checklists`,
      auth.body.accessToken,
      'POST',
      form,
    );
    assert.equal(created.status, 201, JSON.stringify(created.body));
    await check(
      'Consultora cria checklist e foto reais; URL assinada baixa o arquivo no MinIO',
      async () => {
        const detail = await request(
          `/companies/${company.id}/checklists/${created.body.id}`,
          auth.body.accessToken,
        );
        assert.equal(detail.status, 200);
        const photo = detail.body.categories[0].items.find(
          (x) => x.photo,
        ).photo;
        assert.ok(photo.url.includes('X-Amz-Signature='));
        const file = await fetch(photo.url);
        assert.equal(file.status, 200);
        assert.deepEqual(Buffer.from(await file.arrayBuffer()), png);
      },
    );
    browser = await chromium.launch();
    page = await browser.newPage({ viewport: { width: 360, height: 800 } });
    page.setDefaultTimeout(15000);
    await check(
      'Proprietário: login → empresas → histórico → detalhe somente leitura',
      async () => {
        await login(owner.email);
        await page
          .getByRole('button', { name: 'Checklists', exact: true })
          .click();
        await page
          .getByRole('button', { name: `Ver checklists de ${company.name}` })
          .click();
        await page.getByRole('button', { name: /Abrir checklist de/ }).click();
        for (const text of [
          'Higiene Smoke',
          'Conforme',
          'Não conforme',
          'N/A',
          'Observações: Limpar bancada',
          'Relatório PDF ainda não disponível.',
        ])
          await page.getByText(text, { exact: true }).waitFor();
        assert.equal(await page.getByRole('textbox').count(), 0);
        for (const name of [
          'Nova inspeção',
          'Nova categoria',
          'Salvar',
          'Excluir',
        ])
          assert.equal(
            await page.getByRole('button', { name, exact: true }).count(),
            0,
          );
        await page.getByLabel('Foto: Bancada limpa?').waitFor();
        await page.waitForFunction(() =>
          [...document.images].some(
            (x) =>
              x.src.includes('X-Amz-Signature=') &&
              x.complete &&
              x.naturalWidth > 0,
          ),
        );
        await page.screenshot({
          path: '/private/tmp/foodqualid-checklist-detail-real.png',
        });
      },
    );
    await check(
      'Histórico: voltar, erro real de rede, tentar novamente e atualizar',
      async () => {
        await page.getByRole('button', { name: 'Voltar ao histórico' }).click();
        await page
          .getByRole('button', { name: /Abrir checklist de/ })
          .waitFor();
        const pattern = `${api}/companies/${company.id}/checklists`;
        await page.route(pattern, (r) => r.abort('connectionfailed'));
        await page.getByRole('button', { name: 'Atualizar histórico' }).click();
        await page
          .getByRole('button', { name: 'Tentar novamente', exact: true })
          .waitFor();
        await page.unroute(pattern);
        await page
          .getByRole('button', { name: 'Tentar novamente', exact: true })
          .click();
        await page
          .getByRole('button', { name: /Abrir checklist de/ })
          .waitFor();
      },
    );
    await check(
      'Sprint 2: cancelar edição preserva banco; erro de rede permite repetir',
      async () => {
        await page.goto(web + '/employees');
        await page.getByRole('button', { name: 'Editar Pessoa Smoke' }).click();
        await page
          .getByLabel('Nome do funcionário', { exact: true })
          .fill('Não salvar');
        await page
          .getByRole('button', { name: 'Cancelar', exact: true })
          .click();
        assert.equal(
          (await db.user.findUniqueOrThrow({ where: { id: employee.id } }))
            .fullName,
          'Pessoa Smoke',
        );
        await page.getByRole('button', { name: 'Editar Pessoa Smoke' }).click();
        const pattern = `${api}/employees/${employee.id}`;
        await page.route(pattern, (r) => r.abort('connectionfailed'));
        await page.getByLabel('Função', { exact: true }).fill('Auxiliar');
        await page.getByRole('button', { name: 'Salvar', exact: true }).click();
        await page
          .getByText(
            'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.',
            { exact: true },
          )
          .waitFor();
        assert.equal(
          (await db.user.findUniqueOrThrow({ where: { id: employee.id } }))
            .jobTitle,
          'Cozinheira',
        );
        await page.unroute(pattern);
        await page.getByRole('button', { name: 'Salvar', exact: true }).click();
        await page
          .getByText('Funcionário atualizado com sucesso', { exact: true })
          .waitFor();
        assert.equal(
          (await db.user.findUniqueOrThrow({ where: { id: employee.id } }))
            .jobTitle,
          'Auxiliar',
        );
      },
    );
    await check(
      'Sprint 2: erro de exclusão preserva dados e modal; repetir exclui logicamente',
      async () => {
        await page
          .getByRole('button', { name: 'Excluir Pessoa Smoke' })
          .click();
        const pattern = `${api}/employees/${employee.id}`;
        await page.route(pattern, (r) => r.abort('connectionfailed'));
        await page
          .getByRole('button', { name: 'Excluir', exact: true })
          .click();
        await page
          .getByText(
            'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.',
            { exact: true },
          )
          .waitFor();
        assert.equal(
          (await db.user.findUniqueOrThrow({ where: { id: employee.id } }))
            .deletedAt,
          null,
        );
        await page.unroute(pattern);
        await page
          .getByRole('button', { name: 'Excluir', exact: true })
          .click();
        await page
          .getByText('Funcionário excluído. Acesso revogado.', { exact: true })
          .waitFor();
        assert.ok(
          (await db.user.findUniqueOrThrow({ where: { id: employee.id } }))
            .deletedAt,
        );
      },
    );
    await check(
      'Consultora: empresa → Checklists → detalhe → criação preservados',
      async () => {
        await login(consultant.email);
        await page.getByText(company.name, { exact: true }).click();
        await page.getByRole('tab', { name: 'Checklists', exact: true }).click();
        await page
          .getByRole('button', { name: 'Nova inspeção', exact: true })
          .waitFor();
        await page
          .getByRole('button', { name: 'Nova categoria', exact: true })
          .waitFor();
        await page.getByRole('button', { name: /Abrir checklist de/ }).click();
        await page
          .getByText('Higiene Smoke', { exact: true })
          .filter({ visible: true })
          .waitFor();
        await page.getByRole('button', { name: 'Voltar ao histórico' }).click();
        await page
          .getByRole('button', { name: 'Nova inspeção', exact: true })
          .click();
        await page.getByText('1. Bancada limpa?', { exact: true }).waitFor();
      },
    );

    results.push({
      name: 'Navegação Consultora → Equipe',
      status: 'BLOCKED',
      reason:
        'A barra atual não oferece Equipe. Somente leitura de funcionários via URL direta já coberta; comportamento de navegação não ampliado.',
    });
    report();
  } finally {
    await browser?.close();
    await db.$disconnect();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
