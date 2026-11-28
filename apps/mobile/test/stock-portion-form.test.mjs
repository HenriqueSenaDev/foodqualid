import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  describeExpiration,
  formatDateOnlyShort,
  formatStockQuantity,
  formatTimestampShort,
  formatValidityDays,
  parsePortionQuantity,
  remainingAfterPortion,
  validateLotExitQuantity,
  validatePortionQuantity,
} from '../src/lib/stock-portion-form.ts';

describe('quantidade a porcionar', () => {
  it('exige uma quantidade positiva com até duas casas decimais', () => {
    assert.equal(validatePortionQuantity('  ', 12), 'Informe a quantidade a porcionar.');
    assert.equal(
      validatePortionQuantity('1,234', 12),
      'Informe uma quantidade positiva com até duas casas decimais.',
    );
    assert.equal(
      validatePortionQuantity('-1', 12),
      'Informe uma quantidade positiva com até duas casas decimais.',
    );
    assert.equal(validatePortionQuantity('0,00', 12), 'A quantidade deve ser maior que zero.');
    assert.equal(validatePortionQuantity('3,5', 12), undefined);
    assert.equal(validatePortionQuantity('3.25', 12), undefined);
  });

  it('bloqueia quantidade maior que o saldo e aceita o saldo inteiro', () => {
    assert.equal(
      validatePortionQuantity('12,01', 12),
      'A quantidade informada é maior que a disponível.',
    );
    assert.equal(validatePortionQuantity('12', 12), undefined);
    assert.equal(validatePortionQuantity('0,3', 0.3), undefined);
  });

  it('converte a vírgula e calcula o saldo restante sem erro de ponto flutuante', () => {
    assert.equal(parsePortionQuantity(' 2,5 '), 2.5);
    assert.equal(remainingAfterPortion(0.3, 0.1), 0.2);
    assert.equal(remainingAfterPortion(12, 12), 0);
  });
});

describe('quantidade de saída do lote', () => {
  it('pede a quantidade de saída e aplica as mesmas regras do saldo', () => {
    assert.equal(validateLotExitQuantity('', 12), 'Informe a quantidade de saída.');
    assert.equal(
      validateLotExitQuantity('2,345', 12),
      'Informe uma quantidade positiva com até duas casas decimais.',
    );
    assert.equal(validateLotExitQuantity('0', 12), 'A quantidade deve ser maior que zero.');
    assert.equal(
      validateLotExitQuantity('12,01', 12),
      'A quantidade informada é maior que a disponível.',
    );
    assert.equal(validateLotExitQuantity('12', 12), undefined);
    assert.equal(validateLotExitQuantity('0,5', 12), undefined);
  });
});

describe('apresentação do estoque', () => {
  it('formata datas no padrão curto das telas', () => {
    assert.equal(formatDateOnlyShort('2026-11-03'), '03/11/26');
    assert.equal(formatTimestampShort('2026-11-07T02:30:00.000Z'), '06/11/26');
  });

  it('formata a validade em dias e indica quando não foi informada', () => {
    assert.equal(formatValidityDays(90), '90 dias');
    assert.equal(formatValidityDays(1), '1 dia');
    assert.equal(formatValidityDays(null), 'Não informada');
  });

  it('formata quantidade com a unidade do produto', () => {
    assert.equal(formatStockQuantity(1.5, 'kg'), '1,5 kg');
    assert.equal(formatStockQuantity(4, 'L'), '4 L');
  });

  it('descreve o vencimento com a mesma faixa de cores dos lotes', () => {
    const today = '2026-11-17';
    assert.deepEqual(describeExpiration('2026-11-19', today), {
      label: 'Vence em 2 dias',
      tone: 'critical',
    });
    assert.deepEqual(describeExpiration('2026-11-29', today), {
      label: 'Vence em 12 dias',
      tone: 'warning',
    });
    assert.deepEqual(describeExpiration('2026-12-11', today), {
      label: 'Vence em 24 dias',
      tone: 'safe',
    });
    assert.deepEqual(describeExpiration('2026-11-17', today), {
      label: 'Vence hoje',
      tone: 'critical',
    });
    assert.deepEqual(describeExpiration('2026-11-16', today), {
      label: 'Vencido há 1 dia',
      tone: 'critical',
    });
  });
});
