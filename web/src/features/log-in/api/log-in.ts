import { apiClient } from '../../../api/client';
import { notifySessionChanged } from '../../../api/session-changes';

export async function logIn(email: string, password: string) {
  const { response, error } = await apiClient.POST('/api/auth/login', {
    body: { email, password },
  });
  if (response.status === 204) {
    notifySessionChanged();
    return 'accepted';
  }
  if (error?.code === 'ACCOUNT_LOCKED') return 'locked';
  if (error?.code === 'UNAUTHORIZED') return 'invalid';
  if (error?.code === 'VALIDATION_ERROR') {
    if (error.fieldErrors.some(({ path }) => path[0] === 'email'))
      return 'invalid-email';
    if (error.fieldErrors.some(({ path }) => path[0] === 'password'))
      return 'invalid-password';
  }
  throw new Error('Failed to log in');
}
