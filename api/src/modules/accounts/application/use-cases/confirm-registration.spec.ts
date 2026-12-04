import { describe, expect, it, vi } from 'vitest';
import { ConfirmRegistration } from './confirm-registration.js';

function setup() {
  const repository = {
    hasActiveRegistrationLink: vi.fn(
      async (digest: string) => digest === 'link-digest',
    ),
    confirmWithActiveLink: vi.fn(async () => true),
  };
  const hashPassword = vi.fn(async () => 'salted-password-hash');
  const confirmation = new ConfirmRegistration(
    repository,
    (token) => (token === 'from-email' ? 'link-digest' : 'unknown'),
    hashPassword,
  );
  return { confirmation, repository, hashPassword };
}

describe('ConfirmRegistration', () => {
  it('rejects an inactive link before hashing or saving a password', async () => {
    const { confirmation, repository, hashPassword } = setup();
    await expect(confirmation.execute('old-link', '123456')).resolves.toBe(
      false,
    );
    expect(hashPassword).not.toHaveBeenCalled();
    expect(repository.confirmWithActiveLink).not.toHaveBeenCalled();
  });

  it('rejects a link invalidated while the password was being hashed', async () => {
    const { confirmation, repository } = setup();
    repository.confirmWithActiveLink.mockResolvedValue(false);
    await expect(confirmation.execute('from-email', '123456')).resolves.toBe(
      false,
    );
  });

  it('propagates a storage failure so the caller can retry', async () => {
    const { confirmation, repository } = setup();
    const failure = new Error('transaction failed');
    repository.confirmWithActiveLink.mockRejectedValue(failure);
    await expect(confirmation.execute('from-email', '123456')).rejects.toBe(
      failure,
    );
  });

  it('confirms the account and consumes its link with the password hash', async () => {
    const { confirmation, repository, hashPassword } = setup();
    await expect(confirmation.execute('from-email', '123456')).resolves.toBe(
      true,
    );
    expect(hashPassword).toHaveBeenCalledWith('123456');
    expect(repository.confirmWithActiveLink).toHaveBeenCalledWith(
      'link-digest',
      'salted-password-hash',
    );
  });
});
