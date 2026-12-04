export type AccountMailPurpose = 'registration' | 'password-reset';

export abstract class AccountMail {
  abstract sendAccountEmail(
    email: string,
    token: string,
    purpose: AccountMailPurpose,
  ): Promise<void>;
}
