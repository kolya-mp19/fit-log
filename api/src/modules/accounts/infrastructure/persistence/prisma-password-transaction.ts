import type { Prisma } from '../../../../generated/prisma/client.js';
import type {
  PasswordLinkPurpose,
  PasswordTransaction,
} from '../../application/ports/password-by-link.js';
import { lockAccount } from './lock-account.js';

export class PrismaPasswordTransaction implements PasswordTransaction {
  constructor(private readonly tx: Prisma.TransactionClient) {}

  async consumeActiveLink(tokenHash: string, purpose: PasswordLinkPurpose) {
    const link = await this.tx.emailLink.findUnique({
      where: { tokenHash, purpose },
      select: { accountId: true },
    });
    if (!link) return null;
    const isReset = purpose === 'PASSWORD_RESET';
    const account = await lockAccount(this.tx, {
      id: link.accountId,
      emailConfirmedAt: isReset ? { not: null } : null,
    });
    if (!account) return null;

    // The link may have expired or been replaced while waiting for the account.
    const usedAt = new Date();
    const usedLinks = await this.tx.emailLink.updateMany({
      where: {
        accountId: account.id,
        purpose,
        tokenHash,
        usedAt: null,
        expiresAt: { gt: usedAt },
      },
      data: { usedAt },
    });
    if (usedLinks.count === 0) return null;
    return { accountId: account.id, usedAt };
  }

  async confirmRegistration(
    accountId: number,
    passwordHash: string,
    confirmedAt: Date,
  ) {
    await this.tx.account.update({
      where: { id: accountId },
      data: { passwordHash, emailConfirmedAt: confirmedAt },
    });
  }

  async resetPassword(accountId: number, passwordHash: string) {
    await this.tx.account.update({
      where: { id: accountId },
      data: { passwordHash, passwordVersion: { increment: 1 } },
    });
  }
}
