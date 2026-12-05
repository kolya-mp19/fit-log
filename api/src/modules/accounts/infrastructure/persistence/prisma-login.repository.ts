import type { PrismaService } from '../../../database/prisma.service.js';
import type { LoginRepository, LoginCredentials } from '../../application/ports/login.js';
import type { LoginAttemptState, LoginDecision, AttemptOutcome } from '../../domain/login-attempt.js';

export class PrismaLoginRepository implements LoginRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findConfirmedCredentials(email: string): Promise<LoginCredentials | null> {
    const account = await this.prisma.account.findFirst({
      where: { normalizedEmail: email, emailConfirmedAt: { not: null } },
      select: {
        id: true,
        normalizedEmail: true,
        passwordHash: true,
      },
    });

    if (!account?.passwordHash) {
      return null;
    }

    return {
      id: account.id,
      email: account.normalizedEmail,
      passwordHash: account.passwordHash,
    };
  }

  recordAttempt(credentials: LoginCredentials, decide: (current: LoginAttemptState) => LoginDecision): Promise<AttemptOutcome> {
    return this.prisma.$transaction(async (tx) => {
      // Lock the verified credentials while counting attempts toward the login limit.
      const verified = await tx.account.updateMany({
        where: { id: credentials.id, passwordHash: credentials.passwordHash },
        data: { passwordHash: credentials.passwordHash },
      });

      if (!verified.count) {
        return 'invalid';
      }

      const current = await tx.loginAttemptState.findUnique({
        where: { accountId: credentials.id },
      });

      if (!current) {
        return 'invalid';
      }

      const { outcome, nextState } = decide(current);

      if (nextState) {
        await tx.loginAttemptState.update({
          where: { accountId: credentials.id },
          data: nextState,
        });
      }

      return outcome;
    });
  }
}
