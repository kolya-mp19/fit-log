import { expect, it, vi } from 'vitest';
import { WorkoutCalendar } from './workout-calendar.js';

it('loads only the signed-in athlete’s selected month across the year boundary', async () => {
  const personalWorkout = {
    id: 5,
    date: '2026-12-31',
    title: 'Ноги',
    isCompleted: false,
  };
  const list = vi.fn().mockResolvedValue([personalWorkout]);
  const calendar = new WorkoutCalendar({ list, create: vi.fn() });
  expect(await calendar.listMonth(23, '2026-12')).toEqual([personalWorkout]);
  expect(list).toHaveBeenCalledWith(
    23,
    new Date('2026-12-01'),
    new Date('2027-01-01'),
  );
});
