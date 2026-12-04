import { describe, expect, it } from 'vitest';
import {
  createWorkoutSchema,
  editWorkoutSchema,
  monthSchema,
} from './workout.schema.js';

describe('editing a workout', () => {
  const edit = { title: ' Вечер ', note: null, version: 1 };
  it('accepts a cleared note and trims the title', () => {
    expect(editWorkoutSchema.parse(edit)).toEqual({ ...edit, title: 'Вечер' });
  });
  it.each([
    { title: ' ' },
    { note: 123 },
    { note: undefined },
    { version: 0 },
    { version: 1.5 },
    { version: undefined },
  ])('rejects invalid changes %o', (change) => {
    expect(editWorkoutSchema.safeParse({ ...edit, ...change }).success).toBe(
      false,
    );
  });
});

describe('workout input', () => {
  it('accepts a calendar day and trims the workout title', () => {
    expect(
      createWorkoutSchema.parse({ date: '2028-02-29', title: ' Ноги ' }),
    ).toEqual({ date: '2028-02-29', title: 'Ноги' });
  });
  it.each(['', '   ', null, undefined])(
    'rejects a missing or blank title (%s)',
    (title) => {
      expect(
        createWorkoutSchema.safeParse({ date: '2026-12-04', title }).success,
      ).toBe(false);
    },
  );
  it.each(['2026-02-29', '2026-12-04T00:00:00Z', '0000-01-01'])(
    'rejects invalid date %s',
    (date) => {
      expect(
        createWorkoutSchema.safeParse({ date, title: 'Ноги' }).success,
      ).toBe(false);
    },
  );
  it('accepts only real calendar months', () => {
    expect(monthSchema.safeParse('2026-12').success).toBe(true);
    for (const month of ['2026-00', '2026-13', '2026-1', '0000-01'])
      expect(monthSchema.safeParse(month).success).toBe(false);
  });
});
