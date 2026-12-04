export type PasswordLinkPurpose = 'REGISTRATION' | 'PASSWORD_RESET';

export interface PasswordByLinkRepository {
  hasActiveLink(
    tokenHash: string,
    purpose: PasswordLinkPurpose,
  ): Promise<boolean>;
  withPasswordTransaction<T>(
    work: (accounts: PasswordTransaction) => Promise<T>,
  ): Promise<T>;
}

export interface PasswordTransaction {
  consumeActiveLink(
    tokenHash: string,
    purpose: PasswordLinkPurpose,
  ): Promise<{ accountId: number; usedAt: Date } | null>;
  confirmRegistration(
    accountId: number,
    passwordHash: string,
    confirmedAt: Date,
  ): Promise<void>;
  resetPassword(accountId: number, passwordHash: string): Promise<void>;
}
