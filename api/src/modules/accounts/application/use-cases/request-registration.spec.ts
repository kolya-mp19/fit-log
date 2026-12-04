import { describe, expect, it, vi } from 'vitest';
import type {
  RegistrationRepository,
  RegistrationMailer,
} from '../ports/registration.js';
import { RequestRegistration } from './request-registration.js';

function setup() {
  const saveLink = vi
    .fn<RegistrationRepository['saveLinkForUnconfirmedAccount']>()
    .mockResolvedValue(true);
  const sendMail = vi
    .fn<RegistrationMailer['sendRegistrationEmail']>()
    .mockResolvedValue(undefined);
  const request = new RequestRegistration(
    { saveLinkForUnconfirmedAccount: saveLink },
    { sendRegistrationEmail: sendMail },
    () => ({ token: 'code-in-email', tokenHash: 'stored-digest' }),
    () => new Date('2026-03-28T15:40:00Z'),
  );
  return { request, saveLink, sendMail };
}

describe('RequestRegistration', () => {
  const email = 'a.lex@example.com';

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
    expect(sendMail.mock.calls).toEqual([[pendingEmail, 'code-in-email']]);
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
    expect(sendMail).toHaveBeenCalledWith(email, 'code-in-email');
  });

  it('returns the same empty result without emailing an already confirmed account', async () => {
    const { request, saveLink, sendMail } = setup();
    saveLink.mockResolvedValue(false);
    await expect(request.execute(email, 'register')).resolves.toBeUndefined();
    expect(sendMail).not.toHaveBeenCalled();
  });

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
