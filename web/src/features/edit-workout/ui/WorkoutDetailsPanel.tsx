import { useState, useEffect } from 'react';
import { Button, useErrorToast } from '../../../shared/ui-kit';
import { loadWorkout, type WorkoutDetails, type WorkoutEditor } from '../api/workout-details';
import type { CompletedWorkout } from '../api/complete-workout';
import { ExerciseSection } from './ExerciseSection';
import { EditWorkoutForm } from './EditWorkoutForm';
import styles from './WorkoutDetailsPanel.module.css';

type WorkoutDetailsPanelProps = {
  athleteId: number;
  workoutId: number;
  onLoaded: (workout: WorkoutDetails) => void;
  saving: boolean;
  onSavingChange: (saving: boolean) => void;
  onSaved: (workout: WorkoutDetails) => void;
  onCompleted: (workout: CompletedWorkout) => void;
};

export function WorkoutDetailsPanel({
  athleteId,
  workoutId,
  onLoaded,
  saving,
  onSavingChange,
  onSaved,
  onCompleted,
}: WorkoutDetailsPanelProps) {
  const [workout, setWorkout] = useState<WorkoutEditor | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const showError = useErrorToast();

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const result = await loadWorkout(athleteId, workoutId, controller.signal);

        if (controller.signal.aborted) {
          return;
        }

        if (result === 'signed-out') {
          window.location.replace('/login');
        } else if (result === 'athlete-changed') {
          window.location.reload();
        } else {
          setWorkout(result);
          onLoaded(result);
        }
      } catch {
        if (controller.signal.aborted) {
          return;
        }

        setFailed(true);
        showError('Не удалось загрузить тренировку.');
      }
    }

    void load();

    return () => controller.abort();
  }, [athleteId, workoutId, attempt, showError, onLoaded]);

  function reload() {
    setWorkout(null);
    setFailed(false);
    setAttempt((value) => value + 1);
  }

  if (failed) {
    return <Button onClick={reload}>Загрузить тренировку ещё раз</Button>;
  }

  if (!workout) {
    return <p role="status">Загружаем тренировку…</p>;
  }

  if (workout.isCompleted) {
    return (
      <div className={styles.details}>
        <h2>{workout.title}</h2>
        <p>Завершена</p>
        <ExerciseSection section="warmup" workout={workout} />
        <ExerciseSection section="main" workout={workout} />
        {workout.note && <p className={styles.note}>{workout.note}</p>}
      </div>
    );
  }

  return (
    <EditWorkoutForm
      athleteId={athleteId}
      workout={workout}
      saving={saving}
      onSavingChange={onSavingChange}
      onSaved={onSaved}
      onCompleted={onCompleted}
    />
  );
}
