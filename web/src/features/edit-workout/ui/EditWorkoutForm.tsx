import { useState, type FormEvent } from 'react';
import { Button, Input, StackedForm } from '../../../shared/ui-kit';
import {
  saveWorkout,
  type ExerciseError,
  type SectionAdditions,
  type WorkoutEditor,
  type WorkoutDetails,
} from '../api/workout-details';
import { ExerciseSection } from './ExerciseSection';

type EditWorkoutFormProps = {
  athleteId: number;
  workout: WorkoutEditor;
  saving: boolean;
  onSavingChange: (saving: boolean) => void;
  onSaved: (updated: WorkoutDetails) => void;
};

export function EditWorkoutForm({ athleteId, workout, saving, onSavingChange, onSaved }: EditWorkoutFormProps) {
  const [title, setTitle] = useState(workout.title);
  const [note, setNote] = useState(workout.note ?? '');
  const [addedExercises, setAddedExercises] = useState<SectionAdditions>({ warmup: [], main: [] });
  const [unavailableIds, setUnavailableIds] = useState<number[]>([]);
  const [status, setStatus] = useState<'ready' | 'invalid-title' | 'failed' | ExerciseError>('ready');

  const invalidTitle = status === 'invalid-title';
  const hasAdditions = addedExercises.warmup.length > 0 || addedExercises.main.length > 0;
  const changed = title !== workout.title || note !== (workout.note ?? '') || hasAdditions;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (saving || !changed) {
      return;
    }

    if (!title.trim()) {
      setStatus('invalid-title');
      return;
    }

    setStatus('ready');
    onSavingChange(true);

    try {
      const result = await saveWorkout(athleteId, workout.id, {
        title,
        note: note || null,
        addedExercises,
      });

      if (result === 'signed-out') {
        window.location.replace('/login');
      } else if (result === 'athlete-changed') {
        window.location.reload();
      } else if (typeof result === 'string') {
        setStatus(result);
      } else if ('section' in result) {
        const { exerciseId, code } = result;
        if (code === 'EXERCISE_UNAVAILABLE' && exerciseId !== undefined) {
          setUnavailableIds((current) => (current.includes(exerciseId) ? current : [...current, exerciseId]));
        }

        setStatus(result);
      } else {
        onSaved(result);
      }
    } catch {
      setStatus('failed');
    } finally {
      onSavingChange(false);
    }
  }

  return (
    <StackedForm onSubmit={submit}>
      <p>Не завершена</p>
      <label htmlFor="edit-workout-title">Название тренировки</label>
      <Input
        id="edit-workout-title"
        value={title}
        readOnly={saving}
        aria-required="true"
        status={invalidTitle ? 'error' : undefined}
        aria-invalid={invalidTitle}
        aria-describedby={invalidTitle ? 'edit-title-error' : undefined}
        onChange={(event) => {
          setTitle(event.target.value);

          if (invalidTitle) {
            setStatus('ready');
          }
        }}
      />
      {invalidTitle && (
        <p id="edit-title-error" role="alert">
          Введите название тренировки.
        </p>
      )}

      {(['warmup', 'main'] as const).map((section) => (
        <ExerciseSection
          key={section}
          section={section}
          workout={workout}
          selection={{
            ids: addedExercises[section],
            unavailableIds,
            saving,
            error: typeof status === 'object' && status.section === section ? status : undefined,
            onChange: (ids) => {
              setAddedExercises((current) => ({ ...current, [section]: ids }));
              if (typeof status === 'object' && status.section === section) {
                setStatus('ready');
              }
            },
          }}
        />
      ))}

      <label htmlFor="edit-workout-note">Заметка</label>
      <Input.TextArea
        id="edit-workout-note"
        value={note}
        readOnly={saving}
        autoSize={{ minRows: 2, maxRows: 6 }}
        onChange={(event) => setNote(event.target.value)}
      />
      {status === 'failed' && <p role="alert">Не удалось сохранить тренировку. Повторите попытку.</p>}
      <Button type="primary" htmlType="submit" disabled={!changed} loading={saving}>
        Сохранить изменения
      </Button>
    </StackedForm>
  );
}
