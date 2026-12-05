import { apiClient } from './client';

export async function getApiHealth() {
  const { data, response } = await apiClient.GET('/api/health', {
    cache: 'no-store',
  });

  if (data?.status !== 'ok') {
    throw new Error(`Health check failed (HTTP ${response.status})`);
  }

  return data;
}
