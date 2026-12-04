import { describe, expect, it } from 'vitest';
import { calculateSessionLifetime } from './session-lifetime.js';

describe('athlete session lifetime', () => {
  it('grants 15 minutes of access and 24 hours to refresh from login', () => {
    expect(calculateSessionLifetime(new Date(10_750))).toEqual({
      issuedAt: 10,
      accessExpiresAt: 910,
      refreshExpiresAt: 86_410,
    });
  });

  it('caps access near the original deadline and preserves it on renewal', () => {
    expect(calculateSessionLifetime(new Date(86_390_000), 86_410)).toEqual({
      issuedAt: 86_390,
      accessExpiresAt: 86_410,
      refreshExpiresAt: 86_410,
    });
  });
});
