import { calculateSessionLifetime } from '../../domain/session-lifetime.js';
import type { AthleteSession } from '../ports/athlete-session.js';

export class RefreshSession {
  constructor(
    private readonly session: Pick<AthleteSession, 'readRefresh' | 'issue'>,
    private readonly now: () => Date,
  ) {}

  async execute(token: string) {
    const claims = await this.session.readRefresh(token);

    if (!claims) {
      return null;
    }

    const lifetime = calculateSessionLifetime(this.now(), claims.expiresAt);

    if (lifetime.issuedAt >= lifetime.refreshExpiresAt) {
      return null;
    }

    return this.session.issue(claims.athlete, lifetime);
  }
}
