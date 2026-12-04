import { createHash, randomBytes } from 'node:crypto';

export function hashEmailToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function createEmailToken() {
  const token = randomBytes(32).toString('base64url');
  return { token, tokenHash: hashEmailToken(token) };
}
