import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  formatParticipants,
  formatShortTrainingDate,
  formatTrainingDate,
  todayInSaoPaulo,
  validateComment,
  validateMaterial,
  validateScheduledDate,
  validateTitle,
} from '../src/lib/training-form.ts';

describe('formulário de agendamento', () => {
  it('exige título entre 3 e 100 caracteres depois de normalizar os espaços', () => {
    assert.equal(validateTitle('   '), 'Informe o título do treinamento.');
    assert.equal(validateTitle('  ab   '), 'O título deve ter entre 3 e 100 caracteres.');
    assert.equal(validateTitle('a'.repeat(101)), 'O título deve ter entre 3 e 100 caracteres.');
    assert.equal(validateTitle('  Boas   práticas '), undefined);
  });

  it('exige data e não aceita data passada ao agendar', () => {
    const today = '2026-09-10';
    assert.equal(validateScheduledDate(null, today), 'Selecione a data do treinamento.');
    assert.equal(validateScheduledDate('2026-02-30', today), 'Selecione a data do treinamento.');
    assert.equal(
      validateScheduledDate('2026-09-09', today),
      'A data do treinamento não pode estar no passado.',
    );
    assert.equal(validateScheduledDate('2026-09-10', today), undefined);
  });

  it('aceita data passada quando a edição permite', () => {
    assert.equal(validateScheduledDate('2026-09-01', '2026-09-10', { allowPast: true }), undefined);
  });

  it('aceita apenas PDF de até 100 MB como material', () => {
    assert.equal(
      validateMaterial({ name: 'foto.png', mimeType: 'image/png', size: 10 }),
      'Selecione um arquivo PDF.',
    );
    assert.equal(
      validateMaterial({ name: 'material.pdf', mimeType: 'application/pdf', size: 100 * 1024 * 1024 + 1 }),
      'O arquivo excede o limite máximo permitido de 100 MB.',
    );
    assert.equal(validateMaterial({ name: 'Material.PDF', mimeType: 'application/pdf', size: 10 }), undefined);
  });
});

describe('formulário de registro', () => {
  it('exige comentário não vazio de até 255 caracteres para cada participante', () => {
    assert.equal(validateComment(undefined), 'Informe o comentário do participante.');
    assert.equal(validateComment('   '), 'Informe o comentário do participante.');
    assert.equal(validateComment('x'.repeat(256)), 'O comentário não pode exceder 255 caracteres.');
    assert.equal(validateComment(' Participou   bem '), undefined);
  });
});

describe('datas do treinamento', () => {
  it('usa o dia de São Paulo como data de hoje', () => {
    assert.equal(todayInSaoPaulo(new Date('2026-09-11T02:30:00.000Z')), '2026-09-10');
    assert.equal(todayInSaoPaulo(new Date('2026-09-11T03:00:00.000Z')), '2026-09-11');
  });

  it('formata a data sem horário e sem deslocar o dia', () => {
    assert.equal(formatShortTrainingDate('2026-09-10'), '10/09/26');
    assert.equal(formatTrainingDate('2026-01-01'), '01/01/2026');
  });

  it('pluraliza a quantidade de participantes', () => {
    assert.equal(formatParticipants(1), '1 participante');
    assert.equal(formatParticipants(4), '4 participantes');
  });
});
