import { apiClient } from '../../../api/client';

export async function requestRegistrationEmail(
  email: string,
  action: 'register' | 'resend',
) {
  const endpoint =
    action === 'resend'
      ? '/api/auth/resend-confirmation'
      : '/api/auth/register';
  const { response, error } = await apiClient.POST(endpoint, {
    body: { email },
  });
  if (response.status === 204) return 'accepted';
  if (error?.code === 'VALIDATION_ERROR') return 'invalid-email';
  throw new Error('Failed to request registration email');
}
