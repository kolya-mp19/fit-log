import { expect, it } from 'vitest';
import { createExerciseSchema } from './catalog-exercise.schema.js';

const treadmill = {
  name: '  Беговая дорожка  ',
  unit: 'SECONDS',
  weightPerSide: false,
  isBodyweight: true,
};

it('accepts a timed exercise and trims its name before it enters the catalog', () => {
  expect(createExerciseSchema.parse(treadmill)).toEqual({
    ...treadmill,
    name: 'Беговая дорожка',
  });
});

it.each([
  ['name', '   '],
  ['unit', 'MINUTES'],
  ['weightPerSide', null],
  ['isBodyweight', undefined],
] as const)(
  'reports an invalid %s at the corresponding field',
  (field, value) => {
    const result = createExerciseSchema.safeParse({
      ...treadmill,
      [field]: value,
    });
    expect(result.error?.issues.map((issue) => issue.path)).toEqual([[field]]);
  },
);
