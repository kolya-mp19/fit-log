import { lockAccount } from './lock-account.js';
import type { RegistrationConfirmationRepository } from '../../application/ports/registration-confirmation.js';
import type { PrismaService } from '../../../database/prisma.service.js';
import type {
  AccountEmailAction,
  EmailLink,
  EmailLinkRepository,
} from '../../application/ports/account-email.js';

export class PrismaEmailLinkRepository
  implements EmailLinkRepository, RegistrationConfirmationRepository
{
  constructor(private readonly prisma: PrismaService) {}

  async hasActiveRegistrationLink(tokenHash: string): Promise<boolean> {
    const activeLink = await this.prisma.emailLink.findFirst({
      where: {
        tokenHash,
        purpose: 'REGISTRATION',
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
      select: { accountId: true },
    });
    return activeLink !== null;
  }

  async confirmWithActiveLink(
    tokenHash: string,
    passwordHash: string,
  ): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      const link = await tx.emailLink.findUnique({
        where: { tokenHash, purpose: 'REGISTRATION' },
        select: { accountId: true },
      });
      if (!link) return false;
      const account = await lockAccount(tx, {
        id: link.accountId,
        emailConfirmedAt: null,
      });
      if (!account) return false;

      // The link may have expired or been replaced while waiting for the account.
      const confirmedAt = new Date();
      const usedLinks = await tx.emailLink.updateMany({
        where: {
          accountId: account.id,
          purpose: 'REGISTRATION',
          tokenHash,
          usedAt: null,
          expiresAt: { gt: confirmedAt },
        },
        data: { usedAt: confirmedAt },
      });
      if (usedLinks.count === 0) return false;
      await tx.account.update({
        where: { id: account.id },
        data: { passwordHash, emailConfirmedAt: confirmedAt },
      });
      return true;
    });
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
      const account = await lockAccount(tx, {
        normalizedEmail: email,
        emailConfirmedAt: isReset ? { not: null } : null,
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
