export const EMAIL_MAX_LENGTH = 254;
export const PASSWORD_MAX_BYTES = 72;

export function byteLength(value: string): number {
  return new TextEncoder().encode(value).length;
}
