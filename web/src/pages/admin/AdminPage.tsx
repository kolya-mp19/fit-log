import { useEffect, useState } from 'react';
import { apiClient } from '../../api/client';
import {
  describeWeight,
  unitLabels,
  type CatalogExercise,
} from '../../entities/catalog-exercise';
import {
  AdminLoginForm,
  AdminLogoutButton,
} from '../../features/admin-session';
import { CreateExerciseForm } from '../../features/create-exercise';
import { ArchiveExerciseButton } from '../../features/archive-exercise';
import { Button, useErrorToast, useSuccessToast } from '../../shared/ui-kit';
import styles from './AdminPage.module.css';

type CatalogState =
  | { status: 'loading' | 'failed' }
  | { status: 'login'; expired: boolean }
  | { status: 'ready'; exercises: CatalogExercise[] };

export default function AdminPage() {
  const [state, setState] = useState<CatalogState>({ status: 'loading' });
  const showError = useErrorToast();
  const showSuccess = useSuccessToast();
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const { data, response } = await apiClient.GET('/api/admin/exercises', {
          signal: controller.signal,
          cache: 'no-store',
        });
        if (controller.signal.aborted) return;
        if (data) setState({ status: 'ready', exercises: data });
        else if (response.status === 401)
          setState({ status: 'login', expired: false });
        else throw new Error('Failed to load exercise catalog');
      } catch {
        if (controller.signal.aborted) return;
        setState({ status: 'failed' });
        showError('Не удалось загрузить справочник. Повторите попытку.');
      }
    }
    void load();
    function reloadRestoredPage(event: PageTransitionEvent) {
      if (event.persisted) window.location.reload();
    }
    window.addEventListener('pageshow', reloadRestoredPage);
    return () => {
      controller.abort();
      window.removeEventListener('pageshow', reloadRestoredPage);
    };
  }, [showError]);

  function addCreatedExercise(exercise: CatalogExercise) {
    setState((current) => {
      if (current.status !== 'ready') return current;
      return {
        status: 'ready',
        exercises: [...current.exercises, exercise],
      };
    });
    showSuccess('Упражнение создано.');
  }

  function showArchivedExercise(archived: CatalogExercise) {
    setState((current) => {
      if (current.status !== 'ready') return current;
      return {
        status: 'ready',
        exercises: current.exercises.map((exercise) =>
          exercise.id === archived.id ? archived : exercise,
        ),
      };
    });
    showSuccess('Упражнение архивировано.');
  }

  return (
    <>
      <header className={styles.bar}>
        <span className={styles.wordmark}>Fit Log</span>
        {state.status === 'ready' && (
          <AdminLogoutButton
            onLoggedOut={() => setState({ status: 'login', expired: false })}
          />
        )}
      </header>
      <main className={styles.page}>
        <h1>
          {state.status === 'login'
            ? 'Вход администратора'
            : 'Справочник упражнений'}
        </h1>
        {state.status === 'loading' && (
          <p role="status">Загружаем справочник…</p>
        )}
        {state.status === 'failed' && (
          <Button href="/admin">Загрузить ещё раз</Button>
        )}
        {state.status === 'login' && (
          <div className={styles.form}>
            <AdminLoginForm expired={state.expired} />
          </div>
        )}
        {state.status === 'ready' && (
          <div className={styles.columns}>
            <section className={styles.form} aria-labelledby="create-heading">
              <h2 id="create-heading">Новое упражнение</h2>
              <CreateExerciseForm
                onCreated={addCreatedExercise}
                onSessionExpired={() =>
                  setState({ status: 'login', expired: true })
                }
              />
            </section>
            <section aria-labelledby="exercise-list-heading">
              <h2 id="exercise-list-heading">Упражнения</h2>
              {state.exercises.length === 0 ? (
                <p>Справочник пока пуст.</p>
              ) : (
                <ul className={styles.exercises}>
                  {state.exercises
                    .toSorted(
                      (first, second) =>
                        first.name.localeCompare(second.name, 'ru') ||
                        first.id - second.id,
                    )
                    .map((exercise) => (
                      <li key={exercise.id}>
                        <strong>{exercise.name}</strong>
                        <span className={styles.settings}>
                          {unitLabels[exercise.unit]} ·{' '}
                          {describeWeight(exercise)}
                          {exercise.isArchived && ' · В архиве'}
                        </span>
                        {!exercise.isArchived && (
                          <ArchiveExerciseButton
                            exercise={exercise}
                            onArchived={showArchivedExercise}
                            onSessionExpired={() =>
                              setState({ status: 'login', expired: false })
                            }
                          />
                        )}
                      </li>
                    ))}
                </ul>
              )}
            </section>
          </div>
        )}
      </main>
    </>
  );
}
