import type { NewWorkout, WorkoutEdit, WorkoutRepository } from './ports/workout-repository.js';
import { findCompletionProblems, WorkoutNotCompletable } from '../domain/completion.js';
import { planSectionAdditions } from '../domain/section-additions.js';
import { validateSetChanges } from '../domain/workout-sets.js';

// Часы приложения: композиционный корень передаёт локальную календарную дату атлета.
export type CurrentDate = () => string;

export class WorkoutCalendar {
  constructor(
    private readonly workouts: WorkoutRepository,
    private readonly currentDate: CurrentDate,
  ) {}

  async complete(athleteId: number, id: number) {
    return this.workouts.completeTransaction(async (tx) => {
      const workout = await tx.loadOwned(athleteId, id);
      if (!workout) {
        return null;
      }

      const problems = findCompletionProblems(workout, this.currentDate());
      if (problems.length) {
        throw new WorkoutNotCompletable(problems);
      }

      return tx.markCompleted(athleteId, id);
    });
  }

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
      if (!workout) {
        return null;
      }

      const additions = edit.addedExercises ?? { warmup: [], main: [] };
      const requestedIds = [...additions.warmup, ...additions.main];
      const active = requestedIds.length ? await tx.catalog.listActiveExercises(requestedIds) : [];
      const entries = [
        ...planSectionAdditions('warmup', additions.warmup, workout.exercises, active),
        ...planSectionAdditions('main', additions.main, workout.exercises, active),
      ];

      const changes = edit.setChanges ?? [];
      if (!entries.length && !changes.length) {
        return workout;
      }

      validateSetChanges(changes, [...workout.exercises, ...entries]);
      return tx.saveExercises(id, entries, changes);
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
