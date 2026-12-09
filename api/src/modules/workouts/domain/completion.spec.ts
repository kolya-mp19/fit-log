import { expect, it } from 'vitest';
import { findCompletionProblems, type CompletableWorkout } from './completion.js';

const press = {
  id: 9,
  name: 'Жим лёжа',
  unit: 'REPETITIONS',
  weightPerSide: false,
  isBodyweight: false,
  isArchived: false,
} as const;
const plank = { ...press, id: 4, name: 'Планка', unit: 'SECONDS', isBodyweight: true } as const;
const today = '2026-12-09';

function mainEntry(sets: { weightKg: number | null }[], exercise: CompletableWorkout['exercises'][number]['exercise'] = press) {
  return { isWarmup: false, exercise, sets };
}

function workout(overrides: Partial<CompletableWorkout> = {}): CompletableWorkout {
  return { date: today, exercises: [mainEntry([{ weightKg: 60 }])], ...overrides };
}

it('reports a future date without checking the content', () => {
  const problems = findCompletionProblems(workout({ date: '2026-12-10' }), today);
  expect(problems).toEqual([{ reason: 'FUTURE_DATE' }]);
});

it('accepts a workout dated today or earlier with valid main sets', () => {
  expect(findCompletionProblems(workout(), today)).toEqual([]);
  expect(findCompletionProblems(workout({ date: '2026-12-08' }), today)).toEqual([]);
});

it('reports an empty main part when only the warmup has entries', () => {
  const warmup = { isWarmup: true, exercise: plank, sets: [{ weightKg: null }] };
  const problems = findCompletionProblems(workout({ exercises: [warmup] }), today);
  expect(problems).toEqual([{ reason: 'EMPTY_MAIN_PART' }]);
});

it('reports an empty main part when main entries have no sets', () => {
  const problems = findCompletionProblems(workout({ exercises: [mainEntry([])] }), today);
  expect(problems).toEqual([{ reason: 'EMPTY_MAIN_PART' }]);
});

it('reports every main set of a regular exercise without a positive weight', () => {
  const sets = [{ weightKg: 60 }, { weightKg: null }, { weightKg: 55 }, { weightKg: 0 }];
  const problems = findCompletionProblems(workout({ exercises: [mainEntry(sets)] }), today);
  expect(problems).toEqual([
    { reason: 'POSITIVE_WEIGHT_REQUIRED', exerciseId: 9, setIndex: 1 },
    { reason: 'POSITIVE_WEIGHT_REQUIRED', exerciseId: 9, setIndex: 3 },
  ]);
});

it('accepts empty and zero weights of a bodyweight exercise in the main part', () => {
  const sets = [{ weightKg: null }, { weightKg: 0 }, { weightKg: 10 }];
  const problems = findCompletionProblems(workout({ exercises: [mainEntry(sets, plank)] }), today);
  expect(problems).toEqual([]);
});

it('ignores warmup sets of a regular exercise', () => {
  const warmup = { isWarmup: true, exercise: press, sets: [{ weightKg: null }] };
  const problems = findCompletionProblems(workout({ exercises: [warmup, mainEntry([{ weightKg: 60 }])] }), today);
  expect(problems).toEqual([]);
});
