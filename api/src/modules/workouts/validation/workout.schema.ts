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
