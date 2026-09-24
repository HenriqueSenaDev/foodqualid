import { randomInt } from 'crypto';

const pools = [
  'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  'abcdefghijklmnopqrstuvwxyz',
  '0123456789',
  '!@#$%&*?-_',
];

export function generateTemporaryPassword(): string {
  const pick = (pool: string) => pool[randomInt(pool.length)];
  const chars = pools.map(pick);
  const allChars = pools.join('');

  while (chars.length < 12) chars.push(pick(allChars));
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }

  return chars.join('');
}
