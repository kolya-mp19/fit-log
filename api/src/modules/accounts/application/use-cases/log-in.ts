import type { LoginRepository } from '../ports/login.js';
import type {
  AthleteSession,
  AthleteTokens,
} from '../ports/athlete-session.js';
import { assessLoginAttempt } from '../../domain/login-attempt.js';
import { calculateSessionLifetime } from '../../domain/session-lifetime.js';

export class LogIn {
  constructor(
    private readonly repository: LoginRepository,
    private readonly verifyPassword: (
      hash: string | null,
      password: string,
    ) => Promise<boolean>,
    private readonly now: () => Date,
    private readonly session: Pick<AthleteSession, 'issue'>,
  ) {}

  async execute(
    email: string,
    password: string,
  ): Promise<AthleteTokens | 'invalid' | 'locked'> {
    const credentials = await this.repository.findConfirmedCredentials(email);
    const matches = await this.verifyPassword(
      credentials?.passwordHash ?? null,
      password,
    );
    if (!credentials) return 'invalid';
    const outcome = await this.repository.recordAttempt(
      credentials,
      (current) => assessLoginAttempt(current, matches, this.now()),
    );
    if (outcome !== 'accepted') return outcome;
    const { id, email: confirmedEmail, passwordVersion } = credentials;
    return this.session.issue(
      { id, email: confirmedEmail, passwordVersion },
      calculateSessionLifetime(this.now()),
    );
  }
}
