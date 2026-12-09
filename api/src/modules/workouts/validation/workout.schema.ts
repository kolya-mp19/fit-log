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
const workoutSet = z.object({
  quantity: z.int32().positive(),
  weightKg: z.number().nonnegative().max(999999999.9).multipleOf(0.1).nullable(),
});
const setChange = z.object({ isWarmup: z.boolean(), exerciseId: z.int32().positive(), sets: z.array(workoutSet) });

const sectionAdditions = z.array(z.int32().positive()).refine((ids) => new Set(ids).size === ids.length);
export const editWorkoutSchema = createWorkoutSchema.pick({ title: true }).extend({
  note,
  addedExercises: z.object({ warmup: sectionAdditions, main: sectionAdditions }).optional(),
  setChanges: z
    .array(setChange)
    .refine(
      (changes) => new Set(changes.map(({ isWarmup, exerciseId }) => [isWarmup, exerciseId].join(':'))).size === changes.length,
    )
    .optional(),
});
export const workoutDetailsSchema = workoutSchema.extend({
  note,
  exercises: z.array(
    z.object({ isWarmup: z.boolean(), position: z.int(), exercise: catalogExerciseSchema, sets: z.array(workoutSet) }),
  ),
});
export const workoutEditorSchema = workoutDetailsSchema.extend({ availableExercises: z.array(catalogExerciseSchema) });

export const completionFutureDateSchema = z.object({ code: z.literal('COMPLETION_FUTURE_DATE') });
export const completionBlockedSchema = z.object({
  code: z.literal('COMPLETION_BLOCKED'),
  fieldErrors: z.array(z.object({ path: z.array(z.union([z.string(), z.number()])), code: z.string() })),
});
