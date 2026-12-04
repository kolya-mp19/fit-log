import type { PrismaService } from '../../../database/prisma.service.js';
import type {
  LoginRepository,
  SessionAccountRepository,
  LoginCredentials,
} from '../../application/ports/login.js';
import type {
  LoginAttemptState,
  LoginDecision,
  AttemptOutcome,
} from '../../domain/login-attempt.js';

export class PrismaLoginRepository
  implements LoginRepository, SessionAccountRepository
{
  constructor(private readonly prisma: PrismaService) {}

  async findPasswordVersion(accountId: number) {
    const account = await this.prisma.account.findFirst({
      where: {
        id: accountId,
        emailConfirmedAt: { not: null },
        passwordHash: { not: null },
      },
      select: { passwordVersion: true },
    });
    return account?.passwordVersion ?? null;
  }

  async findConfirmedCredentials(
    email: string,
  ): Promise<LoginCredentials | null> {
    const account = await this.prisma.account.findFirst({
      where: { normalizedEmail: email, emailConfirmedAt: { not: null } },
      select: {
        id: true,
        normalizedEmail: true,
        passwordHash: true,
        passwordVersion: true,
      },
    });
    if (!account?.passwordHash) return null;
    return {
      id: account.id,
      email: account.normalizedEmail,
      passwordVersion: account.passwordVersion,
      passwordHash: account.passwordHash,
    };
  }

  recordAttempt(
    credentials: LoginCredentials,
    decide: (current: LoginAttemptState) => LoginDecision,
  ): Promise<AttemptOutcome> {
    return this.prisma.$transaction(async (tx) => {
      // Argon2 runs outside the transaction. Recheck the credentials under the lock
      // so a changed password cannot authorize a login or consume an attempt.
      const [current] = await tx.$queryRaw<LoginAttemptState[]>`
        SELECT s."failedLoginCount", s."failedLoginWindowStartedAt", s."lockedAt"
        FROM "Account" a JOIN "LoginAttemptState" s ON s."accountId" = a.id
        WHERE a.id = ${credentials.id} AND a."passwordHash" = ${credentials.passwordHash}
          AND a."emailConfirmedAt" IS NOT NULL
        FOR UPDATE OF a, s
      `;
      if (!current) return 'invalid';
      const { outcome, nextState } = decide(current);
      if (nextState)
        await tx.loginAttemptState.update({
          where: { accountId: credentials.id },
          data: nextState,
        });
      return outcome;
    });
  }
}
