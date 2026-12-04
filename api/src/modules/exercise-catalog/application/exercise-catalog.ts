import type {
  ExerciseRepository,
  NewExercise,
} from './ports/exercise-repository.js';

export class ExerciseCatalog {
  constructor(private readonly exercises: ExerciseRepository) {}

  list() {
    return this.exercises.list();
  }

  async create(exercise: NewExercise) {
    if (exercise.isBodyweight && exercise.weightPerSide)
      return 'invalid-weight' as const;
    const saved = await this.exercises.createIfNameAvailable(exercise);
    return saved ?? ('name-taken' as const);
  }
}
