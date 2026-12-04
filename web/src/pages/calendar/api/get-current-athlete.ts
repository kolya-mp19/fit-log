import { apiClient } from '../../../api/client';

export async function getCurrentAthlete(signal: AbortSignal) {
  const { data, response } = await apiClient.GET('/api/auth/me', {
    signal,
    cache: 'no-store',
  });
  if (response.status === 401) return null;
  if (!data) throw new Error('Failed to load the current athlete');
  return data;
}
