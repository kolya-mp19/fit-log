import { PrismaPasswordTransaction } from './prisma-password-transaction.js';
import type {
  PasswordByLinkRepository,
  PasswordLinkPurpose,
  PasswordTransaction,
} from '../../application/ports/password-by-link.js';
import type { PrismaService } from '../../../database/prisma.service.js';
import type {
  AccountEmailAction,
  EmailLink,
  EmailLinkRepository,
} from '../../application/ports/account-email.js';

export class PrismaEmailLinkRepository
  implements EmailLinkRepository, PasswordByLinkRepository
{
  constructor(private readonly prisma: PrismaService) {}

  async hasActiveLink(
    tokenHash: string,
    purpose: PasswordLinkPurpose,
  ): Promise<boolean> {
    const activeLink = await this.prisma.emailLink.findFirst({
      where: {
        tokenHash,
        purpose,
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
      select: { accountId: true },
    });
    return activeLink !== null;
  }

  withPasswordTransaction<T>(
    work: (accounts: PasswordTransaction) => Promise<T>,
  ): Promise<T> {
    return this.prisma.$transaction((tx) =>
      work(new PrismaPasswordTransaction(tx)),
    );
  }

  async issueEmailLink(
    email: string,
    link: EmailLink,
    action: AccountEmailAction,
  ): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      if (action === 'register') {
        await tx.account.createMany({
          data: { normalizedEmail: email },
          skipDuplicates: true,
        });
      }
      const isReset = action === 'password-reset';
      const account = await tx.account.findUnique({
        where: {
          normalizedEmail: email,
          emailConfirmedAt: isReset ? { not: null } : null,
        },
        select: { id: true },
      });
      if (!account) return false;

      const accountId = account.id;
      if (!isReset) {
        await tx.loginAttemptState.createMany({
          data: { accountId },
          skipDuplicates: true,
        });
      }
      const purpose = isReset ? 'PASSWORD_RESET' : 'REGISTRATION';
      await tx.emailLink.upsert({
        where: { accountId_purpose: { accountId, purpose } },
        create: { accountId, purpose, ...link },
        update: { ...link, usedAt: null },
      });
      return true;
    });
  }
}
