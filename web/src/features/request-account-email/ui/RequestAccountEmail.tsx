import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Button, Input, useErrorToast } from '../../../shared/ui-kit';
import { requestAccountEmail } from '../api/request-account-email';
import styles from './RequestAccountEmail.module.css';

type RequestState =
  'idle' | 'pending' | 'invalid-email' | 'failed' | 'accepted';
const requestFailed = 'Не удалось запросить письмо. Повторите попытку.';

export function RequestAccountEmail({
  purpose,
}: {
  purpose: 'registration' | 'password-reset';
}) {
  const isReset = purpose === 'password-reset';
  const [email, setEmail] = useState('');
  const [showInbox, setShowInbox] = useState(false);
  const [requestState, setRequestState] = useState<RequestState>('idle');
  const heading = useRef<HTMLHeadingElement>(null);
  const pending = requestState === 'pending';
  const invalidEmail = requestState === 'invalid-email';
  const showError = useErrorToast();

  useEffect(() => {
    if (showInbox) heading.current?.focus();
  }, [showInbox]);

  async function sendEmail() {
    if (pending) return;
    setRequestState('pending');
    try {
      const registrationAction = showInbox ? 'resend' : 'register';
      const result = await requestAccountEmail(
        email.trim(),
        isReset ? 'password-reset' : registrationAction,
      );
      if (result === 'invalid-email') {
        setShowInbox(false);
        setRequestState(result);
        return;
      }
      setRequestState(showInbox ? 'accepted' : 'idle');
      setShowInbox(true);
    } catch {
      if (showInbox) {
        setRequestState('idle');
        showError(requestFailed);
      } else {
        setRequestState('failed');
      }
    }
  }

  function submitEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendEmail();
  }

  if (showInbox) {
    return (
      <>
        <h1 id="account-heading" ref={heading} tabIndex={-1}>
          Проверьте почту
        </h1>
        <p className={styles.lead}>
          {isReset ? (
            <>
              Если аккаунт с адресом <b>{email.trim()}</b> подтверждён, на него
              придёт ссылка для восстановления пароля. Ссылка действует 30
              минут.
            </>
          ) : (
            <>
              Если регистрацию для <b>{email.trim()}</b> можно продолжить, вы
              получите письмо со ссылкой. Ссылка действует 24 часа.
            </>
          )}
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
          {isReset && (
            <Button type="link" href="/login">
              Вернуться ко входу
            </Button>
          )}
        </div>
      </>
    );
  }

  return (
    <>
      <h1 id="account-heading">
        {isReset ? 'Восстановление пароля' : 'Регистрация'}
      </h1>
      <p className={styles.lead}>
        {isReset
          ? 'Укажите email, с которым вы входите в дневник.'
          : 'Укажите email. На него придёт ссылка, по которой вы зададите пароль.'}
      </p>
      <form className={styles.actions} onSubmit={submitEmail}>
        <div className={styles.field}>
          <label htmlFor="account-email">Email</label>
          <Input
            id="account-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            readOnly={pending}
            aria-invalid={invalidEmail}
            aria-describedby={invalidEmail ? 'account-email-error' : undefined}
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
            <p className={styles.error} id="account-email-error" role="alert">
              Введите email, например name@example.com.
            </p>
          )}
        </div>
        {requestState === 'failed' && (
          <p className={styles.error} role="alert">
            {requestFailed}
          </p>
        )}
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
        {isReset ? 'Вернуться ко входу' : 'Уже есть аккаунт? Войти'}
      </Button>
    </>
  );
}
