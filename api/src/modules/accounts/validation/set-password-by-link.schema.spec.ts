import { describe, expect, it } from 'vitest';
import { setPasswordByLinkSchema } from './set-password-by-link.schema.js';

describe('set password by link input', () => {
  const token = 'token-from-email';

  it('reports the length violation only once for a short password', () => {
    const result = setPasswordByLinkSchema.safeParse({
      token,
      password: '12345',
    });
    expect(result.error?.issues.map(({ path }) => path)).toEqual([
      ['password'],
    ]);
  });

  it.each(['12345', '🏋🏋🏋🏋🏋', '', null, undefined])(
    'rejects a missing or short password (%s)',
    (password) => {
      expect(
        setPasswordByLinkSchema.safeParse({ token, password }).success,
      ).toBe(false);
    },
  );

  it.each(['123456', '  abc ', '🏋🏋🏋🏋🏋🏋'])(
    'accepts six characters and preserves the exact password',
    (password) => {
      expect(setPasswordByLinkSchema.parse({ token, password })).toEqual({
        token,
        password,
      });
    },
  );

  it.each(['', null, undefined])('requires a link token', (missingToken) => {
    expect(
      setPasswordByLinkSchema.safeParse({
        token: missingToken,
        password: '123456',
      }).success,
    ).toBe(false);
  });
});
