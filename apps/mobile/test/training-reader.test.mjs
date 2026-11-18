import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  formatFileSize,
  formatParticipants,
  formatTrainingDate,
  TRAINING_STATUS_COLORS,
  TRAINING_STATUS_LABELS,
} from '../src/lib/training-form.ts';

describe('apresentação de visualização de treinamentos', () => {
  it('contém rótulos e cores oficiais para os estados existentes', () => {
    assert.equal(TRAINING_STATUS_LABELS.SCHEDULED, 'Agendado');
    assert.equal(TRAINING_STATUS_LABELS.OVERDUE, 'Atrasado');
    assert.equal(TRAINING_STATUS_LABELS.COMPLETED, 'Finalizado');

    assert.ok(TRAINING_STATUS_COLORS.SCHEDULED);
    assert.ok(TRAINING_STATUS_COLORS.OVERDUE);
    assert.ok(TRAINING_STATUS_COLORS.COMPLETED);
  });

  it('formata datas de agendamento e realização corretamente', () => {
    assert.equal(formatTrainingDate('2026-10-15'), '15/10/2026');
    assert.equal(formatTrainingDate('2026-05-01'), '01/05/2026');
  });

  it('formata o tamanho do arquivo PDF', () => {
    assert.equal(formatFileSize(1024), '1 KB');
    assert.equal(formatFileSize(2 * 1024 * 1024), '2.0 MB');
    assert.equal(formatFileSize(undefined), '');
  });

  it('formata a contagem de participantes', () => {
    assert.equal(formatParticipants(1), '1 participante');
    assert.equal(formatParticipants(3), '3 participantes');
  });
});
