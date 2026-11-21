export type ProductUnitOption = { value: string; label: string; shortLabel: string };

export const PRODUCT_UNITS_OF_MEASURE: ProductUnitOption[] = [
  { value: 'kg', label: 'Quilogramas (kg)', shortLabel: 'kg' },
  { value: 'g', label: 'Gramas (g)', shortLabel: 'g' },
  { value: 'L', label: 'Litros (L)', shortLabel: 'L' },
];

export function normalizeUnitOfMeasure(value: string): string {
  const trimmed = value.trim();
  const match = PRODUCT_UNITS_OF_MEASURE.find(
    (option) => option.value.toLowerCase() === trimmed.toLowerCase(),
  );
  return match?.value ?? trimmed;
}

export function unitOfMeasureOptions(currentValue: string): ProductUnitOption[] {
  const current = currentValue.trim();
  if (!current || PRODUCT_UNITS_OF_MEASURE.some((option) => option.value === current)) {
    return PRODUCT_UNITS_OF_MEASURE;
  }
  return [...PRODUCT_UNITS_OF_MEASURE, { value: current, label: current, shortLabel: current }];
}
