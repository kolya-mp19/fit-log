import { z } from 'zod';
import { catalogExerciseSchema } from '../../exercise-catalog/index.js';

const calendarDate = z.iso.date().refine((value) => !value.startsWith('0000-'));
export const monthSchema = z.string().regex(/^(?!0000)\d{4}-(0[1-9]|1[0-2])$/);

export const createWorkoutSchema = z.object({
  date: calendarDate,
  title: z.string().trim().min(1),
});

export const workoutSchema = z.object({
  id: z.int().positive(),
  date: calendarDate,
  title: z.string(),
  isCompleted: z.boolean(),
});

export const workoutIdSchema = z.coerce.number().int().positive().max(2147483647);
const note = z.string().nullable();

const sectionAdditions = z.array(z.int32().positive()).refine((ids) => new Set(ids).size === ids.length);
export const editWorkoutSchema = createWorkoutSchema.pick({ title: true }).extend({
  note,
  addedExercises: z.object({ warmup: sectionAdditions, main: sectionAdditions }).optional(),
});
export const workoutDetailsSchema = workoutSchema.extend({
  note,
  exercises: z.array(z.object({ isWarmup: z.boolean(), position: z.int(), exercise: catalogExerciseSchema })),
});
export const workoutEditorSchema = workoutDetailsSchema.extend({ availableExercises: z.array(catalogExerciseSchema) });
