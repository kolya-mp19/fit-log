import { unitLabels, type CatalogExercise } from '../../../entities/catalog-exercise';
import { Button, Input } from '../../../shared/ui-kit';
import { weightLabel, type SetDraft, type SetErrors, type SetField } from '../model/set-drafts';
import styles from './ExerciseSets.module.css';

type Props = {
  exercise: CatalogExercise;
  sets: SetDraft[];
  errors: SetErrors;
  saving: boolean;
  onChange: (sets: SetDraft[]) => void;
};

export function ExerciseSets({ exercise, sets, errors, saving, onChange }: Props) {
  function updateField(key: string, field: SetField, value: string) {
    onChange(sets.map((set) => (set.key === key ? { ...set, [field]: value } : set)));
  }

  return (
    <div className={styles.sets}>
      {sets.map((set, index) => (
        <fieldset key={set.key} className={styles.set} disabled={saving}>
          <legend>Подход {index + 1}</legend>
          <div className={styles.fields}>
            {(['quantity', 'weightKg'] as const).map((field) => {
              const id = set.key + '-' + field;
              const error = errors[set.key]?.[field];
              const quantity = field === 'quantity';
              return (
                <div key={field}>
                  <label htmlFor={id}>{quantity ? unitLabels[exercise.unit] : weightLabel(exercise) + ', кг'}</label>
                  <Input
                    id={id}
                    inputMode={quantity ? 'numeric' : 'decimal'}
                    value={set[field]}
                    aria-required={quantity}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? id + '-error' : undefined}
                    status={error ? 'error' : undefined}
                    onChange={(event) => updateField(set.key, field, event.target.value)}
                  />
                  {error && (
                    <p id={id + '-error'} role="alert">
                      {error}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
          <Button type="text" danger onClick={() => onChange(sets.filter((item) => item.key !== set.key))}>
            Удалить подход
          </Button>
        </fieldset>
      ))}
      <Button disabled={saving} onClick={() => onChange([...sets, { key: crypto.randomUUID(), quantity: '', weightKg: '' }])}>
        Добавить подход
      </Button>
    </div>
  );
}
