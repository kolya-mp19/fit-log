import { Select } from '../../../shared/ui-kit';
import { type CatalogExercise } from '../../../entities/catalog-exercise';
import type { ExerciseError, SectionAdditions, WorkoutEditor } from '../api/workout-details';
import { getSetDrafts, weightLabel, type EntryDraft, type SetDraft, type SetErrors } from '../model/set-drafts';
import { ExerciseSets } from './ExerciseSets';
import styles from './ExerciseSection.module.css';

type Props = {
  section: keyof SectionAdditions;
  workout: WorkoutEditor;
  selection?: {
    ids: number[];
    unavailableIds: number[];
    onChange: (ids: number[]) => void;
    saving: boolean;
    drafts: EntryDraft[];
    setErrors: SetErrors;
    onSetsChange: (exercise: CatalogExercise, sets: SetDraft[]) => void;
    error?: ExerciseError;
  };
};

export function ExerciseSection({ section, workout, selection }: Props) {
  const isWarmup = section === 'warmup';
  const title = isWarmup ? 'Разминка' : 'Основная часть';
  const saved = workout.exercises.filter((entry) => entry.isWarmup === isWarmup);
  const savedIds = new Set(saved.map((entry) => entry.exercise.id));
  const entries = [...saved];
  for (const id of selection?.ids ?? []) {
    const exercise = workout.availableExercises.find((item) => item.id === id);
    if (exercise) {
      entries.push({ exercise, isWarmup, position: entries.length, sets: [] });
    }
  }
  const options = workout.availableExercises
    .filter((exercise) => !selection?.unavailableIds.includes(exercise.id))
    .filter((exercise) => !savedIds.has(exercise.id) && (isWarmup || exercise.unit === 'REPETITIONS'))
    .map((exercise) => ({ value: exercise.id, label: exercise.name }));
  const rowError = selection?.error?.code === 'ENTRY_NOT_FOUND' ? selection.error : undefined;
  const error = rowError ? undefined : selection?.error;
  const invalidExercise = workout.availableExercises.find((exercise) => exercise.id === error?.exerciseId);

  return (
    <section className={styles.section} aria-labelledby={section + '-heading'}>
      <h3 id={section + '-heading'}>{title}</h3>
      {entries.length > 0 && (
        <ol>
          {entries.map((entry) => {
            const { exercise } = entry;
            const draft = selection?.drafts.find((item) => item.isWarmup === isWarmup && item.exercise.id === exercise.id);
            return (
              <li key={exercise.id}>
                {exercise.name}
                {exercise.isArchived && ' (в архиве)'}
                {rowError?.exerciseId === exercise.id && <p role="alert">{rowError.message}</p>}
                {selection ? (
                  <ExerciseSets
                    exercise={exercise}
                    sets={draft?.sets ?? getSetDrafts(entry)}
                    errors={selection.setErrors}
                    saving={selection.saving}
                    onChange={(sets) => selection.onSetsChange(exercise, sets)}
                  />
                ) : (
                  <ol aria-label={'Подходы — ' + exercise.name}>
                    {entry.sets.map(({ quantity, weightKg }, index) => (
                      <li key={index}>
                        {quantity} {exercise.unit === 'SECONDS' ? 'сек.' : 'повт.'}
                        {weightKg !== null && ' · ' + weightLabel(exercise) + ' ' + weightKg.toLocaleString('ru-RU') + ' кг'}
                      </li>
                    ))}
                  </ol>
                )}
              </li>
            );
          })}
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
