import type { CatalogExercise } from '../../exercise-catalog/index.js';

export interface CompletionEntry {
  isWarmup: boolean;
  exercise: CatalogExercise;
  sets: { weightKg: number | null }[];
}

export interface CompletableWorkout {
  date: string;
  exercises: CompletionEntry[];
}

export type CompletionProblem =
  | { reason: 'FUTURE_DATE' }
  | { reason: 'EMPTY_MAIN_PART' }
  | { reason: 'POSITIVE_WEIGHT_REQUIRED'; exerciseId: number; setIndex: number };

export class WorkoutNotCompletable extends Error {
  constructor(readonly problems: CompletionProblem[]) {
    super('WORKOUT_NOT_COMPLETABLE');
  }
}

export function findCompletionProblems(workout: CompletableWorkout, today: string): CompletionProblem[] {
  // Будущую дату проверяем первой: содержимое при ней всё равно не сохраняется в статус.
  if (workout.date > today) {
    return [{ reason: 'FUTURE_DATE' }];
  }

  const mainEntries = workout.exercises.filter((entry) => !entry.isWarmup);
  const hasMainSets = mainEntries.some((entry) => entry.sets.length > 0);
  if (!hasMainSets) {
    return [{ reason: 'EMPTY_MAIN_PART' }];
  }

  const problems: CompletionProblem[] = [];
  for (const entry of mainEntries) {
    // Собственному весу пустой или нулевой вес соответствует, отягощение не обязательно.
    if (entry.exercise.isBodyweight) {
      continue;
    }

    entry.sets.forEach(({ weightKg }, setIndex) => {
      if (weightKg === null || weightKg === 0) {
        problems.push({ reason: 'POSITIVE_WEIGHT_REQUIRED', exerciseId: entry.exercise.id, setIndex });
      }
    });
  }

  return problems;
}
