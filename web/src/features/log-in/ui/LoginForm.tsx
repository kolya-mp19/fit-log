import { useState, type FormEvent } from 'react';
import { Button, Input, useErrorToast } from '../../../shared/ui-kit';
import { logIn } from '../api/log-in';
import styles from './LoginForm.module.css';

const errors = {
  invalid: 'Неверный email или пароль.',
  locked: 'Вход заблокирован. Для разблокировки обратитесь к администратору.',
};
export function LoginForm() {
  const [state, setState] = useState<'idle' | 'pending' | 'invalid-email' | 'invalid-password'>('idle');
  const pending = state === 'pending';
  const invalidEmail = state === 'invalid-email';
  const invalidPassword = state === 'invalid-password';
  const showError = useErrorToast();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (pending) {
      return;
    }

    const data = new FormData(event.currentTarget);
    const email = data.get('email');
    const password = data.get('password');

    if (typeof email !== 'string' || typeof password !== 'string') {
      return;
    }

    setState('pending');

    try {
      const result = await logIn(email.trim(), password);

      if (result === 'accepted') {
        window.location.replace('/calendar');
      } else if (result === 'invalid-email' || result === 'invalid-password') {
        setState(result);
      } else {
        setState('idle');
        showError(errors[result]);
      }
    } catch {
      setState('idle');
      showError('Не удалось выполнить вход. Повторите попытку.');
    }
  }

  return (
    <>
      <h1 id="account-heading">Вход в дневник</h1>
      <form className={styles.form} onSubmit={(event) => void submit(event)}>
        <div className={styles.field}>
          <label htmlFor="login-email">Email</label>
          <Input
            id="login-email"
            name="email"
            type="email"
            autoComplete="username"
            required
            readOnly={pending}
            status={invalidEmail ? 'error' : undefined}
            aria-invalid={invalidEmail}
            aria-describedby={invalidEmail ? 'login-email-error' : undefined}
            onChange={() => {
              if (invalidEmail) {
                setState('idle');
              }
            }}
          />
          {invalidEmail && (
            <p className={styles.error} role="alert" id="login-email-error">
              Введите email, например name@example.com.
            </p>
          )}
        </div>
        <div className={styles.field}>
          <label htmlFor="login-password">Пароль</label>
          <Input.Password
            id="login-password"
            name="password"
            autoComplete="current-password"
            required
            readOnly={pending}
            status={invalidPassword ? 'error' : undefined}
            aria-invalid={invalidPassword}
            aria-describedby={invalidPassword ? 'login-password-error' : undefined}
            onChange={() => {
              if (invalidPassword) {
                setState('idle');
              }
            }}
          />
          {invalidPassword && (
            <p className={styles.error} role="alert" id="login-password-error">
              Введите пароль.
            </p>
          )}
        </div>
        <Button type="primary" htmlType="submit" block loading={pending} disabled={pending}>
          Войти
        </Button>
      </form>
      <Button type="link" href="/forgot-password">
        Забыли пароль?
      </Button>
      <Button type="link" href="/register">
        Зарегистрироваться
      </Button>
    </>
  );
}
