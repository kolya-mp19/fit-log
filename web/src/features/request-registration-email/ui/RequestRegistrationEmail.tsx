import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Button, Input } from '../../../shared/ui-kit';
import { requestRegistrationEmail } from '../api/request-registration-email';
import styles from './RequestRegistrationEmail.module.css';

type RequestState =
  | 'idle'
  | 'pending'
  | 'invalid-email'
  | 'server-error'
  | 'network-error'
  | 'accepted';

export function RequestRegistrationEmail() {
  const [email, setEmail] = useState('');
  const [showInbox, setShowInbox] = useState(false);
  const [requestState, setRequestState] = useState<RequestState>('idle');
  const heading = useRef<HTMLHeadingElement>(null);
  const pending = requestState === 'pending';
  const invalidEmail = requestState === 'invalid-email';

  useEffect(() => {
    if (showInbox) heading.current?.focus();
  }, [showInbox]);

  async function sendEmail() {
    if (pending) return;
    setRequestState('pending');
    try {
      const result = await requestRegistrationEmail(
        email.trim(),
        showInbox ? 'resend' : 'register',
      );
      if (result !== 'accepted') {
        if (result === 'invalid-email') setShowInbox(false);
        setRequestState(result);
        return;
      }
      setRequestState(showInbox ? 'accepted' : 'idle');
      setShowInbox(true);
    } catch {
      setRequestState('network-error');
    }
  }

  function submitEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendEmail();
  }

  const requestError = (requestState === 'server-error' ||
    requestState === 'network-error') && (
    <p className={styles.error} role="alert">
      {requestState === 'network-error'
        ? 'Нет связи с сервером. Проверьте соединение и повторите попытку.'
        : 'Не удалось запросить письмо. Повторите попытку.'}
    </p>
  );

  if (showInbox) {
    return (
      <>
        <h1 id="account-heading" ref={heading} tabIndex={-1}>
          Проверьте почту
        </h1>
        <p className={styles.lead}>
          Если регистрацию для <b>{email.trim()}</b> можно продолжить, вы
          получите письмо со ссылкой. Ссылка действует 24 часа.
        </p>
        <div className={styles.actions}>
          <Button
            href={import.meta.env.VITE_MAILPIT_URL || 'http://localhost:8025'}
            target="_blank"
            rel="noreferrer"
            color="default"
            variant="solid"
            block
          >
            Открыть локальную почту
          </Button>
          <Button
            htmlType="button"
            block
            loading={pending}
            disabled={pending}
            onClick={() => void sendEmail()}
          >
            Отправить письмо ещё раз
          </Button>
          <p className={styles.help}>
            Новое письмо отменяет ссылку из предыдущего.
          </p>
          {requestState === 'accepted' && (
            <p className={styles.help} role="status">
              Повторный запрос принят.
            </p>
          )}
          {requestError}
        </div>
        <div className={styles.alternative}>
          <Button
            type="link"
            htmlType="button"
            disabled={pending}
            onClick={() => {
              setRequestState('idle');
              setShowInbox(false);
            }}
          >
            Изменить email
          </Button>
        </div>
      </>
    );
  }

  return (
    <>
      <h1 id="account-heading">Регистрация</h1>
      <p className={styles.lead}>
        Укажите email. На него придёт ссылка, по которой вы зададите пароль.
      </p>
      <form className={styles.actions} onSubmit={submitEmail}>
        <div className={styles.field}>
          <label htmlFor="registration-email">Email</label>
          <Input
            id="registration-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            readOnly={pending}
            aria-invalid={invalidEmail}
            aria-describedby={
              invalidEmail ? 'registration-email-error' : undefined
            }
            status={invalidEmail ? 'error' : undefined}
            onChange={(event) => {
              setEmail(event.target.value);
              setRequestState('idle');
            }}
            onInvalid={(event) => {
              event.preventDefault();
              event.currentTarget.focus();
              setRequestState('invalid-email');
            }}
          />
          {invalidEmail && (
            <p
              className={styles.error}
              id="registration-email-error"
              role="alert"
            >
              Введите email, например name@example.com.
            </p>
          )}
        </div>
        {requestError}
        <Button
          type="primary"
          htmlType="submit"
          block
          loading={pending}
          disabled={pending}
        >
          Получить ссылку
        </Button>
      </form>
      <Button type="link" href="/login">
        Уже есть аккаунт? Войти
      </Button>
    </>
  );
}
