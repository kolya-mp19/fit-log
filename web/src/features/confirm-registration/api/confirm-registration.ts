import { apiClient } from '../../../api/client';

export async function confirmRegistration(token: string, password: string) {
  const { response, error } = await apiClient.POST('/api/auth/confirm-email', {
    body: { token, password },
  });
  if (response.status === 204) return 'confirmed';
  if (error?.code === 'INVALID_CONFIRMATION_LINK') return 'invalid-link';
  if (error?.code === 'VALIDATION_ERROR') {
    if (error.fieldErrors.some(({ path }) => path[0] === 'token'))
      return 'invalid-link';
    if (error.fieldErrors.some(({ path }) => path[0] === 'password'))
      return 'invalid-password';
  }
  throw new Error('Failed to confirm registration');
}
