import type {
  PasswordByLinkRepository,
  PasswordLinkPurpose,
} from '../ports/password-by-link.js';

export class SetPasswordByLink {
  constructor(
    private readonly repository: PasswordByLinkRepository,
    private readonly hashToken: (token: string) => string,
    private readonly hashPassword: (password: string) => Promise<string>,
  ) {}

  async execute(
    token: string,
    password: string,
    purpose: PasswordLinkPurpose,
  ): Promise<boolean> {
    const tokenHash = this.hashToken(token);
    if (!(await this.repository.hasActiveLink(tokenHash, purpose))) {
      return false;
    }
    const passwordHash = await this.hashPassword(password);
    return this.repository.withPasswordTransaction(async (accounts) => {
      const link = await accounts.consumeActiveLink(tokenHash, purpose);
      if (!link) return false;
      if (purpose === 'PASSWORD_RESET') {
        await accounts.resetPassword(link.accountId, passwordHash);
      } else {
        await accounts.confirmRegistration(
          link.accountId,
          passwordHash,
          link.usedAt,
        );
      }
      return true;
    });
  }
}
