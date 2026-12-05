import { apiClient, requestWithSession } from '../../../api/client';
import type { operations } from '../../../api/contract';

type WorkoutEdit = operations['WorkoutsController_edit']['requestBody']['content']['application/json'];
export type SectionAdditions = NonNullable<WorkoutEdit['addedExercises']>;
export type WorkoutDetails = operations['WorkoutsController_edit']['responses'][200]['content']['application/json'];
export type ExerciseError = { section: keyof SectionAdditions; code: string; message: string; exerciseId?: number };
const route = '/api/athletes/{athleteId}/workouts/{workoutId}';

export async function loadWorkout(athleteId: number, workoutId: number, signal: AbortSignal) {
  const { data, error, response } = await requestWithSession(
    () =>
      apiClient.GET(route, {
        params: { path: { athleteId: String(athleteId), workoutId } },
        signal,
        cache: 'no-store',
      }),
    signal,
  );

  if (data && Array.isArray(data.exercises) && Array.isArray(data.availableExercises)) {
    return data;
  }

  if (response.status === 401) {
    return 'signed-out';
  }

  if (error?.code === 'DIARY_OWNER_CHANGED') {
    return 'athlete-changed';
  }

  throw new Error('Failed to load workout');
}

export type WorkoutEditor = Exclude<Awaited<ReturnType<typeof loadWorkout>>, string>;

export async function saveWorkout(athleteId: number, workoutId: number, edit: WorkoutEdit) {
  const { data, error, response } = await requestWithSession(() =>
    apiClient.PATCH(route, {
      params: { path: { athleteId: String(athleteId), workoutId } },
      body: edit,
    }),
  );

  if (data) {
    return data;
  }

  if (response.status === 401) {
    return 'signed-out';
  }

  if (error?.code === 'DIARY_OWNER_CHANGED') {
    return 'athlete-changed';
  }

  if (error?.code === 'VALIDATION_ERROR') {
    const [field] = error.fieldErrors;
    const [key, section, index] = field?.path ?? [];
    if (key === 'title') {
      return 'invalid-title';
    }

    if (key === 'addedExercises' && (section === 'warmup' || section === 'main')) {
      const exerciseId = typeof index === 'number' ? edit.addedExercises?.[section][index] : undefined;
      const message =
        field.code === 'WARMUP_ONLY'
          ? 'Можно добавить только в разминку.'
          : 'Упражнение недоступно. Уберите его из выбора и сохраните изменения.';
      return { section, code: field.code, message, exerciseId } satisfies ExerciseError;
    }
  }

  throw new Error('Failed to save workout');
}
