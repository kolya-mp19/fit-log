import { describe, expect, it, vi } from 'vitest';
import { SetPasswordByLink } from './set-password-by-link.js';
import type {
  PasswordLinkPurpose,
  PasswordTransaction,
} from '../ports/password-by-link.js';

function setup(linkPurpose: PasswordLinkPurpose = 'REGISTRATION') {
  const link = { accountId: 7, usedAt: new Date('2026-01-01T00:00:00Z') };
  const transaction = {
    consumeActiveLink: vi.fn(
      async (digest: string, purpose: PasswordLinkPurpose) =>
        digest === 'link-digest' && purpose === linkPurpose ? link : null,
    ),
    confirmRegistration: vi.fn(async () => {}),
    resetPassword: vi.fn(async () => {}),
  };
  const repository = {
    hasActiveLink: vi.fn(
      async (digest: string, purpose: PasswordLinkPurpose) =>
        digest === 'link-digest' && purpose === linkPurpose,
    ),
    withPasswordTransaction: <T>(
      work: (accounts: PasswordTransaction) => Promise<T>,
    ) => work(transaction),
  };
  const hashPassword = vi.fn(async () => 'salted-password-hash');
  const setPassword = new SetPasswordByLink(
    repository,
    (token) => (token === 'from-email' ? 'link-digest' : 'unknown'),
    hashPassword,
  );
  return { setPassword, transaction, hashPassword, link };
}

describe('SetPasswordByLink', () => {
  it('rejects a registration link presented for password reset', async () => {
    const { setPassword } = setup();
    await expect(
      setPassword.execute('from-email', '123456', 'PASSWORD_RESET'),
    ).resolves.toBe(false);
  });

  it('rejects an inactive link before hashing or saving a password', async () => {
    const { setPassword, transaction, hashPassword } = setup();
    await expect(
      setPassword.execute('old-link', '123456', 'REGISTRATION'),
    ).resolves.toBe(false);
    expect(hashPassword).not.toHaveBeenCalled();
    expect(transaction.consumeActiveLink).not.toHaveBeenCalled();
  });

  it('rejects a link invalidated while the password was being hashed', async () => {
    const { setPassword, transaction } = setup();
    transaction.consumeActiveLink.mockResolvedValue(null);
    await expect(
      setPassword.execute('from-email', '123456', 'REGISTRATION'),
    ).resolves.toBe(false);
  });

  it('propagates a storage failure so the caller can retry', async () => {
    const { setPassword, transaction } = setup();
    const failure = new Error('transaction failed');
    transaction.confirmRegistration.mockRejectedValue(failure);
    await expect(
      setPassword.execute('from-email', '123456', 'REGISTRATION'),
    ).rejects.toBe(failure);
  });

  it('confirms the email when setting the initial password', async () => {
    const { setPassword, transaction, link } = setup();
    await expect(
      setPassword.execute('from-email', '123456', 'REGISTRATION'),
    ).resolves.toBe(true);
    expect(transaction.confirmRegistration).toHaveBeenCalledWith(
      link.accountId,
      'salted-password-hash',
      link.usedAt,
    );
    expect(transaction.resetPassword).not.toHaveBeenCalled();
  });

  it('resets the password of the account identified by the recovery link', async () => {
    const { setPassword, transaction, hashPassword, link } =
      setup('PASSWORD_RESET');
    await expect(
      setPassword.execute('from-email', '123456', 'PASSWORD_RESET'),
    ).resolves.toBe(true);
    expect(hashPassword).toHaveBeenCalledWith('123456');
    expect(transaction.resetPassword).toHaveBeenCalledWith(
      link.accountId,
      'salted-password-hash',
    );
    expect(transaction.confirmRegistration).not.toHaveBeenCalled();
  });
});
