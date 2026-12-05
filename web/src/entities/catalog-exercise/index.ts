import type { paths } from '../../api/contract';

type Catalog = paths['/api/admin/exercises'];
export type CatalogExercise = Catalog['get']['responses'][200]['content']['application/json'][number];
export type NewExercise = Catalog['post']['requestBody']['content']['application/json'];

export const unitLabels = {
  REPETITIONS: 'Повторения',
  SECONDS: 'Секунды',
} satisfies Record<CatalogExercise['unit'], string>;

export const weightLabels = {
  total: 'Общий вес',
  perSide: 'Вес на каждую сторону',
  bodyweight: 'Собственный вес',
};

export function describeWeight(exercise: CatalogExercise) {
  if (exercise.isBodyweight) {
    return weightLabels.bodyweight;
  }

  return exercise.weightPerSide ? weightLabels.perSide : weightLabels.total;
}
