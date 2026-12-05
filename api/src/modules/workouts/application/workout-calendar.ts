import type { NewWorkout, WorkoutEdit, WorkoutRepository } from './ports/workout-repository.js';
import { planSectionAdditions } from '../domain/section-additions.js';

export class WorkoutCalendar {
  constructor(private readonly workouts: WorkoutRepository) {}

  async findOwned(athleteId: number, id: number) {
    const workout = await this.workouts.findOwned(athleteId, id);

    if (!workout) {
      return null;
    }

    const availableExercises = workout.isCompleted ? [] : await this.workouts.catalog.listActiveExercises();
    return { ...workout, availableExercises };
  }

  edit(athleteId: number, id: number, edit: WorkoutEdit) {
    return this.workouts.editTransaction(async (tx) => {
      const workout = await tx.updateUnfinished(athleteId, id, edit);
      const additions = edit.addedExercises;
      if (!workout || !additions) {
        return workout;
      }

      const requestedIds = [...additions.warmup, ...additions.main];
      if (requestedIds.length === 0) {
        return workout;
      }

      const active = await tx.catalog.listActiveExercises(requestedIds);
      const entries = [
        ...planSectionAdditions('warmup', additions.warmup, workout.exercises, active),
        ...planSectionAdditions('main', additions.main, workout.exercises, active),
      ];

      if (!entries.length) {
        return workout;
      }

      return tx.appendExercises(id, entries);
    });
  }

  listMonth(athleteId: number, month: string) {
    const start = new Date(month + '-01T00:00:00Z');
    const end = new Date(start);
    end.setUTCMonth(start.getUTCMonth() + 1);

    return this.workouts.list(athleteId, start, end);
  }

  create(athleteId: number, workout: NewWorkout) {
    return this.workouts.create(athleteId, workout);
  }
}
