export const exerciseUnits = ['REPETITIONS', 'SECONDS'] as const;

export interface NewExercise {
  name: string;
  unit: (typeof exerciseUnits)[number];
  weightPerSide: boolean;
  isBodyweight: boolean;
}

export interface CatalogExercise extends NewExercise {
  id: number;
  isArchived: boolean;
}

export interface ExerciseRepository {
  list(): Promise<CatalogExercise[]>;
  createIfNameAvailable(exercise: NewExercise): Promise<CatalogExercise | null>;
}
