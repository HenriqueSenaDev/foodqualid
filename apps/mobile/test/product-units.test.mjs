import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  normalizeUnitOfMeasure,
  PRODUCT_UNITS_OF_MEASURE,
  unitOfMeasureOptions,
} from '../src/lib/product-units.ts';

describe('unidade de medida do produto', () => {
  it('oferece apenas quilogramas, gramas e litros', () => {
    assert.deepEqual(
      PRODUCT_UNITS_OF_MEASURE.map((option) => option.value),
      ['kg', 'g', 'L'],
    );
  });

  it('reconhece unidades antigas digitadas com outra caixa', () => {
    assert.equal(normalizeUnitOfMeasure(' KG '), 'kg');
    assert.equal(normalizeUnitOfMeasure('G'), 'g');
    assert.equal(normalizeUnitOfMeasure('l'), 'L');
  });

  it('mantém a unidade antiga fora da lista como opção ao editar', () => {
    assert.equal(normalizeUnitOfMeasure('unidade'), 'unidade');
    assert.deepEqual(
      unitOfMeasureOptions('unidade').map((option) => option.value),
      ['kg', 'g', 'L', 'unidade'],
    );
    assert.equal(unitOfMeasureOptions('kg').length, 3);
    assert.equal(unitOfMeasureOptions('').length, 3);
  });
});
