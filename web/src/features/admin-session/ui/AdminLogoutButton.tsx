import { useState } from 'react';
import { apiClient } from '../../../api/client';
import { Button, useErrorToast } from '../../../shared/ui-kit';

export function AdminLogoutButton({ onLoggedOut }: { onLoggedOut: () => void }) {
  const [pending, setPending] = useState(false);
  const showError = useErrorToast();

  async function logOut() {
    if (pending) {
      return;
    }

    setPending(true);

    try {
      const { response } = await apiClient.POST('/api/admin/logout');

      if (response.ok || response.status === 401) {
        onLoggedOut();
      } else {
        throw new Error('Admin logout failed');
      }
    } catch {
      showError('Не удалось выйти. Повторите попытку.');
    } finally {
      setPending(false);
    }
  }

  return (
    <Button onClick={logOut} loading={pending}>
      Выйти
    </Button>
  );
}
