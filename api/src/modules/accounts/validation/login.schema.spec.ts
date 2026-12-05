import { expect, it } from 'vitest';
import { loginSchema } from './login.schema.js';

it('uses the registration email normalization and preserves the exact password', () => {
  expect(loginSchema.parse({ email: ' A.B+gym@Example.org ', password: ' 1 ' })).toEqual({
    email: 'a.b@example.org',
    password: ' 1 ',
  });
});
it.each([
  { email: 'bad', password: '123456' },
  { email: 'a@b.co', password: '' },
  { email: 'a@b.co', password: null },
])('rejects invalid credentials input %o', (input) => {
  expect(loginSchema.safeParse(input).success).toBe(false);
});
