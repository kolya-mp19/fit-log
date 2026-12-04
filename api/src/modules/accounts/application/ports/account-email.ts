export interface EmailLink {
  tokenHash: string;
  expiresAt: Date;
}

export type AccountEmailAction = 'register' | 'resend' | 'password-reset';

export interface EmailLinkRepository {
  issueEmailLink(
    email: string,
    link: EmailLink,
    action: AccountEmailAction,
  ): Promise<boolean>;
}
