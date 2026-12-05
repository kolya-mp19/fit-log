import type { CatalogExercise } from '../../exercise-catalog/index.js';
import type { WorkoutSet } from './workout-sets.js';

export interface WorkoutEntry {
  isWarmup: boolean;
  position: number;
  exercise: CatalogExercise;
  sets: WorkoutSet[];
}

type Section = 'warmup' | 'main';

export class InvalidExerciseAddition extends Error {
  constructor(
    readonly section: Section,
    readonly index: number,
    readonly reason: 'EXERCISE_UNAVAILABLE' | 'WARMUP_ONLY',
  ) {
    super(reason);
  }
}

export function planSectionAdditions(section: Section, ids: number[], saved: WorkoutEntry[], active: CatalogExercise[]) {
  const isWarmup = section === 'warmup';
  const savedSection = saved.filter((entry) => entry.isWarmup === isWarmup);
  const existingIds = new Set(savedSection.map((entry) => entry.exercise.id));
  const catalog = new Map(active.map((exercise) => [exercise.id, exercise]));
  const newEntries: WorkoutEntry[] = [];
  let position = savedSection.reduce((last, entry) => Math.max(last, entry.position), -1) + 1;

  for (const [index, id] of ids.entries()) {
    if (existingIds.has(id)) {
      continue;
    }

    const exercise = catalog.get(id);
    if (!exercise) {
      throw new InvalidExerciseAddition(section, index, 'EXERCISE_UNAVAILABLE');
    }
    if (!isWarmup && exercise.unit === 'SECONDS') {
      throw new InvalidExerciseAddition(section, index, 'WARMUP_ONLY');
    }

    newEntries.push({ exercise, isWarmup, position, sets: [] });
    position++;
  }

  return newEntries;
}
