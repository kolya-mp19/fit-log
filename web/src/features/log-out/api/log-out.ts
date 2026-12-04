import { apiClient, updateSessionCookies } from '../../../api/client';
import { notifySessionChanged } from '../../../api/session-changes';

export async function logOut() {
  const { response } = await updateSessionCookies(() =>
    apiClient.POST('/api/auth/logout'),
  );
  if (response.status !== 204) throw new Error('Failed to log out');
  notifySessionChanged();
}
