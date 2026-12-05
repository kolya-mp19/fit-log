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

  edit(athleteId: number, id: number, edit: WorkoutEdit) {
    return this.workouts.updateUnfinished(athleteId, id, edit);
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
