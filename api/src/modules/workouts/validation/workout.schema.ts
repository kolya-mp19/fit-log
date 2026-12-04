import { z } from 'zod';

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

export const workoutIdSchema = z.coerce
  .number()
  .int()
  .positive()
  .max(2147483647);
const version = z.int32().positive();
const note = z.string().nullable();

export const editWorkoutSchema = createWorkoutSchema
  .pick({ title: true })
  .extend({ note, version });
export const workoutDetailsSchema = workoutSchema.extend({ note, version });
