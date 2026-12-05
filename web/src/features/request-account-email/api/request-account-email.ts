import { apiClient } from '../../../api/client';

const endpoints = {
  register: '/api/auth/register',
  resend: '/api/auth/resend-confirmation',
  'password-reset': '/api/auth/forgot-password',
} as const;

export async function requestAccountEmail(email: string, action: keyof typeof endpoints) {
  const { response, error } = await apiClient.POST(endpoints[action], {
    body: { email },
  });

  if (response.status === 204) {
    return 'accepted';
  }

  if (error?.code === 'VALIDATION_ERROR' && error.fieldErrors.some(({ path }) => path[0] === 'email')) {
    return 'invalid-email';
  }

  throw new Error('Failed to request account email');
}
