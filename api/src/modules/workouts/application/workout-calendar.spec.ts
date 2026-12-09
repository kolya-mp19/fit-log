import { expect, it, vi } from 'vitest';
import { WorkoutCalendar } from './workout-calendar.js';
import type { WorkoutDetails, WorkoutEditTransaction } from './ports/workout-repository.js';
import { WorkoutNotCompletable } from '../domain/completion.js';
import type { WorkoutEntry } from '../domain/section-additions.js';
import type { SetChange } from '../domain/workout-sets.js';

const plank = { id: 4, name: 'Планка', unit: 'SECONDS', weightPerSide: false, isBodyweight: true, isArchived: false } as const;
const press = { ...plank, id: 9, name: 'Жим лёжа', unit: 'REPETITIONS', isBodyweight: false } as const;
const archived = { ...press, id: 12, isArchived: true };
const savedWorkout = {
  id: 5,
  date: '2026-12-04',
  isCompleted: false,
  title: 'Вечер',
  note: null,
  exercises: [{ isWarmup: false, position: 7, exercise: archived, sets: [] }],
};

function editingCalendar() {
  let exercises: WorkoutEntry[] = [...savedWorkout.exercises];
  const catalog = { listActiveExercises: vi.fn().mockResolvedValue([press, plank]) };
  const readWorkout = () => ({
    ...savedWorkout,
    exercises: exercises.toSorted((a, b) => Number(b.isWarmup) - Number(a.isWarmup) || a.position - b.position),
  });
  const tx = {
    updateUnfinished: vi.fn(async () => readWorkout()),
    catalog,
    saveExercises: vi.fn(async (id: number, entries: WorkoutEntry[], changes: SetChange[]) => {
      if (id === savedWorkout.id) {
        exercises = [...exercises, ...entries].map((entry) => {
          const change = changes.find((item) => item.isWarmup === entry.isWarmup && item.exerciseId === entry.exercise.id);
          return change ? { ...entry, sets: change.sets } : entry;
        });
      }
      return readWorkout();
    }),
  };
  const calendar = new WorkoutCalendar(
    {
      list: vi.fn(),
      create: vi.fn(),
      findOwned: async () => readWorkout(),
      catalog,
      editTransaction: (run) => run(tx),
      completeTransaction: vi.fn(),
    },
    () => '2026-12-09',
  );
  return { calendar, tx };
}

const completableWorkout: WorkoutDetails = {
  id: 5,
  date: '2026-12-09',
  isCompleted: false,
  title: 'Вечер',
  note: null,
  exercises: [{ isWarmup: false, position: 0, exercise: press, sets: [{ quantity: 8, weightKg: 60 }] }],
};

function completingCalendar(workout: WorkoutDetails | null, options: { today?: string; marked?: WorkoutDetails | null } = {}) {
  const tx = {
    loadOwned: vi.fn(async () => workout),
    markCompleted: vi.fn(async () =>
      options.marked !== undefined ? options.marked : workout && { ...workout, isCompleted: true },
    ),
  };
  const calendar = new WorkoutCalendar(
    {
      list: vi.fn(),
      create: vi.fn(),
      findOwned: vi.fn(),
      catalog: { listActiveExercises: vi.fn() },
      editTransaction: vi.fn(),
      completeTransaction: (run) => run(tx),
    },
    () => options.today ?? '2026-12-09',
  );
  return { calendar, tx };
}

it('appends exercises in selection order, preserves archived rows and allows repetitions in both sections', async () => {
  const { calendar } = editingCalendar();
  const updated = await calendar.edit(23, 5, {
    title: 'Вечер',
    note: null,
    addedExercises: { warmup: [4, 9], main: [9] },
  });
  expect(updated?.exercises).toEqual([
    { isWarmup: true, position: 0, exercise: plank, sets: [] },
    { isWarmup: true, position: 1, exercise: press, sets: [] },
    ...savedWorkout.exercises,
    { isWarmup: false, position: 8, exercise: press, sets: [] },
  ]);
  expect((await calendar.findOwned(23, 5))?.exercises).toEqual(updated?.exercises);
});

it.each([
  [4, 'WARMUP_ONLY'],
  [99, 'EXERCISE_UNAVAILABLE'],
] as const)('rejects invalid main exercise %s before appending any row', async (id, reason) => {
  const { calendar, tx } = editingCalendar();
  await expect(
    calendar.edit(23, 5, {
      title: 'Вечер',
      note: null,
      addedExercises: { warmup: [4], main: [9, id] },
    }),
  ).rejects.toMatchObject({ section: 'main', index: 1, reason });
  expect(tx.saveExercises).not.toHaveBeenCalled();
});

it('preserves a previously saved entry on retry, even after archival', async () => {
  const { calendar, tx } = editingCalendar();
  const result = await calendar.edit(23, 5, { title: 'Вечер', note: null, addedExercises: { warmup: [], main: [12] } });
  expect(result?.exercises).toEqual(savedWorkout.exercises);
  expect(tx.saveExercises).not.toHaveBeenCalled();
});

it('returns the saved title and note of the owner’s workout', async () => {
  const updateUnfinished: WorkoutEditTransaction['updateUnfinished'] = async (athleteId, id, edit) => {
    if (athleteId !== 23 || id !== 5) {
      return null;
    }

    return { ...edit, id, date: '2026-12-04', isCompleted: false, exercises: [] };
  };

  const calendar = new WorkoutCalendar(
    {
      list: vi.fn(),
      create: vi.fn(),
      findOwned: vi.fn(),
      catalog: { listActiveExercises: vi.fn() },
      editTransaction: (run) => run({ updateUnfinished, catalog: { listActiveExercises: vi.fn() }, saveExercises: vi.fn() }),
      completeTransaction: vi.fn(),
    },
    () => '2026-12-09',
  );

  expect(await calendar.edit(23, 5, { title: 'Вечер', note: 'Легко' })).toEqual({
    id: 5,
    date: '2026-12-04',
    isCompleted: false,
    title: 'Вечер',
    note: 'Легко',
    exercises: [],
  });
});

it('replaces only the edited set list, including on retry and when clearing the last set', async () => {
  const { calendar } = editingCalendar();
  const edit = { title: 'Жим', note: null };
  const planned = {
    isWarmup: false,
    exerciseId: 9,
    sets: [
      { quantity: 8, weightKg: 30 },
      { quantity: 10, weightKg: null },
    ],
  };
  const warmup = { ...planned, isWarmup: true, sets: [{ quantity: 12, weightKg: null }] };
  await calendar.edit(23, 5, { ...edit, addedExercises: { warmup: [9], main: [9] }, setChanges: [warmup, planned] });
  const actual = { ...planned, sets: [{ quantity: 6, weightKg: 32.5 }] };
  await calendar.edit(23, 5, { ...edit, setChanges: [actual] });
  await calendar.edit(23, 5, { ...edit, setChanges: [actual] });
  const reopened = await calendar.findOwned(23, 5);
  expect(reopened?.exercises.map((entry) => entry.sets)).toEqual([warmup.sets, [], actual.sets]);

  const cleared = await calendar.edit(23, 5, { ...edit, setChanges: [{ ...actual, sets: [] }] });
  expect(cleared?.exercises.map((entry) => entry.sets)).toEqual([warmup.sets, [], []]);
});

it('checks zero weight against the catalog and rejects sets for an absent exercise row', async () => {
  const { calendar } = editingCalendar();
  const edit = { title: 'Вечер', note: null };
  const bodyweight = { isWarmup: true, exerciseId: 4, sets: [{ quantity: 30, weightKg: 0 }] };
  const result = await calendar.edit(23, 5, { ...edit, addedExercises: { warmup: [4], main: [] }, setChanges: [bodyweight] });
  expect(result?.exercises[0].sets).toEqual(bodyweight.sets);
  await expect(
    calendar.edit(23, 5, { ...edit, setChanges: [{ ...bodyweight, isWarmup: false, exerciseId: 12 }] }),
  ).rejects.toMatchObject({ reason: 'POSITIVE_WEIGHT_REQUIRED', changeIndex: 0, setIndex: 0 });
  await expect(calendar.edit(23, 5, { ...edit, setChanges: [{ ...bodyweight, isWarmup: false }] })).rejects.toMatchObject({
    reason: 'ENTRY_NOT_FOUND',
    changeIndex: 0,
  });
});

it('loads only the signed-in athlete’s selected month across the year boundary', async () => {
  const personalWorkout = {
    id: 5,
    date: '2026-12-31',
    title: 'Ноги',
    isCompleted: false,
  };

  const list = vi.fn().mockResolvedValue([personalWorkout]);
  const calendar = new WorkoutCalendar(
    {
      list,
      create: vi.fn(),
      findOwned: vi.fn(),
      catalog: { listActiveExercises: vi.fn() },
      editTransaction: vi.fn(),
      completeTransaction: vi.fn(),
    },
    () => '2026-12-09',
  );

  expect(await calendar.listMonth(23, '2026-12')).toEqual([personalWorkout]);
  expect(list).toHaveBeenCalledWith(23, new Date('2026-12-01'), new Date('2027-01-01'));
});

it('marks the owner workout completed and returns the updated details', async () => {
  const { calendar, tx } = completingCalendar(completableWorkout);

  expect(await calendar.complete(23, 5)).toEqual({ ...completableWorkout, isCompleted: true });
  expect(tx.markCompleted).toHaveBeenCalledWith(23, 5);
});

it('returns null when the athlete does not own the workout', async () => {
  const { calendar, tx } = completingCalendar(null);

  expect(await calendar.complete(23, 5)).toBeNull();
  expect(tx.markCompleted).not.toHaveBeenCalled();
});

it('throws before marking when a main set lacks a positive weight', async () => {
  const workout = {
    ...completableWorkout,
    exercises: [{ isWarmup: false, position: 0, exercise: press, sets: [{ quantity: 8, weightKg: null }] }],
  };
  const { calendar, tx } = completingCalendar(workout);

  const rejected = calendar.complete(23, 5);
  await expect(rejected).rejects.toBeInstanceOf(WorkoutNotCompletable);
  await expect(rejected).rejects.toMatchObject({
    problems: [{ reason: 'POSITIVE_WEIGHT_REQUIRED', exerciseId: 9, setIndex: 0 }],
  });
  expect(tx.markCompleted).not.toHaveBeenCalled();
});

it('rejects a workout dated after the current local date', async () => {
  const { calendar, tx } = completingCalendar(completableWorkout, { today: '2026-12-08' });

  await expect(calendar.complete(23, 5)).rejects.toMatchObject({ problems: [{ reason: 'FUTURE_DATE' }] });
  expect(tx.markCompleted).not.toHaveBeenCalled();
});

it('returns null when the conditional mark finds no unfinished workout', async () => {
  const { calendar } = completingCalendar(completableWorkout, { marked: null });

  expect(await calendar.complete(23, 5)).toBeNull();
});
