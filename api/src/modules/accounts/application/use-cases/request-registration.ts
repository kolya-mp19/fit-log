import type {
  RegistrationAction,
  RegistrationMailer,
  RegistrationRepository,
} from '../ports/registration.js';

const registrationLinkLifetimeMs = 24 * 60 * 60 * 1000;

export class RequestRegistration {
  constructor(
    private readonly repository: RegistrationRepository,
    private readonly mailer: RegistrationMailer,
    private readonly createToken: () => { token: string; tokenHash: string },
    private readonly now: () => Date,
  ) {}

  async execute(email: string, action: RegistrationAction): Promise<void> {
    const { token, tokenHash } = this.createToken();
    const expiresAt = new Date(
      this.now().getTime() + registrationLinkLifetimeMs,
    );
    const linkIssued = await this.repository.saveLinkForUnconfirmedAccount(
      email,
      { tokenHash, expiresAt },
      action,
    );
    if (linkIssued) {
      await this.mailer.sendRegistrationEmail(email, token);
    }
  }
}
