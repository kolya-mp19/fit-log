import type {
  NewWorkout,
  WorkoutEdit,
  WorkoutRepository,
} from './ports/workout-repository.js';

export class WorkoutCalendar {
  constructor(private readonly workouts: WorkoutRepository) {}

  findOwned(athleteId: number, id: number) {
    return this.workouts.findOwned(athleteId, id);
  }

  async edit(athleteId: number, id: number, edit: WorkoutEdit) {
    const updated = await this.workouts.updateUnfinished(athleteId, id, edit);
    if (updated) return updated;
    const owned = await this.workouts.findOwned(athleteId, id);
    return owned ? ('conflict' as const) : ('not-found' as const);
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
