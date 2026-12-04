import { apiClient, requestWithSession } from '../../../api/client';
import type { operations } from '../../../api/contract';

type WorkoutEdit =
  operations['WorkoutsController_edit']['requestBody']['content']['application/json'];
const route = '/api/athletes/{athleteId}/workouts/{workoutId}';

export async function loadWorkout(
  athleteId: number,
  workoutId: number,
  signal: AbortSignal,
) {
  const { data, error, response } = await requestWithSession(
    () =>
      apiClient.GET(route, {
        params: { path: { athleteId: String(athleteId), workoutId } },
        signal,
        cache: 'no-store',
      }),
    signal,
  );
  if (data) return data;
  if (response.status === 401) return 'signed-out';
  if (error?.code === 'DIARY_OWNER_CHANGED') return 'athlete-changed';
  throw new Error('Failed to load workout');
}

export type WorkoutDetails = Exclude<
  Awaited<ReturnType<typeof loadWorkout>>,
  string
>;

export async function saveWorkout(
  athleteId: number,
  workoutId: number,
  edit: WorkoutEdit,
) {
  const { data, error, response } = await requestWithSession(() =>
    apiClient.PATCH(route, {
      params: { path: { athleteId: String(athleteId), workoutId } },
      body: edit,
    }),
  );
  if (data) return data;
  if (response.status === 401) return 'signed-out';
  if (error?.code === 'DIARY_OWNER_CHANGED') return 'athlete-changed';
  if (error?.code === 'WORKOUT_EDIT_CONFLICT') return 'conflict';
  if (
    error?.code === 'VALIDATION_ERROR' &&
    error.fieldErrors.some((field) => field.path[0] === 'title')
  )
    return 'invalid-title';
  throw new Error('Failed to save workout');
}
