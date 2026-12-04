export interface RegistrationLink {
  tokenHash: string;
  expiresAt: Date;
}

export type RegistrationAction = 'register' | 'resend';

export interface RegistrationRepository {
  saveLinkForUnconfirmedAccount(
    email: string,
    link: RegistrationLink,
    action: RegistrationAction,
  ): Promise<boolean>;
}

export interface RegistrationMailer {
  sendRegistrationEmail(email: string, token: string): Promise<void>;
}
