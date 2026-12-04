import { useEffect, useState } from 'react';
import dayjs from 'dayjs';
import 'dayjs/locale/ru';
import { LogOutButton } from '../../features/log-out';
import { Button, Calendar } from '../../shared/ui-kit';
import { getCurrentAthlete } from './api/get-current-athlete';
import { CalendarLoading } from './CalendarLoading';
import styles from './CalendarPage.module.css';

type PageState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; email: string };
const monthFormat = new Intl.DateTimeFormat('ru', {
  month: 'long',
  year: 'numeric',
});

export default function CalendarPage() {
  const [state, setState] = useState<PageState>({ status: 'loading' });
  useEffect(() => {
    const controller = new AbortController();
    async function checkSession() {
      try {
        const athlete = await getCurrentAthlete(controller.signal);
        if (controller.signal.aborted) return;
        if (!athlete) window.location.replace('/login');
        else setState({ status: 'ready', email: athlete.email });
      } catch {
        if (!controller.signal.aborted) setState({ status: 'error' });
      }
    }
    void checkSession();
    function recheckRestoredPage(event: PageTransitionEvent) {
      if (event.persisted) {
        setState({ status: 'loading' });
        void checkSession();
      }
    }
    window.addEventListener('pageshow', recheckRestoredPage);
    return () => {
      controller.abort();
      window.removeEventListener('pageshow', recheckRestoredPage);
    };
  }, []);

  if (state.status === 'loading') return <CalendarLoading />;
  if (state.status === 'error')
    return (
      <main className={styles.page}>
        <p role="alert">
          Не удалось открыть календарь. Проверьте соединение и повторите
          попытку.
        </p>
        <Button href="/calendar">Повторить</Button>
      </main>
    );

  return (
    <>
      <header className={styles.bar}>
        <span className={styles.wordmark}>Fit Log</span>
        <span className={styles.email}>{state.email}</span>
        <LogOutButton />
      </header>
      <main className={styles.page}>
        <section aria-label="Календарь тренировок">
          <Calendar
            headerRender={({ value, onChange }) => (
              <div className={styles.monthHeader}>
                <h1 className={styles.month}>
                  {monthFormat.format(value.toDate())}
                </h1>
                <div className={styles.controls}>
                  <Button
                    aria-label="Предыдущий месяц"
                    onClick={() => onChange(value.subtract(1, 'month'))}
                  >
                    ‹
                  </Button>
                  <Button onClick={() => onChange(dayjs())}>Сегодня</Button>
                  <Button
                    aria-label="Следующий месяц"
                    onClick={() => onChange(value.add(1, 'month'))}
                  >
                    ›
                  </Button>
                </div>
              </div>
            )}
          />
        </section>
        <p className={styles.empty}>В этом месяце тренировок пока нет.</p>
      </main>
    </>
  );
}
