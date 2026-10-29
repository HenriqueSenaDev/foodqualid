// UI tests with simulated API responses. These do not validate the real backend.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const base = process.env.WEB_URL || 'http://localhost:8091';
const company = '11111111-1111-4111-8111-111111111111';
const id = '22222222-2222-4222-8222-222222222222';
const results = [];
(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 360, height: 800 },
    });
    let mode = 'loading',
      release,
      detailFail = true;
    const gate = new Promise((r) => {
      release = r;
    });
    await page.route('**/companies/**', async (route) => {
      if (!route.request().url().includes(':3010/')) return route.continue();
      const path = new URL(route.request().url()).pathname;
      const json = (body, status = 200) =>
        route.fulfill({
          status,
          contentType: 'application/json',
          body: JSON.stringify(body),
        });
      if (path.endsWith('/access'))
        return json({
          company: { id: company, name: 'Empresa UI' },
          canManage: false,
        });
      if (path.endsWith('/checklists')) {
        if (mode === 'loading') await gate;
        if (mode === 'error')
          return json({ message: 'Falha de histórico' }, 500);
        return json(
          mode === 'empty'
            ? []
            : [{ id, createdAt: '2026-10-29T12:00:00Z', categoriesCount: 1 }],
        );
      }
      if (path.endsWith('/' + id)) {
        if (detailFail) return json({ message: 'Falha de detalhe' }, 500);
        return json({
          id,
          createdAt: '2026-10-29T12:00:00Z',
          company: { id: company, name: 'Empresa UI' },
          report: { available: false, url: null },
          categories: [
            {
              id: 'cat',
              name: 'Higiene',
              items: [
                {
                  id: 'a',
                  statement: 'Bancada',
                  answer: 'NON_COMPLIANT',
                  notes: 'Limpar',
                  photo: { url: null, unavailable: true },
                },
                {
                  id: 'b',
                  statement: 'Utensílios',
                  answer: 'COMPLIANT',
                  notes: null,
                  photo: null,
                },
                {
                  id: 'c',
                  statement: 'Outro',
                  answer: 'NOT_APPLICABLE',
                  notes: null,
                  photo: null,
                },
              ],
            },
          ],
        });
      }
      throw new Error('Unexpected API request ' + path);
    });
    await page.goto(`${base}/companies/${company}/checklist-categories`);
    await page.getByText('Carregando checklists...', { exact: true }).waitFor();
    results.push('loading');
    mode = 'empty';
    release();
    await page.getByText('Nenhum checklist registrado ainda.').waitFor();
    results.push('empty');
    mode = 'error';
    await page.getByRole('button', { name: 'Atualizar histórico' }).click();
    await page.getByText('Falha de histórico', { exact: true }).waitFor();
    mode = 'data';
    await page
      .getByRole('button', { name: 'Tentar novamente', exact: true })
      .click();
    await page
      .getByRole('button', { name: 'Abrir checklist de 29/10/26' })
      .waitFor();
    results.push('history error/retry and refresh');
    for (const name of ['Nova inspeção', 'Nova categoria'])
      assert.equal(
        await page.getByRole('button', { name, exact: true }).count(),
        0,
      );
    await page
      .getByRole('button', { name: 'Abrir checklist de 29/10/26' })
      .click();
    await page.getByText('Falha de detalhe', { exact: true }).waitFor();
    detailFail = false;
    await page
      .getByRole('button', { name: 'Tentar novamente', exact: true })
      .click();
    for (const text of [
      'Higiene',
      'Conforme',
      'Não conforme',
      'N/A',
      'Observações: Limpar',
      'Relatório PDF ainda não disponível.',
      'Não foi possível carregar a foto.',
    ])
      await page.getByText(text, { exact: true }).waitFor();
    assert.equal(await page.getByRole('textbox').count(), 0);
    assert.equal(
      await page.getByRole('button', { name: /abrir.*pdf/i }).count(),
      0,
    );
    await page
      .getByRole('button', { name: 'Tentar carregar foto novamente' })
      .click();
    await page.getByText('Higiene', { exact: true }).waitFor();
    results.push(
      'detail error/retry, answers, notes, read-only, photo failure/retry, PDF unavailable',
    );
    await page.getByRole('button', { name: 'Voltar ao histórico' }).click();
    await page
      .getByRole('button', { name: 'Abrir checklist de 29/10/26' })
      .waitFor();
    results.push('back navigation');
    console.log(JSON.stringify({ simulated: true, status: 'PASS', results }));
    fs.writeFileSync(
      '/private/tmp/foodqualid-checklist-ui-results.json',
      JSON.stringify({ simulated: true, status: 'PASS', results }, null, 2),
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
