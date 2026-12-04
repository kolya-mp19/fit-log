import { useEffect, useState } from 'react';
import { onSessionChanged } from '../../api/session-changes';
import { LogOutButton } from '../../features/log-out';
import { Button, useErrorToast } from '../../shared/ui-kit';
import { getCurrentAthlete } from './api/get-current-athlete';
import { CalendarLoading } from './CalendarLoading';
import { WorkoutCalendar } from './WorkoutCalendar';
import styles from './CalendarPage.module.css';

type PageState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; id: number; email: string };

export default function CalendarPage() {
  const [state, setState] = useState<PageState>({ status: 'loading' });
  const showError = useErrorToast();
  useEffect(() => {
    const controller = new AbortController();
    async function checkSession() {
      try {
        const athlete = await getCurrentAthlete(controller.signal);
        if (controller.signal.aborted) return;
        if (!athlete) window.location.replace('/login');
        else setState({ status: 'ready', ...athlete });
      } catch {
        if (controller.signal.aborted) return;
        setState({ status: 'error' });
        showError(
          'Не удалось открыть календарь. Проверьте соединение и повторите попытку.',
        );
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
    const unsubscribe = onSessionChanged(() => window.location.reload());
    return () => {
      unsubscribe();
      controller.abort();
      window.removeEventListener('pageshow', recheckRestoredPage);
    };
  }, [showError]);

  if (state.status === 'loading') return <CalendarLoading />;
  if (state.status === 'error')
    return (
      <main className={styles.page}>
        <Button href="/calendar">Загрузить календарь ещё раз</Button>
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
        <WorkoutCalendar athleteId={state.id} />
      </main>
    </>
  );
}
