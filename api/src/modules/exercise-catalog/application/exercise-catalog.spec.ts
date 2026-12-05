import { expect, it, vi } from 'vitest';
import { ExerciseCatalog } from './exercise-catalog.js';
import type { CatalogExercise, ExerciseRepository, NewExercise } from './ports/exercise-repository.js';

const exercise: NewExercise = {
  name: 'Беговая дорожка',
  unit: 'SECONDS',
  weightPerSide: false,
  isBodyweight: true,
};

function openCatalog() {
  const entries: CatalogExercise[] = [];
  const repository: ExerciseRepository = {
    list: () => Promise.resolve([...entries]),
    archive: (id) => {
      const entry = entries.find((item) => item.id === id);

      if (entry) {
        entry.isArchived = true;
      }

      return Promise.resolve(entry ?? null);
    },
    createIfNameAvailable: (newExercise) => {
      const saved = {
        ...newExercise,
        id: entries.length + 1,
        isArchived: false,
      };
      entries.push(saved);
      return Promise.resolve(saved);
    },
  };

  return new ExerciseCatalog(repository);
}

it('lists a newly created exercise with its unit and weight settings', async () => {
  const catalog = openCatalog();

  expect(await catalog.list()).toEqual([]);

  const saved = { ...exercise, id: 1, isArchived: false };
  expect(await catalog.create(exercise)).toEqual(saved);
  expect(await catalog.list()).toEqual([saved]);
});

it('rejects per-side weight for bodyweight exercises and keeps the catalog empty', async () => {
  const catalog = openCatalog();

  expect(await catalog.create({ ...exercise, weightPerSide: true })).toBe('invalid-weight');
  expect(await catalog.list()).toEqual([]);
});

it('reports when another exercise already uses the name', async () => {
  const catalog = new ExerciseCatalog({
    list: vi.fn(),
    archive: vi.fn(),
    createIfNameAvailable: () => Promise.resolve(null),
  });

  expect(await catalog.create(exercise)).toBe('name-taken');
});

it('archives by ID and keeps the original settings on repeated requests', async () => {
  const catalog = openCatalog();
  await catalog.create(exercise);

  const archived = { ...exercise, id: 1, isArchived: true };
  expect(await catalog.archive(1)).toEqual(archived);
  expect(await catalog.archive(1)).toEqual(archived);
  expect(await catalog.list()).toEqual([archived]);

  expect(await catalog.archive(2)).toBeNull();
});
