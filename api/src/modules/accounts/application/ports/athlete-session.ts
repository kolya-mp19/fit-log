import type { AthleteIdentity } from './login.js';

interface SignedToken {
  value: string;
  expires: Date;
}
export interface AthleteTokens {
  access: SignedToken;
  refresh: SignedToken;
}
export abstract class AthleteSession {
  abstract issue(identity: AthleteIdentity): Promise<AthleteTokens>;
  abstract readAccess(token: string): Promise<AthleteIdentity | null>;
}
