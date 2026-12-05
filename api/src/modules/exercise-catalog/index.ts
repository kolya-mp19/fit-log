export type { ActiveExerciseReader, CatalogExercise } from './application/ports/exercise-repository.js';
export { catalogFields, createActiveExerciseReader } from './infrastructure/persistence/prisma-exercise.repository.js';
export { catalogExerciseSchema } from './validation/catalog-exercise.schema.js';
