import { Select } from '../../../shared/ui-kit';
import type { ExerciseError, SectionAdditions, WorkoutEditor } from '../api/workout-details';
import styles from './ExerciseSection.module.css';

type Props = {
  section: keyof SectionAdditions;
  workout: WorkoutEditor;
  selection?: {
    ids: number[];
    unavailableIds: number[];
    onChange: (ids: number[]) => void;
    saving: boolean;
    error?: ExerciseError;
  };
};

export function ExerciseSection({ section, workout, selection }: Props) {
  const isWarmup = section === 'warmup';
  const title = isWarmup ? 'Разминка' : 'Основная часть';
  const saved = workout.exercises.filter((entry) => entry.isWarmup === isWarmup);
  const savedIds = new Set(saved.map((entry) => entry.exercise.id));
  const options = workout.availableExercises
    .filter((exercise) => !selection?.unavailableIds.includes(exercise.id))
    .filter((exercise) => !savedIds.has(exercise.id) && (isWarmup || exercise.unit === 'REPETITIONS'))
    .map((exercise) => ({ value: exercise.id, label: exercise.name }));
  const error = selection?.error;
  const invalidExercise = workout.availableExercises.find((exercise) => exercise.id === error?.exerciseId);

  return (
    <section className={styles.section} aria-labelledby={section + '-heading'}>
      <h3 id={section + '-heading'}>{title}</h3>
      {saved.length > 0 && (
        <ol>
          {saved.map(({ exercise }) => (
            <li key={exercise.id}>
              {exercise.name}
              {exercise.isArchived && ' (в архиве)'}
            </li>
          ))}
        </ol>
      )}
      {selection && (
        <Select<number[]>
          mode="multiple"
          aria-label={'Добавить упражнения в раздел «' + title + '»'}
          placeholder={options.length ? 'Добавить упражнения' : 'Нет доступных упражнений'}
          disabled={selection.saving || (!options.length && !selection.ids.length)}
          value={selection.ids}
          options={options}
          onChange={selection.onChange}
          showSearch={{ optionFilterProp: 'label' }}
          status={error ? 'error' : undefined}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? section + '-error' : undefined}
        />
      )}
      {error && (
        <p id={section + '-error'} role="alert">
          {invalidExercise && <strong>{invalidExercise.name}. </strong>}
          {error.message}
        </p>
      )}
      {!selection && !saved.length && <p>Нет упражнений</p>}
    </section>
  );
}
