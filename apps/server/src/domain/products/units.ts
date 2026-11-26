export const PRODUCT_UNITS_OF_MEASURE = ['kg', 'g', 'L'] as const;

export type ProductUnitOfMeasure = (typeof PRODUCT_UNITS_OF_MEASURE)[number];

export function isProductUnitOfMeasure(value: string): value is ProductUnitOfMeasure {
  return (PRODUCT_UNITS_OF_MEASURE as readonly string[]).includes(value);
}

export const INVALID_UNIT_OF_MEASURE_MESSAGE = `Unidade de medida deve ser uma das opções: ${PRODUCT_UNITS_OF_MEASURE.join(', ')}`;
