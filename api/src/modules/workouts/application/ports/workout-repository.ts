export interface NewWorkout {
  date: string;
  title: string;
}
export interface CalendarWorkout extends NewWorkout {
  id: number;
  isCompleted: boolean;
}
export interface WorkoutRepository {
  list(athleteId: number, start: Date, end: Date): Promise<CalendarWorkout[]>;
  create(
    athleteId: number,
    workout: NewWorkout,
  ): Promise<CalendarWorkout | null>;
}
