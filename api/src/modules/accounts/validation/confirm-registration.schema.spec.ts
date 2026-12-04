import { describe, expect, it } from 'vitest';
import { confirmRegistrationSchema } from './confirm-registration.schema.js';

describe('registration confirmation input', () => {
  const token = 'token-from-email';

  it('reports the length violation only once for a short password', () => {
    const result = confirmRegistrationSchema.safeParse({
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
        confirmRegistrationSchema.safeParse({ token, password }).success,
      ).toBe(false);
    },
  );

  it.each(['123456', '  abc ', '🏋🏋🏋🏋🏋🏋'])(
    'accepts six characters and preserves the exact password',
    (password) => {
      expect(confirmRegistrationSchema.parse({ token, password })).toEqual({
        token,
        password,
      });
    },
  );

  it.each(['', null, undefined])('requires a link token', (missingToken) => {
    expect(
      confirmRegistrationSchema.safeParse({
        token: missingToken,
        password: '123456',
      }).success,
    ).toBe(false);
  });
});
