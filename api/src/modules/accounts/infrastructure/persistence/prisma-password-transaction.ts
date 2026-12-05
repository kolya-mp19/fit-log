import type { Prisma } from '../../../../generated/prisma/client.js';
import type {
  PasswordLinkPurpose,
  PasswordTransaction,
} from '../../application/ports/password-by-link.js';

export class PrismaPasswordTransaction implements PasswordTransaction {
  constructor(private readonly tx: Prisma.TransactionClient) {}

  async consumeActiveLink(tokenHash: string, purpose: PasswordLinkPurpose) {
    const usedAt = new Date();
    const [link] = await this.tx.emailLink.updateManyAndReturn({
      where: {
        account: {
          emailConfirmedAt: purpose === 'PASSWORD_RESET' ? { not: null } : null,
        },
        purpose,
        tokenHash,
        usedAt: null,
        expiresAt: { gt: usedAt },
      },
      data: { usedAt },
      select: { accountId: true },
    });
    return link ? { accountId: link.accountId, usedAt } : null;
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
      data: { passwordHash },
    });
  }
}
