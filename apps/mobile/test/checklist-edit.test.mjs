import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  collectChecklistChanges,
  createChecklistDrafts,
  selectDraftAnswerType,
} from '../src/lib/checklist-edit.ts';

const photo = { id: 'file-1', mimetype: 'image/jpeg', size: 10, downloadUrl: 'https://signed/foto' };

const checklist = {
  id: 'checklist-1',
  createdAt: '2026-10-14T14:30:00.000Z',
  categories: [
    {
      id: 'categoria-1',
      name: 'Higiene',
      notes: null,
      items: [
        { id: 'item-a', statement: 'Bancada limpa?', answer: { type: 'NON_COMPLIANT', notes: 'Suja', photo } },
        { id: 'item-b', statement: 'Lixo tampado?', answer: { type: 'COMPLIANT', notes: null, photo: null } },
      ],
    },
  ],
};

describe('edição do checklist pela consultora', () => {
  it('parte das respostas salvas e não gera alteração sem mudanças', () => {
    const drafts = createChecklistDrafts(checklist);

    assert.deepEqual(drafts['item-a'], { type: 'NON_COMPLIANT', notes: 'Suja', keepsCurrentPhoto: true });
    assert.deepEqual(drafts['item-b'], { type: 'COMPLIANT', notes: '', keepsCurrentPhoto: false });
    assert.deepEqual(collectChecklistChanges(checklist, drafts), []);
  });

  it('envia só os campos alterados de cada resposta', () => {
    const drafts = createChecklistDrafts(checklist);
    drafts['item-a'] = { ...drafts['item-a'], notes: '  Suja  ' };
    drafts['item-b'] = selectDraftAnswerType(drafts['item-b'], 'NON_COMPLIANT');
    drafts['item-b'] = { ...drafts['item-b'], notes: 'Sem tampa' };

    assert.deepEqual(collectChecklistChanges(checklist, drafts), [
      { itemId: 'item-b', type: 'NON_COMPLIANT', notes: 'Sem tampa' },
    ]);
  });

  it('trocar de "Não conforme" para outra resposta limpa observação e foto', () => {
    const drafts = createChecklistDrafts(checklist);
    drafts['item-a'] = selectDraftAnswerType(drafts['item-a'], 'COMPLIANT');

    assert.deepEqual(collectChecklistChanges(checklist, drafts), [
      { itemId: 'item-a', type: 'COMPLIANT', notes: null, removePhoto: true },
    ]);
  });

  it('voltar para "Não conforme" recupera a observação e a foto salvas', () => {
    const drafts = createChecklistDrafts(checklist);
    const saved = checklist.categories[0].items[0].answer;
    const compliant = selectDraftAnswerType(drafts['item-a'], 'COMPLIANT', saved);
    drafts['item-a'] = selectDraftAnswerType(compliant, 'NON_COMPLIANT', saved);

    assert.deepEqual(drafts['item-a'], { type: 'NON_COMPLIANT', notes: 'Suja', keepsCurrentPhoto: true });
    assert.deepEqual(collectChecklistChanges(checklist, drafts), []);
  });

  it('manter "Não conforme" preserva o que já foi editado', () => {
    const drafts = createChecklistDrafts(checklist);
    const saved = checklist.categories[0].items[0].answer;
    const edited = { ...drafts['item-a'], notes: 'Muito suja' };

    assert.equal(selectDraftAnswerType(edited, 'NON_COMPLIANT', saved), edited);
  });

  it('substitui ou remove a foto salva', () => {
    const newPhoto = { uri: 'file://nova.jpg', name: 'nova.jpg', mimeType: 'image/jpeg' };
    const replaced = createChecklistDrafts(checklist);
    replaced['item-a'] = { ...replaced['item-a'], keepsCurrentPhoto: false, newPhoto };
    assert.deepEqual(collectChecklistChanges(checklist, replaced), [
      { itemId: 'item-a', photo: newPhoto },
    ]);

    const removed = createChecklistDrafts(checklist);
    removed['item-a'] = { ...removed['item-a'], keepsCurrentPhoto: false };
    assert.deepEqual(collectChecklistChanges(checklist, removed), [
      { itemId: 'item-a', removePhoto: true },
    ]);
  });
});
