import { describe, expect, it } from 'vitest';
import { accountEmailSchema } from './account-email.schema.js';

describe('account email', () => {
  it('uses the same address for tagged or mixed-case spellings and preserves dots', () => {
    expect(
      accountEmailSchema.parse({ email: '  A.Lex+Gym@Example.com  ' }),
    ).toEqual({
      email: 'a.lex@example.com',
    });
  });

  it.each([
    {},
    { email: null },
    { email: '' },
    { email: 'alex' },
    { email: 'alex+bad tag@example.com' },
    { email: '+tag@example.com' },
    { email: 'alex.+tag@example.com' },
  ])(
    'rejects invalid addresses before and after removing the tag: %j',
    (body) => {
      expect(accountEmailSchema.safeParse(body).success).toBe(false);
    },
  );
});
