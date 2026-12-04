import type { RegistrationConfirmationRepository } from '../ports/registration-confirmation.js';

export class ConfirmRegistration {
  constructor(
    private readonly repository: RegistrationConfirmationRepository,
    private readonly hashToken: (token: string) => string,
    private readonly hashPassword: (password: string) => Promise<string>,
  ) {}

  async execute(token: string, password: string): Promise<boolean> {
    const tokenHash = this.hashToken(token);
    if (!(await this.repository.hasActiveRegistrationLink(tokenHash))) {
      return false;
    }
    const passwordHash = await this.hashPassword(password);
    return this.repository.confirmWithActiveLink(tokenHash, passwordHash);
  }
}
