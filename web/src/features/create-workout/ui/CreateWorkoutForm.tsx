import { useState, type FormEvent } from 'react';
import { Button, Input, StackedForm } from '../../../shared/ui-kit';
import { createWorkout } from '../api/create-workout';

type CreatedWorkout = Exclude<Awaited<ReturnType<typeof createWorkout>>, string>;

type CreateWorkoutFormProps = {
  athleteId: number;
  date: string;
  onCreated: (workout: CreatedWorkout) => void;
  onReload: () => void;
};

export function CreateWorkoutForm({ athleteId, date, onCreated, onReload }: CreateWorkoutFormProps) {
  const [title, setTitle] = useState('');
  const [error, setError] = useState<'title' | 'occupied' | 'failed' | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (saving || error === 'occupied') {
      return;
    }

    if (!title.trim()) {
      setError('title');
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const result = await createWorkout(athleteId, date, title);

      if (result === 'signed-out') {
        window.location.replace('/login');
      } else if (result === 'athlete-changed') {
        window.location.reload();
      } else if (result === 'occupied') {
        setError('occupied');
      } else if (result === 'invalid-title') {
        setError('title');
      } else {
        onCreated(result);
      }
    } catch {
      setError('failed');
    } finally {
      setSaving(false);
    }
  }

  return (
    <StackedForm onSubmit={submit}>
      <label htmlFor="workout-title">Название тренировки</label>
      <Input
        id="workout-title"
        value={title}
        readOnly={saving}
        aria-required="true"
        aria-invalid={error === 'title'}
        aria-describedby={error === 'title' ? 'title-error' : undefined}
        status={error === 'title' ? 'error' : undefined}
        onChange={(event) => {
          setTitle(event.target.value);

          if (error === 'title') {
            setError(null);
          }
        }}
      />
      {error === 'title' && (
        <p id="title-error" role="alert">
          Введите название тренировки.
        </p>
      )}
      {error === 'failed' && <p role="alert">Не удалось сохранить тренировку. Повторите попытку.</p>}
      {error === 'occupied' ? (
        <>
          <p role="alert">На эту дату уже сохранена тренировка.</p>
          <Button onClick={onReload}>Обновить календарь</Button>
        </>
      ) : (
        <Button type="primary" htmlType="submit" loading={saving}>
          Создать тренировку
        </Button>
      )}
    </StackedForm>
  );
}
