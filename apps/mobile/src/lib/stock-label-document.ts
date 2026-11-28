export const MIN_LABEL_COPIES = 1;
export const MAX_LABEL_COPIES = 50;

export type LabelDocumentContent = {
  productName: string;
  quantity: string;
  operationLabel: string;
  operationDate: string;
  originalExpiration: string;
  newExpiration: string | null;
  openingValidity: string | null;
  responsible: string;
};

export function clampLabelCopies(value: number): number {
  if (!Number.isFinite(value)) return MIN_LABEL_COPIES;
  return Math.min(MAX_LABEL_COPIES, Math.max(MIN_LABEL_COPIES, Math.trunc(value)));
}

export function appendUniqueItems<T>(
  current: T[],
  next: T[],
  keyOf: (item: T) => string,
): T[] {
  const seen = new Set(current.map(keyOf));
  return [...current, ...next.filter((item) => !seen.has(keyOf(item)))];
}

export function describeLabelCount(copies: number): string {
  return `${copies} ${copies === 1 ? 'etiqueta' : 'etiquetas'}`;
}

function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function buildLabelFileName(productName: string, operationDate: string): string {
  const product = slugify(productName) || 'produto';
  return `etiquetas-${product}-${operationDate.replace(/\//g, '-')}.pdf`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function field(label: string, value: string, highlighted = false): string {
  return `<div class="field${highlighted ? ' highlighted' : ''}"><span class="label">${escapeHtml(label)}</span><span class="value">${escapeHtml(value)}</span></div>`;
}

function buildLabel(content: LabelDocumentContent): string {
  const fields = [
    field('Quantidade', content.quantity),
    field(content.operationLabel, content.operationDate),
    field('Validade original', content.originalExpiration),
    content.newExpiration ? field('Nova validade', content.newExpiration, true) : '',
    content.openingValidity ? field('Validade após abertura', content.openingValidity) : '',
    field('Responsável', content.responsible),
  ].join('');
  return `<section class="tag"><h1>${escapeHtml(content.productName)}</h1><div class="grid">${fields}</div></section>`;
}

export function buildLabelDocumentHtml(content: LabelDocumentContent, copies: number): string {
  const labels = Array.from({ length: clampLabelCopies(copies) }, () => buildLabel(content)).join('');
  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8" /><title>${escapeHtml(
    buildLabelFileName(content.productName, content.operationDate),
  )}</title><style>
@page { margin: 12mm; }
body { color: #123B35; font-family: Helvetica, Arial, sans-serif; margin: 0; }
.tag { border: 1.5px dashed #123B35; border-radius: 8px; break-inside: avoid; margin-bottom: 10mm; padding: 14px 16px; page-break-inside: avoid; }
h1 { font-size: 20px; margin: 0 0 12px; }
.grid { display: flex; flex-wrap: wrap; gap: 10px 0; }
.field { box-sizing: border-box; display: flex; flex-direction: column; padding: 4px 8px; width: 50%; }
.highlighted { background: #D8F36B; border-radius: 6px; }
.label { font-size: 10px; letter-spacing: 0.3px; text-transform: uppercase; }
.value { font-size: 15px; margin-top: 2px; }
</style></head><body>${labels}</body></html>`;
}
