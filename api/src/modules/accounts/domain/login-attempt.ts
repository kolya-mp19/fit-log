export interface LoginAttemptState {
  failedLoginCount: number;
  failedLoginWindowStartedAt: Date | null;
  lockedAt: Date | null;
}

export type AttemptOutcome = 'accepted' | 'invalid' | 'locked';

export interface LoginDecision {
  outcome: AttemptOutcome;
  nextState?: LoginAttemptState;
}

const windowDurationMs = 15 * 60_000;
const failureLimit = 5;

export function assessLoginAttempt(current: LoginAttemptState, passwordMatches: boolean, now: Date): LoginDecision {
  if (current.lockedAt) {
    return { outcome: 'locked' };
  }

  if (passwordMatches) {
    return {
      outcome: 'accepted',
      nextState: {
        failedLoginCount: 0,
        failedLoginWindowStartedAt: null,
        lockedAt: null,
      },
    };
  }

  const startedAt = current.failedLoginWindowStartedAt;
  const inWindow = startedAt !== null && now.getTime() < startedAt.getTime() + windowDurationMs;
  const failedLoginCount = inWindow ? current.failedLoginCount + 1 : 1;
  const locked = failedLoginCount >= failureLimit;

  return {
    outcome: locked ? 'locked' : 'invalid',
    nextState: {
      failedLoginCount,
      failedLoginWindowStartedAt: inWindow ? startedAt : now,
      lockedAt: locked ? now : null,
    },
  };
}
