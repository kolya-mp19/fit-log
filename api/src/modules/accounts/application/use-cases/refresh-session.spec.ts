import { describe, expect, it, vi } from 'vitest';
import type { AthleteSession } from '../ports/athlete-session.js';
import { RefreshSession } from './refresh-session.js';

const athlete = { id: 8, email: 'athlete@example.org', passwordVersion: 2 };
const expiresAt = Date.UTC(2026, 0, 2) / 1000;

function setup() {
  const session: Pick<AthleteSession, 'readRefresh' | 'issue'> = {
    async readRefresh(token) {
      return token === 'refresh' ? { athlete, expiresAt } : null;
    },
    async issue(_athlete, lifetime) {
      return {
        access: {
          value: 'access',
          expires: new Date(lifetime.accessExpiresAt * 1000),
        },
        refresh: {
          value: 'refresh',
          expires: new Date(lifetime.refreshExpiresAt * 1000),
        },
      };
    },
  };
  const now = vi.fn(() => new Date('2026-01-01T23:59:00Z'));
  const findPasswordVersion = vi.fn(
    async (accountId: number): Promise<number | null> =>
      accountId === athlete.id ? athlete.passwordVersion : null,
  );
  return {
    refresh: new RefreshSession({ findPasswordVersion }, session, now),
    findPasswordVersion,
    now,
  };
}

describe('refreshing an athlete session', () => {
  it('lets both tabs renew with the same cookie up to the original deadline', async () => {
    const { refresh } = setup();
    const results = await Promise.all([
      refresh.execute('refresh'),
      refresh.execute('refresh'),
    ]);
    for (const tokens of results) {
      expect(tokens?.access.expires).toEqual(new Date('2026-01-02T00:00:00Z'));
      expect(tokens?.refresh.expires).toEqual(new Date('2026-01-02T00:00:00Z'));
    }
  });

  it.each([3, null])(
    'rejects credentials that no longer belong to the current account (version %s)',
    async (version) => {
      const { refresh, findPasswordVersion } = setup();
      findPasswordVersion.mockResolvedValue(version);
      await expect(refresh.execute('refresh')).resolves.toBeNull();
    },
  );

  it('rejects the request when the deadline is reached during verification', async () => {
    const { refresh, now } = setup();
    now.mockReturnValue(new Date('2026-01-02T00:00:00Z'));
    await expect(refresh.execute('refresh')).resolves.toBeNull();
  });

  it('rejects a token that fails refresh verification', async () => {
    await expect(setup().refresh.execute('invalid')).resolves.toBeNull();
  });
});
