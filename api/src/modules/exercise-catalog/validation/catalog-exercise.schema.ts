import { z } from 'zod';
import { exerciseUnits } from '../application/ports/exercise-repository.js';

export const exerciseIdSchema = z
  .string()
  .regex(/^\d+$/)
  .transform(Number)
  .pipe(z.int32().positive());

export const createExerciseSchema = z.object({
  name: z.string().trim().min(1),
  unit: z.enum(exerciseUnits),
  weightPerSide: z.boolean(),
  isBodyweight: z.boolean(),
});

export const catalogExerciseSchema = createExerciseSchema.extend({
  id: z.int().positive(),
  isArchived: z.boolean(),
});
