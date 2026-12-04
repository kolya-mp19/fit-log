import { useState, type FormEvent } from 'react';
import { Button, Input, StackedForm } from '../../../shared/ui-kit';
import { saveWorkout, type WorkoutDetails } from '../api/workout-details';

export function EditWorkoutForm({
  athleteId,
  workout,
  onSaved,
  onReload,
}: {
  athleteId: number;
  workout: WorkoutDetails;
  onSaved: (updated: WorkoutDetails) => void;
  onReload: () => void;
}) {
  const [title, setTitle] = useState(workout.title);
  const [note, setNote] = useState(workout.note ?? '');
  const [status, setStatus] = useState<
    'ready' | 'saving' | 'saved' | 'invalid-title' | 'conflict' | 'failed'
  >('ready');
  const saving = status === 'saving';
  const invalidTitle = status === 'invalid-title';
  const changed = title !== workout.title || note !== (workout.note ?? '');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || status === 'conflict' || !changed) return;
    if (!title.trim()) {
      setStatus('invalid-title');
      return;
    }
    setStatus('saving');
    try {
      const result = await saveWorkout(athleteId, workout.id, {
        title,
        note: note || null,
        version: workout.version,
      });
      if (result === 'signed-out') window.location.replace('/login');
      else if (result === 'athlete-changed') window.location.reload();
      else if (typeof result === 'string') setStatus(result);
      else {
        setTitle(result.title);
        setNote(result.note ?? '');
        setStatus('saved');
        onSaved(result);
      }
    } catch {
      setStatus('failed');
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
          if (invalidTitle) setStatus('ready');
        }}
      />
      {invalidTitle && (
        <p id="edit-title-error" role="alert">
          Введите название тренировки.
        </p>
      )}
      <label htmlFor="edit-workout-note">Заметка</label>
      <Input.TextArea
        id="edit-workout-note"
        value={note}
        readOnly={saving}
        autoSize={{ minRows: 2, maxRows: 6 }}
        onChange={(event) => setNote(event.target.value)}
      />
      {status === 'failed' && (
        <p role="alert">Не удалось сохранить тренировку. Повторите попытку.</p>
      )}
      {status === 'conflict' ? (
        <>
          <p role="alert">
            Тренировка уже изменилась. Загрузите актуальную запись.
          </p>
          <Button onClick={onReload}>Загрузить актуальную запись</Button>
        </>
      ) : (
        <Button
          type="primary"
          htmlType="submit"
          disabled={!changed}
          loading={saving}
        >
          Сохранить изменения
        </Button>
      )}
      {status === 'saved' && !changed && (
        <p role="status">Изменения сохранены.</p>
      )}
    </StackedForm>
  );
}
