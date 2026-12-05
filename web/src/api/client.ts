import createClient from 'openapi-fetch';
import type { paths } from './contract';

export const apiClient = createClient<paths>({ credentials: 'same-origin' });

// Продление и выход меняют одни cookies. Поздний ответ на продление может отменить выход.
export function updateSessionCookies<T>(request: () => Promise<T>): Promise<T> {
  if (!navigator.locks) {
    return request();
  }

  return navigator.locks.request('fit-log-session-cookies', request);
}

export async function requestWithSession<T extends { response: Response }>(
  request: () => Promise<T>,
  signal?: AbortSignal,
): Promise<T> {
  const result = await request();

  if (result.response.status !== 401) {
    return result;
  }

  const { response } = await updateSessionCookies(() => apiClient.POST('/api/auth/refresh', { signal }));

  if (response.status === 401) {
    return result;
  }

  if (!response.ok) {
    throw new Error('Failed to refresh the athlete session');
  }

  return request();
}
