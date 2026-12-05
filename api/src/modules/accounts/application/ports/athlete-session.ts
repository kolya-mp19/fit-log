import type { AthleteIdentity } from './login.js';
import type { SessionLifetime } from '../../domain/session-lifetime.js';

interface SignedToken {
  value: string;
  expires: Date;
}
export interface AthleteTokens {
  access: SignedToken;
  refresh: SignedToken;
}
export abstract class AthleteSession {
  abstract issue(
    athlete: AthleteIdentity,
    lifetime: SessionLifetime,
  ): Promise<AthleteTokens>;
  abstract readAccess(token: string): Promise<AthleteIdentity | null>;
  abstract readRefresh(
    token: string,
  ): Promise<{ athlete: AthleteIdentity; expiresAt: number } | null>;
}
