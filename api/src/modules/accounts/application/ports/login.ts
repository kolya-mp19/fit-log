import type {
  AttemptOutcome,
  LoginAttemptState,
  LoginDecision,
} from '../../domain/login-attempt.js';

export interface AthleteIdentity {
  id: number;
  email: string;
}

export interface LoginCredentials extends AthleteIdentity {
  passwordHash: string;
}

export interface LoginRepository {
  findConfirmedCredentials(email: string): Promise<LoginCredentials | null>;
  recordAttempt(
    credentials: LoginCredentials,
    decide: (current: LoginAttemptState) => LoginDecision,
  ): Promise<AttemptOutcome>;
}
