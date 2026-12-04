import type { PrismaService } from '../../../database/prisma.service.js';
import { lockAccount } from './lock-account.js';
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
      // Argon2 ran before this transaction, so the password may have changed.
      const account = await lockAccount(tx, {
        id: credentials.id,
        passwordHash: credentials.passwordHash,
        emailConfirmedAt: { not: null },
      });
      if (!account) return 'invalid';
      const current = await tx.loginAttemptState.findUnique({
        where: { accountId: account.id },
      });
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
