import { expect, it, vi } from 'vitest';
import { WorkoutCalendar } from './workout-calendar.js';
import type { WorkoutEditTransaction } from './ports/workout-repository.js';
import type { WorkoutEntry } from '../domain/section-additions.js';

const plank = { id: 4, name: 'Планка', unit: 'SECONDS', weightPerSide: false, isBodyweight: true, isArchived: false } as const;
const press = { ...plank, id: 9, name: 'Жим лёжа', unit: 'REPETITIONS', isBodyweight: false } as const;
const archived = { ...press, id: 12, isArchived: true };
const savedWorkout = {
  id: 5,
  date: '2026-12-04',
  isCompleted: false,
  title: 'Вечер',
  note: null,
  exercises: [{ isWarmup: false, position: 7, exercise: archived }],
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
    appendExercises: vi.fn(async (id: number, entries: WorkoutEntry[]) => {
      if (id === savedWorkout.id) {
        exercises = [...exercises, ...entries];
      }
      return readWorkout();
    }),
  };
  const calendar = new WorkoutCalendar({
    list: vi.fn(),
    create: vi.fn(),
    findOwned: async () => readWorkout(),
    catalog,
    editTransaction: (run) => run(tx),
  });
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
    { isWarmup: true, position: 0, exercise: plank },
    { isWarmup: true, position: 1, exercise: press },
    ...savedWorkout.exercises,
    { isWarmup: false, position: 8, exercise: press },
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
  expect(tx.appendExercises).not.toHaveBeenCalled();
});

it('preserves a previously saved entry on retry, even after archival', async () => {
  const { calendar, tx } = editingCalendar();
  const result = await calendar.edit(23, 5, { title: 'Вечер', note: null, addedExercises: { warmup: [], main: [12] } });
  expect(result?.exercises).toEqual(savedWorkout.exercises);
  expect(tx.appendExercises).not.toHaveBeenCalled();
});

it('returns the saved title and note of the owner’s workout', async () => {
  const updateUnfinished: WorkoutEditTransaction['updateUnfinished'] = async (athleteId, id, edit) => {
    if (athleteId !== 23 || id !== 5) {
      return null;
    }

    return { ...edit, id, date: '2026-12-04', isCompleted: false, exercises: [] };
  };

  const calendar = new WorkoutCalendar({
    list: vi.fn(),
    create: vi.fn(),
    findOwned: vi.fn(),
    catalog: { listActiveExercises: vi.fn() },
    editTransaction: (run) => run({ updateUnfinished, catalog: { listActiveExercises: vi.fn() }, appendExercises: vi.fn() }),
  });

  expect(await calendar.edit(23, 5, { title: 'Вечер', note: 'Легко' })).toEqual({
    id: 5,
    date: '2026-12-04',
    isCompleted: false,
    title: 'Вечер',
    note: 'Легко',
    exercises: [],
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
  const calendar = new WorkoutCalendar({
    list,
    create: vi.fn(),
    findOwned: vi.fn(),
    catalog: { listActiveExercises: vi.fn() },
    editTransaction: vi.fn(),
  });

  expect(await calendar.listMonth(23, '2026-12')).toEqual([personalWorkout]);
  expect(list).toHaveBeenCalledWith(23, new Date('2026-12-01'), new Date('2027-01-01'));
});
