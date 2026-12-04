import { SetPasswordByLink } from '../../features/set-password-by-link';
import { RequestAccountEmail } from '../../features/request-account-email';
import { LoginForm } from '../../features/log-in';
import styles from './AccountPage.module.css';

type AccountScreen =
  | { screen: 'login' | 'register' | 'forgot-password' }
  | { screen: 'confirm' | 'reset-password'; token: string | null };

function renderForm(props: AccountScreen) {
  switch (props.screen) {
    case 'login':
      return <LoginForm />;
    case 'register':
      return <RequestAccountEmail purpose="registration" />;
    case 'forgot-password':
      return <RequestAccountEmail purpose="password-reset" />;
    case 'confirm':
      return <SetPasswordByLink token={props.token} purpose="registration" />;
    case 'reset-password':
      return <SetPasswordByLink token={props.token} purpose="password-reset" />;
  }
}

export function AccountPage(props: AccountScreen) {
  return (
    <main className={styles.page}>
      <section className={styles.hero} aria-label="О дневнике">
        <span className={styles.wordmark}>Fit Log</span>
        <figure
          className={styles.lift}
          aria-label="Пример записи: жим лёжа 70 килограммов, план 8–10 повторений, сделано 9"
        >
          <figcaption className={styles.caption}>
            Жим лёжа, третий подход
          </figcaption>
          <div className={styles.liftLine} aria-hidden="true">
            <span>70</span>
            <span className={styles.unit}>кг</span>
            <span className={styles.times}>×</span>
            <span className={styles.reps}>
              <span className={styles.plan}>8–10</span>
              <span className={styles.fact}>9</span>
            </span>
          </div>
          <p className={styles.note}>
            Запишите задание тренера заранее. В зале замените план на то, что
            сделали.
          </p>
        </figure>
      </section>
      <section className={styles.panel} aria-labelledby="account-heading">
        <div className={styles.card}>{renderForm(props)}</div>
      </section>
    </main>
  );
}
