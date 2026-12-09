import { describeWeight, type CatalogExercise } from '../../../entities/catalog-exercise';
import type { SetChange, WorkoutDetails } from '../api/workout-details';

export type SetDraft = { key: string; quantity: string; weightKg: string };
export type EntryDraft = { exercise: CatalogExercise; isWarmup: boolean; sets: SetDraft[] };
export type SetField = 'quantity' | 'weightKg';
export type SetErrors = Record<string, Partial<Record<SetField, string>>>;

export function setDraftKey(isWarmup: boolean, exerciseId: number, index: number) {
  return [isWarmup, exerciseId, index].join('-');
}

export function weightLabel(exercise: CatalogExercise) {
  return exercise.isBodyweight ? 'Дополнительный вес' : describeWeight(exercise);
}

export function getSetDrafts(entry: WorkoutDetails['exercises'][number]) {
  return entry.sets.map(({ quantity, weightKg }, index) => ({
    key: setDraftKey(entry.isWarmup, entry.exercise.id, index),
    quantity: String(quantity),
    weightKg: weightKg === null ? '' : String(weightKg).replace('.', ','),
  }));
}

function parseSet(set: SetDraft, exercise: CatalogExercise, errors: SetErrors) {
  const quantityText = set.quantity.trim();
  const quantity = Number(quantityText);
  const weightText = set.weightKg.trim().replace(',', '.');
  const weightKg = weightText === '' ? null : Number(weightText);
  const fields: Partial<Record<SetField, string>> = {};
  if (!/^\d+$/.test(quantityText) || quantity <= 0 || quantity > 2147483647) {
    fields.quantity = 'Введите целое число от 1 до 2 147 483 647.';
  }

  if (weightKg !== null) {
    if (!/^\+?\d+(\.\d)?$/.test(weightText) || weightKg > 999999999.9) {
      fields.weightKg = 'Введите вес от 0 до 999 999 999,9 кг с точностью до десятых.';
    } else if (weightKg === 0 && !exercise.isBodyweight) {
      fields.weightKg = 'Укажите вес больше нуля или оставьте поле пустым.';
    }
  }

  if (fields.quantity || fields.weightKg) {
    errors[set.key] = fields;
  }

  return { quantity, weightKg };
}

export function prepareSetChanges(drafts: EntryDraft[], saved: WorkoutDetails['exercises']) {
  const errors: SetErrors = {};
  const changes: SetChange[] = [];

  for (const { exercise, isWarmup, sets } of drafts) {
    const values = sets.map((set) => parseSet(set, exercise, errors));
    const original = saved.find((entry) => entry.exercise.id === exercise.id && entry.isWarmup === isWarmup)?.sets ?? [];
    const unchanged =
      original.length === values.length &&
      original.every((set, index) => set.quantity === values[index].quantity && set.weightKg === values[index].weightKg);
    if (!unchanged) {
      changes.push({ exerciseId: exercise.id, isWarmup, sets: values });
    }
  }

  return { changes, errors };
}
