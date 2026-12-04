export interface RegistrationConfirmationRepository {
  hasActiveRegistrationLink(tokenHash: string): Promise<boolean>;
  confirmWithActiveLink(
    tokenHash: string,
    passwordHash: string,
  ): Promise<boolean>;
}
