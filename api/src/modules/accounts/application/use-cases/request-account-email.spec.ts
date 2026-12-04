import { describe, expect, it, vi } from 'vitest';
import type { EmailLinkRepository } from '../ports/account-email.js';
import type { AccountMail } from '../../../mail/mail.module.js';
import { RequestAccountEmail } from './request-account-email.js';

function setup() {
  const saveLink = vi
    .fn<EmailLinkRepository['issueEmailLink']>()
    .mockResolvedValue(true);
  const sendMail = vi
    .fn<AccountMail['sendAccountEmail']>()
    .mockResolvedValue(undefined);
  const request = new RequestAccountEmail(
    { issueEmailLink: saveLink },
    { sendAccountEmail: sendMail },
    () => ({ token: 'code-in-email', tokenHash: 'stored-digest' }),
    () => new Date('2026-03-28T15:40:00Z'),
  );
  return { request, saveLink, sendMail };
}

describe('RequestAccountEmail', () => {
  const email = 'a.lex@example.com';

  it('issues a separate reset link for 30 minutes and emails the original token', async () => {
    const { request, saveLink, sendMail } = setup();
    await request.execute(email, 'password-reset');
    expect(saveLink).toHaveBeenCalledWith(
      email,
      {
        tokenHash: 'stored-digest',
        expiresAt: new Date('2026-03-28T16:10:00Z'),
      },
      'password-reset',
    );
    expect(sendMail).toHaveBeenCalledWith(
      email,
      'code-in-email',
      'password-reset',
    );
  });

  it('resends a registration link only when an unconfirmed account already exists', async () => {
    const { request, saveLink, sendMail } = setup();
    const pendingEmail = 'pending@example.com';
    saveLink.mockImplementation(
      async (address, _link, action) =>
        action !== 'resend' || address === pendingEmail,
    );
    await expect(request.execute(email, 'resend')).resolves.toBeUndefined();
    await expect(
      request.execute(pendingEmail, 'resend'),
    ).resolves.toBeUndefined();
    expect(sendMail.mock.calls).toEqual([
      [pendingEmail, 'code-in-email', 'registration'],
    ]);
  });

  it('stores the digest for 24 hours and sends the original token to the athlete', async () => {
    const { request, saveLink, sendMail } = setup();
    await request.execute(email, 'register');
    expect(saveLink).toHaveBeenCalledWith(
      email,
      {
        tokenHash: 'stored-digest',
        expiresAt: new Date('2026-03-29T15:40:00Z'),
      },
      'register',
    );
    expect(sendMail).toHaveBeenCalledWith(
      email,
      'code-in-email',
      'registration',
    );
  });

  it.each(['register', 'password-reset'] as const)(
    'returns the same empty result for an ineligible account (%s)',
    async (action) => {
      const { request, saveLink, sendMail } = setup();
      saveLink.mockResolvedValue(false);
      await expect(request.execute(email, action)).resolves.toBeUndefined();
      expect(sendMail).not.toHaveBeenCalled();
    },
  );

  it('does not send a token when saving its digest fails', async () => {
    const { request, saveLink, sendMail } = setup();
    const error = new Error('registration transaction failed');
    saveLink.mockRejectedValue(error);
    await expect(request.execute(email, 'register')).rejects.toBe(error);
    expect(sendMail).not.toHaveBeenCalled();
  });

  it('reports a delivery failure so the athlete can request another email', async () => {
    const { request, sendMail } = setup();
    const error = new Error('mail delivery failed');
    sendMail.mockRejectedValue(error);
    await expect(request.execute(email, 'register')).rejects.toBe(error);
  });
});
