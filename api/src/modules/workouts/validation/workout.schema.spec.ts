import { describe, expect, it } from 'vitest';
import { createWorkoutSchema, editWorkoutSchema, monthSchema } from './workout.schema.js';

describe('editing a workout', () => {
  const edit = { title: ' Вечер ', note: null };

  it('accepts ordered sets and rejects values outside the stored numeric ranges', () => {
    const change = {
      isWarmup: false,
      exerciseId: 9,
      sets: [
        { quantity: 8, weightKg: 32.5 },
        { quantity: 1, weightKg: null },
      ],
    };
    expect(editWorkoutSchema.parse({ ...edit, setChanges: [change] })).toMatchObject({ setChanges: [change] });

    for (const set of [
      { quantity: 0, weightKg: null },
      { quantity: 1.5, weightKg: null },
      { quantity: 2147483648, weightKg: null },
      { quantity: 2, weightKg: -1 },
      { quantity: 2, weightKg: 32.55 },
      { quantity: 2, weightKg: 1000000000 },
    ]) {
      expect(editWorkoutSchema.safeParse({ ...edit, setChanges: [{ ...change, sets: [set] }] }).success).toBe(false);
    }
  });

  it('accepts ordered additions to both sections and rejects repeated or invalid ids within a section', () => {
    const addedExercises = { warmup: [2, 1], main: [1] };
    expect(editWorkoutSchema.parse({ ...edit, addedExercises }).addedExercises).toEqual(addedExercises);

    for (const main of [[1, 1], [0], [1.5], ['1'], [2147483648]]) {
      expect(editWorkoutSchema.safeParse({ ...edit, addedExercises: { warmup: [], main } }).success).toBe(false);
    }
  });

  it('accepts a cleared note and trims the title', () => {
    expect(editWorkoutSchema.parse(edit)).toEqual({ ...edit, title: 'Вечер' });
  });

  it.each([{ title: ' ' }, { note: 123 }, { note: undefined }])('rejects invalid changes %o', (change) => {
    expect(editWorkoutSchema.safeParse({ ...edit, ...change }).success).toBe(false);
  });
});

describe('workout input', () => {
  it('accepts a calendar day and trims the workout title', () => {
    expect(createWorkoutSchema.parse({ date: '2028-02-29', title: ' Ноги ' })).toEqual({ date: '2028-02-29', title: 'Ноги' });
  });

  it.each(['', '   ', null, undefined])('rejects a missing or blank title (%s)', (title) => {
    expect(createWorkoutSchema.safeParse({ date: '2026-12-04', title }).success).toBe(false);
  });

  it.each(['2026-02-29', '2026-12-04T00:00:00Z', '0000-01-01'])('rejects invalid date %s', (date) => {
    expect(createWorkoutSchema.safeParse({ date, title: 'Ноги' }).success).toBe(false);
  });

  it('accepts only real calendar months', () => {
    expect(monthSchema.safeParse('2026-12').success).toBe(true);

    for (const month of ['2026-00', '2026-13', '2026-1', '0000-01']) {
      expect(monthSchema.safeParse(month).success).toBe(false);
    }
  });
});
