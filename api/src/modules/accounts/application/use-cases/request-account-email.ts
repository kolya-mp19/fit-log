import type {
  AccountEmailAction,
  EmailLinkRepository,
} from '../ports/account-email.js';
import type { AccountMail } from '../../../mail/mail.module.js';

const registrationLinkLifetimeMs = 24 * 60 * 60 * 1000;
const resetLinkLifetimeMs = 30 * 60 * 1000;

export class RequestAccountEmail {
  constructor(
    private readonly repository: EmailLinkRepository,
    private readonly mailer: AccountMail,
    private readonly createToken: () => { token: string; tokenHash: string },
    private readonly now: () => Date,
  ) {}

  async execute(email: string, action: AccountEmailAction): Promise<void> {
    const { token, tokenHash } = this.createToken();
    const isReset = action === 'password-reset';
    const lifetimeMs = isReset
      ? resetLinkLifetimeMs
      : registrationLinkLifetimeMs;
    const expiresAt = new Date(this.now().getTime() + lifetimeMs);
    const linkIssued = await this.repository.issueEmailLink(
      email,
      { tokenHash, expiresAt },
      action,
    );
    if (linkIssued) {
      await this.mailer.sendAccountEmail(
        email,
        token,
        isReset ? 'password-reset' : 'registration',
      );
    }
  }
}
