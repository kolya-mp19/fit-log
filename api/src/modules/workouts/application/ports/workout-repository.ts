import type { ActiveExerciseReader } from '../../../exercise-catalog/index.js';
import type { WorkoutEntry } from '../../domain/section-additions.js';

export interface NewWorkout {
  date: string;
  title: string;
}
export interface CalendarWorkout extends NewWorkout {
  id: number;
  isCompleted: boolean;
}
export interface WorkoutEdit {
  title: string;
  note: string | null;
  addedExercises?: { warmup: number[]; main: number[] };
}

export interface WorkoutDetails extends CalendarWorkout {
  note: string | null;
  exercises: WorkoutEntry[];
}

export interface WorkoutEditTransaction {
  updateUnfinished(athleteId: number, id: number, edit: WorkoutEdit): Promise<WorkoutDetails | null>;
  catalog: ActiveExerciseReader;
  appendExercises(workoutId: number, entries: WorkoutEntry[]): Promise<WorkoutDetails>;
}

export interface WorkoutRepository {
  findOwned(athleteId: number, id: number): Promise<WorkoutDetails | null>;
  catalog: ActiveExerciseReader;
  editTransaction<T>(run: (tx: WorkoutEditTransaction) => Promise<T>): Promise<T>;
  list(athleteId: number, start: Date, end: Date): Promise<CalendarWorkout[]>;
  create(athleteId: number, workout: NewWorkout): Promise<CalendarWorkout | null>;
}
