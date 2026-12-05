import { apiClient } from '../../../api/client';

export type PasswordLinkPurpose = 'registration' | 'password-reset';

export async function setPasswordByLink(token: string, password: string, purpose: PasswordLinkPurpose) {
  const path = purpose === 'registration' ? '/api/auth/confirm-email' : '/api/auth/reset-password';
  const { response, error } = await apiClient.POST(path, {
    body: { token, password },
  });

  if (response.status === 204) {
    return 'saved';
  }

  if (error?.code === 'INVALID_CONFIRMATION_LINK' || error?.code === 'INVALID_RESET_LINK') {
    return 'invalid-link';
  }

  if (error?.code === 'VALIDATION_ERROR') {
    if (error.fieldErrors.some(({ path }) => path[0] === 'token')) {
      return 'invalid-link';
    }

    if (error.fieldErrors.some(({ path }) => path[0] === 'password')) {
      return 'invalid-password';
    }
  }

  throw new Error('Failed to save password');
}
