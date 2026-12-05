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

export interface ActiveExerciseReader {
  listActiveExercises(ids?: number[]): Promise<CatalogExercise[]>;
}

export interface ExerciseCatalogReader extends ActiveExerciseReader {
  findExercisesByIds(ids: number[]): Promise<CatalogExercise[]>;
}

export interface ExerciseRepository {
  list(): Promise<CatalogExercise[]>;
  archive(id: number): Promise<CatalogExercise | null>;
  createIfNameAvailable(exercise: NewExercise): Promise<CatalogExercise | null>;
}
