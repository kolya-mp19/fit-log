import { describe, expect, it, vi } from 'vitest';
import type { LoginRepository } from '../ports/login.js';
import type { LoginAttemptState } from '../../domain/login-attempt.js';
import { LogIn } from './log-in.js';

function setup() {
  let time = Date.UTC(2026, 0, 1);
  let attempts: LoginAttemptState = {
    failedLoginCount: 0,
    failedLoginWindowStartedAt: null,
    lockedAt: null,
  };
  const credentials = {
    id: 1,
    email: 'athlete@example.org',
    passwordHash: 'stored-hash',
  };

  const repository: LoginRepository = {
    async findConfirmedCredentials(email) {
      return email === credentials.email ? credentials : null;
    },
    async recordAttempt(_account, decide) {
      const decision = decide(attempts);

      if (decision.nextState) {
        attempts = decision.nextState;
      }

      return decision.outcome;
    },
  };

  const tokens = {
    access: { value: 'access', expires: new Date(time + 900_000) },
    refresh: { value: 'refresh', expires: new Date(time + 86_400_000) },
  };
  const issue = vi.fn(async () => tokens);
  const login = new LogIn(
    repository,
    async (hash, password) => hash === credentials.passwordHash && password === 'correct',
    () => new Date(time),
    { issue },
  );

  return {
    issue,
    tokens,
    attempt: (password: string, email = credentials.email) => login.execute(email, password),
    advance: (minutes: number) => {
      time += minutes * 60_000;
    },
  };
}

describe('athlete login', () => {
  it('issues a session only for the confirmed athlete with the correct password', async () => {
    const { attempt, issue, tokens } = setup();

    await expect(attempt('correct', 'unknown@example.org')).resolves.toBe('invalid');
    await expect(attempt('other')).resolves.toBe('invalid');
    expect(issue).not.toHaveBeenCalled();

    await expect(attempt('correct')).resolves.toEqual(tokens);
    expect(issue).toHaveBeenCalledWith(
      { id: 1, email: 'athlete@example.org' },
      {
        issuedAt: Date.UTC(2026, 0, 1) / 1000,
        accessExpiresAt: Date.UTC(2026, 0, 1, 0, 15) / 1000,
        refreshExpiresAt: Date.UTC(2026, 0, 2) / 1000,
      },
    );
  });

  it('locks on the fifth failure within the first window and stays locked', async () => {
    const { attempt, advance, issue } = setup();

    await expect(attempt('wrong')).resolves.toBe('invalid');
    advance(10);
    for (let i = 0; i < 3; i++) {
      await expect(attempt('wrong')).resolves.toBe('invalid');
    }
    await expect(attempt('wrong')).resolves.toBe('locked');

    advance(24 * 60);
    await expect(attempt('correct')).resolves.toBe('locked');
    expect(issue).not.toHaveBeenCalled();
  });

  it('starts a new window exactly 15 minutes after the first error', async () => {
    const { attempt, advance, tokens } = setup();

    await attempt('wrong');
    advance(14);
    for (let i = 0; i < 3; i++) {
      await attempt('wrong');
    }

    advance(1);
    await expect(attempt('wrong')).resolves.toBe('invalid');
    await expect(attempt('correct')).resolves.toEqual(tokens);
  });

  it('clears earlier failures after a successful login', async () => {
    const { attempt, tokens } = setup();

    for (let i = 0; i < 4; i++) {
      await attempt('wrong');
    }
    await expect(attempt('correct')).resolves.toEqual(tokens);

    for (let i = 0; i < 4; i++) {
      await expect(attempt('wrong')).resolves.toBe('invalid');
    }
    await expect(attempt('wrong')).resolves.toBe('locked');
  });
});
