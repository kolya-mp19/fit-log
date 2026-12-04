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
  version: number;
}
export type WorkoutDetails = CalendarWorkout & WorkoutEdit;
export interface WorkoutRepository {
  findOwned(athleteId: number, id: number): Promise<WorkoutDetails | null>;
  updateUnfinished(
    athleteId: number,
    id: number,
    edit: WorkoutEdit,
  ): Promise<WorkoutDetails | null>;
  list(athleteId: number, start: Date, end: Date): Promise<CalendarWorkout[]>;
  create(
    athleteId: number,
    workout: NewWorkout,
  ): Promise<CalendarWorkout | null>;
}
