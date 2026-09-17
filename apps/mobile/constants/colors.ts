export const colors = {
  brandDeep: '#123B35',
  brandLime: '#D8F36B',
  surface: '#F4F4F4',
  white: '#FFFFFF',
  fieldBg: '#2A4F49',
  fieldBorder: '#3F615B',
  fieldLabel: '#B7D564',
  fieldValue: '#E5E9E8',
  danger: '#FF765C',
  toastBg: '#C9E8D6',
  toastText: '#123B35',
} as const;

export type AppColorName = keyof typeof colors;
