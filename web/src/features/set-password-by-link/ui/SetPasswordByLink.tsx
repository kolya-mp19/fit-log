import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Button, Input } from '../../../shared/ui-kit';
import {
  setPasswordByLink,
  type PasswordLinkPurpose,
} from '../api/set-password-by-link';
import styles from './SetPasswordByLink.module.css';

type SubmissionState =
  Awaited<ReturnType<typeof setPasswordByLink>> | 'idle' | 'pending' | 'failed';

const copy = {
  registration: {
    title: 'Задайте пароль',
    invalidLink:
      'Откройте последнее письмо регистрации или запросите новую ссылку.',
    requestPath: '/register',
    success: 'Регистрация завершена',
    nextStep:
      'Ваш email подтверждён. Для входа используйте свой email и новый пароль.',
  },
  'password-reset': {
    title: 'Задайте новый пароль',
    invalidLink:
      'Откройте последнее письмо для восстановления пароля или запросите новую ссылку.',
    requestPath: '/forgot-password',
    success: 'Пароль изменён',
    nextStep: 'Войдите в дневник с новым паролем.',
  },
};

export function SetPasswordByLink({
  token,
  purpose,
}: {
  token: string | null;
  purpose: PasswordLinkPurpose;
}) {
  const labels = copy[purpose];
  const [state, setState] = useState<SubmissionState>(
    token ? 'idle' : 'invalid-link',
  );
  const [visible, setVisible] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const invalidPassword = state === 'invalid-password';
  const pending = state === 'pending';

  useEffect(() => {
    if (state === 'saved' || state === 'invalid-link') heading.current?.focus();
  }, [state]);

  async function submitPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || pending) return;
    const form = event.currentTarget;
    const password = new FormData(form).get('password');
    if (typeof password !== 'string' || Array.from(password).length < 6) {
      setState('invalid-password');
      form.querySelector('input')?.focus();
      return;
    }
    setState('pending');
    try {
      setState(await setPasswordByLink(token, password, purpose));
    } catch {
      setState('failed');
    }
  }

  if (state === 'invalid-link') {
    return (
      <>
        <h1 id="account-heading" ref={heading} tabIndex={-1}>
          Ссылка недействительна
        </h1>
        <p>{labels.invalidLink}</p>
        <Button href={labels.requestPath} block>
          Запросить письмо
        </Button>
      </>
    );
  }
  if (state === 'saved') {
    return (
      <>
        <h1 id="account-heading" ref={heading} tabIndex={-1}>
          {labels.success}
        </h1>
        <p>{labels.nextStep}</p>
        <Button type="primary" href="/login" block>
          Войти в дневник
        </Button>
      </>
    );
  }

  return (
    <>
      <h1 id="account-heading">{labels.title}</h1>
      <p className={styles.hint} id="password-hint">
        Не короче 6 символов, подойдут и одни цифры.
      </p>
      <form
        className={styles.form}
        noValidate
        onSubmit={(event) => void submitPassword(event)}
      >
        <div className={styles.field}>
          <label htmlFor="new-password">Пароль</label>
          <Input
            id="new-password"
            name="password"
            type={visible ? 'text' : 'password'}
            autoComplete="new-password"
            required
            readOnly={pending}
            status={invalidPassword ? 'error' : undefined}
            aria-invalid={invalidPassword}
            aria-describedby={
              invalidPassword ? 'password-hint password-error' : 'password-hint'
            }
            onChange={() => {
              if (!pending) setState('idle');
            }}
            suffix={
              <Button
                type="link"
                htmlType="button"
                aria-controls="new-password"
                onClick={() => setVisible(!visible)}
              >
                {visible ? 'Скрыть' : 'Показать'}
              </Button>
            }
          />
          {invalidPassword && (
            <p className={styles.error} id="password-error" role="alert">
              Введите не менее 6 символов.
            </p>
          )}
        </div>
        {state === 'failed' && (
          <p className={styles.error} role="alert">
            Не удалось сохранить пароль. Повторите попытку.
          </p>
        )}
        <Button
          type="primary"
          htmlType="submit"
          block
          loading={pending}
          disabled={pending}
        >
          Сохранить пароль
        </Button>
      </form>
    </>
  );
}
