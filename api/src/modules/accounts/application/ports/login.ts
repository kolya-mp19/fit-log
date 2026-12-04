import type {
  AttemptOutcome,
  LoginAttemptState,
  LoginDecision,
} from '../../domain/login-attempt.js';

export interface AthleteIdentity {
  id: number;
  email: string;
}

export interface SessionAthlete extends AthleteIdentity {
  passwordVersion: number;
}

export interface LoginCredentials extends SessionAthlete {
  passwordHash: string;
}

export interface SessionAccountRepository {
  findPasswordVersion(accountId: number): Promise<number | null>;
}

export interface LoginRepository {
  findConfirmedCredentials(email: string): Promise<LoginCredentials | null>;
  recordAttempt(
    credentials: LoginCredentials,
    decide: (current: LoginAttemptState) => LoginDecision,
  ): Promise<AttemptOutcome>;
}
