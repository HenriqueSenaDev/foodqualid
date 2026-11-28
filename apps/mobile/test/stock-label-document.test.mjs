import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  appendUniqueItems,
  buildLabelDocumentHtml,
  buildLabelFileName,
  clampLabelCopies,
  describeLabelCount,
} from '../src/lib/stock-label-document.ts';

const content = {
  productName: 'Filé de frango',
  quantity: '3 kg',
  operationLabel: 'Data de abertura',
  operationDate: '08/11/26',
  originalExpiration: '10/11/26',
  newExpiration: '11/11/26',
  openingValidity: null,
  responsible: 'Jane Doe',
};

const countLabels = (html) => html.split('<section class="tag">').length - 1;

describe('quantidade de etiquetas', () => {
  it('mantém a quantidade entre 1 e 50 etiquetas inteiras', () => {
    assert.equal(clampLabelCopies(0), 1);
    assert.equal(clampLabelCopies(2), 2);
    assert.equal(clampLabelCopies(2.7), 2);
    assert.equal(clampLabelCopies(80), 50);
    assert.equal(clampLabelCopies(Number.NaN), 1);
  });

  it('descreve a quantidade no singular e no plural', () => {
    assert.equal(describeLabelCount(1), '1 etiqueta');
    assert.equal(describeLabelCount(2), '2 etiquetas');
  });
});

describe('PDF das etiquetas', () => {
  it('nomeia o arquivo pelo produto e pela data da operação', () => {
    assert.equal(
      buildLabelFileName('Filé de frango', '08/11/26'),
      'etiquetas-file-de-frango-08-11-26.pdf',
    );
    assert.equal(buildLabelFileName('***', '08/11/26'), 'etiquetas-produto-08-11-26.pdf');
  });

  it('repete a etiqueta conforme a quantidade pedida, com as duas validades', () => {
    const html = buildLabelDocumentHtml(content, 2);
    assert.equal(countLabels(html), 2);
    assert.match(html, /Validade original<\/span><span class="value">10\/11\/26/);
    assert.match(html, /highlighted"><span class="label">Nova validade<\/span><span class="value">11\/11\/26/);
    assert.match(html, /Data de abertura/);
    assert.match(html, /Jane Doe/);
  });

  it('sai só com a validade da embalagem quando o lote não tem a nova validade', () => {
    const html = buildLabelDocumentHtml({ ...content, newExpiration: null }, 1);
    assert.equal(countLabels(html), 1);
    assert.doesNotMatch(html, /Nova validade/);
    assert.match(html, /Validade original/);
  });

  it('mostra a validade após abertura só como indicação no porcionamento', () => {
    const html = buildLabelDocumentHtml(
      { ...content, operationLabel: 'Data de porcionamento', openingValidity: '3 dias' },
      1,
    );
    assert.match(html, /Validade após abertura<\/span><span class="value">3 dias/);
  });

  it('escapa o texto vindo do cadastro', () => {
    const html = buildLabelDocumentHtml({ ...content, productName: '<b>Queijo & cia</b>' }, 1);
    assert.match(html, /&lt;b&gt;Queijo &amp; cia&lt;\/b&gt;/);
    assert.doesNotMatch(html, /<b>Queijo/);
  });
});

describe('páginas das listas de etiquetas', () => {
  it('junta a próxima página sem repetir itens que já estão na lista', () => {
    const current = [{ id: 'a' }, { id: 'b' }];
    const next = [{ id: 'b' }, { id: 'c' }];
    assert.deepEqual(
      appendUniqueItems(current, next, (item) => item.id),
      [{ id: 'a' }, { id: 'b' }, { id: 'c' }],
    );
  });
});
