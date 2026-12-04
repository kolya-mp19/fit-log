import { useState } from 'react';
import { Button } from '../../../shared/ui-kit';
import { logOut } from '../api/log-out';
import styles from './LogOutButton.module.css';

export function LogOutButton() {
  const [status, setStatus] = useState<'idle' | 'pending' | 'error'>('idle');
  const pending = status === 'pending';

  async function handleLogOut() {
    if (pending) return;
    setStatus('pending');
    try {
      await logOut();
      window.location.replace('/login');
    } catch {
      setStatus('error');
    }
  }

  return (
    <div className={styles.action}>
      <Button
        onClick={() => void handleLogOut()}
        loading={pending}
        disabled={pending}
      >
        Выйти
      </Button>
      {status === 'error' && (
        <p role="alert" className={styles.error}>
          Не удалось выйти. Повторите попытку.
        </p>
      )}
    </div>
  );
}
