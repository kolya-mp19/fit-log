import { useState, type FormEvent } from 'react';
import { Button, Input } from '../../../shared/ui-kit';
import { logIn } from '../api/log-in';
import styles from './LoginForm.module.css';

const errors = {
  invalid: 'Неверный email или пароль.',
  locked: 'Вход заблокирован. Для разблокировки обратитесь к администратору.',
  'invalid-input': 'Проверьте email и введите пароль.',
  'server-error': 'Не удалось выполнить вход. Повторите попытку.',
  'network-error':
    'Нет связи с сервером. Проверьте соединение и повторите попытку.',
};
export function LoginForm() {
  const [state, setState] = useState<'idle' | 'pending' | keyof typeof errors>(
    'idle',
  );
  const pending = state === 'pending';
  const error = state !== 'idle' && state !== 'pending' && errors[state];

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    const email = data.get('email');
    const password = data.get('password');
    if (typeof email !== 'string' || typeof password !== 'string') return;
    setState('pending');
    try {
      const result = await logIn(email.trim(), password);
      if (result === 'accepted') window.location.replace('/calendar');
      else setState(result);
    } catch {
      setState('network-error');
    }
  }

  return (
    <>
      <h1 id="account-heading">Вход в дневник</h1>
      <form
        className={styles.form}
        onSubmit={(event) => void submit(event)}
        onChange={() => {
          if (!pending) setState('idle');
        }}
        aria-describedby={error ? 'login-error' : undefined}
      >
        <div className={styles.field}>
          <label htmlFor="login-email">Email</label>
          <Input
            id="login-email"
            name="email"
            type="email"
            autoComplete="username"
            required
            readOnly={pending}
          />
        </div>
        <div className={styles.field}>
          <label htmlFor="login-password">Пароль</label>
          <Input.Password
            id="login-password"
            name="password"
            autoComplete="current-password"
            required
            readOnly={pending}
          />
        </div>
        {error && (
          <p className={styles.error} role="alert" id="login-error">
            {error}
          </p>
        )}
        <Button
          type="primary"
          htmlType="submit"
          block
          loading={pending}
          disabled={pending}
        >
          Войти
        </Button>
      </form>
      <Button type="link" href="/register">
        Зарегистрироваться
      </Button>
    </>
  );
}
