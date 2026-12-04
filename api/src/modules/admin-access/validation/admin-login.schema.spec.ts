import { describe, expect, it } from 'vitest';
import { adminLoginSchema } from './admin-login.schema.js';

describe('admin login', () => {
  it('trims the login and retains password spaces', () => {
    expect(
      adminLoginSchema.parse({ login: '  catalog ', password: ' pass ' }),
    ).toEqual({
      login: 'catalog',
      password: ' pass ',
    });
  });

  it.each([
    { login: ' ', password: 'valid' },
    { login: 'catalog', password: '' },
  ])('requires both credentials', (body) => {
    expect(adminLoginSchema.safeParse(body).success).toBe(false);
  });
});
