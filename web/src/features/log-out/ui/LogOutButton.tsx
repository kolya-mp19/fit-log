import { useState } from 'react';
import { Button, useErrorToast } from '../../../shared/ui-kit';
import { logOut } from '../api/log-out';

export function LogOutButton() {
  const [pending, setPending] = useState(false);
  const showError = useErrorToast();

  async function handleLogOut() {
    if (pending) return;
    setPending(true);
    try {
      await logOut();
      window.location.replace('/login');
    } catch {
      setPending(false);
      showError('Не удалось выйти. Повторите попытку.');
    }
  }

  return (
    <Button
      onClick={() => void handleLogOut()}
      loading={pending}
      disabled={pending}
    >
      Выйти
    </Button>
  );
}
