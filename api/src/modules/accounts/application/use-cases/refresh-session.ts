import { calculateSessionLifetime } from '../../domain/session-lifetime.js';
import type { AthleteSession } from '../ports/athlete-session.js';
import type { SessionAccountRepository } from '../ports/login.js';

export class RefreshSession {
  constructor(
    private readonly accounts: SessionAccountRepository,
    private readonly session: Pick<AthleteSession, 'readRefresh' | 'issue'>,
    private readonly now: () => Date,
  ) {}

  async execute(token: string) {
    const claims = await this.session.readRefresh(token);
    if (!claims) return null;
    const version = await this.accounts.findPasswordVersion(claims.athlete.id);
    if (version !== claims.athlete.passwordVersion) return null;
    const lifetime = calculateSessionLifetime(this.now(), claims.expiresAt);
    if (lifetime.issuedAt >= lifetime.refreshExpiresAt) return null;
    return this.session.issue(claims.athlete, lifetime);
  }
}
