import type { WorkoutEntry } from './section-additions.js';

export interface WorkoutSet {
  quantity: number;
  weightKg: number | null;
}

export interface SetChange {
  exerciseId: number;
  isWarmup: boolean;
  sets: WorkoutSet[];
}

export class InvalidSetChange extends Error {
  constructor(
    readonly changeIndex: number,
    readonly reason: 'ENTRY_NOT_FOUND' | 'POSITIVE_WEIGHT_REQUIRED',
    readonly setIndex?: number,
  ) {
    super(reason);
  }
}

export function validateSetChanges(changes: SetChange[], entries: WorkoutEntry[]) {
  for (const [index, change] of changes.entries()) {
    const entry = entries.find(({ exercise, isWarmup }) => exercise.id === change.exerciseId && isWarmup === change.isWarmup);
    if (!entry) {
      throw new InvalidSetChange(index, 'ENTRY_NOT_FOUND');
    }

    if (!entry.exercise.isBodyweight) {
      const zeroWeight = change.sets.findIndex((set) => set.weightKg === 0);
      if (zeroWeight !== -1) {
        throw new InvalidSetChange(index, 'POSITIVE_WEIGHT_REQUIRED', zeroWeight);
      }
    }
  }
}
