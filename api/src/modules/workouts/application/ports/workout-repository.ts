import type { ActiveExerciseReader } from '../../../exercise-catalog/index.js';
import type { WorkoutEntry } from '../../domain/section-additions.js';
import type { SetChange } from '../../domain/workout-sets.js';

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
  setChanges?: SetChange[];
}

export interface WorkoutDetails extends CalendarWorkout {
  note: string | null;
  exercises: WorkoutEntry[];
}

export interface WorkoutEditTransaction {
  updateUnfinished(athleteId: number, id: number, edit: WorkoutEdit): Promise<WorkoutDetails | null>;
  catalog: ActiveExerciseReader;
  saveExercises(workoutId: number, additions: WorkoutEntry[], changes: SetChange[]): Promise<WorkoutDetails>;
}

export interface WorkoutCompletionTransaction {
  loadOwned(athleteId: number, id: number): Promise<WorkoutDetails | null>;
  markCompleted(athleteId: number, id: number): Promise<WorkoutDetails | null>;
}

export interface WorkoutRepository {
  findOwned(athleteId: number, id: number): Promise<WorkoutDetails | null>;
  catalog: ActiveExerciseReader;
  editTransaction<T>(run: (tx: WorkoutEditTransaction) => Promise<T>): Promise<T>;
  completeTransaction<T>(run: (tx: WorkoutCompletionTransaction) => Promise<T>): Promise<T>;
  list(athleteId: number, start: Date, end: Date): Promise<CalendarWorkout[]>;
  create(athleteId: number, workout: NewWorkout): Promise<CalendarWorkout | null>;
}
