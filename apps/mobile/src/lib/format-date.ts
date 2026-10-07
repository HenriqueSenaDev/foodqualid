const MONTHS = [
  'jan',
  'fev',
  'mar',
  'abr',
  'mai',
  'jun',
  'jul',
  'ago',
  'set',
  'out',
  'nov',
  'dez',
];

export function formatShortDate(isoDate: string): string {
  const date = new Date(isoDate);

  return `${date.getDate()} ${MONTHS[date.getMonth()]}`;
}
