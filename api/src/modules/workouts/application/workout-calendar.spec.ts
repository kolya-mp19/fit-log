import { expect, it, vi } from 'vitest';
import { WorkoutCalendar } from './workout-calendar.js';
import type { WorkoutRepository } from './ports/workout-repository.js';

it('returns the saved title and note of the owner’s workout', async () => {
  const updateUnfinished: WorkoutRepository['updateUnfinished'] = async (
    athleteId,
    id,
    edit,
  ) => {
    if (athleteId !== 23 || id !== 5) return null;
    return { ...edit, id, date: '2026-12-04', isCompleted: false };
  };
  const calendar = new WorkoutCalendar({
    list: vi.fn(),
    create: vi.fn(),
    findOwned: vi.fn(),
    updateUnfinished,
  });
  expect(await calendar.edit(23, 5, { title: 'Вечер', note: 'Легко' })).toEqual(
    {
      id: 5,
      date: '2026-12-04',
      isCompleted: false,
      title: 'Вечер',
      note: 'Легко',
    },
  );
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
    updateUnfinished: vi.fn(),
  });
  expect(await calendar.listMonth(23, '2026-12')).toEqual([personalWorkout]);
  expect(list).toHaveBeenCalledWith(
    23,
    new Date('2026-12-01'),
    new Date('2027-01-01'),
  );
});
