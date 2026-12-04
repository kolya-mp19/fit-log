import { RequestRegistrationEmail } from '../../features/request-registration-email';
import styles from './RegistrationPage.module.css';

export function RegistrationPage({
  confirmation = false,
}: {
  confirmation?: boolean;
}) {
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
      <section className={styles.panel} aria-labelledby="registration-heading">
        <div className={styles.card}>
          {confirmation ? (
            <>
              <h1 id="registration-heading">Установка пароля</h1>
              <p>Установка пароля пока недоступна в этой версии Fit Log.</p>
              <a className={styles.homeLink} href="/">
                На главную
              </a>
            </>
          ) : (
            <RequestRegistrationEmail />
          )}
        </div>
      </section>
    </main>
  );
}
