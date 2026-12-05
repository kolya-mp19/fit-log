import { apiClient, requestWithSession } from '../../../api/client';

export async function createWorkout(athleteId: number, date: string, title: string) {
  const { data, error, response } = await requestWithSession(() =>
    apiClient.POST('/api/athletes/{athleteId}/workouts', {
      params: { path: { athleteId: String(athleteId) } },
      body: { date, title },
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

  if (error?.code === 'WORKOUT_DATE_OCCUPIED') {
    return 'occupied';
  }

  if (error?.code === 'VALIDATION_ERROR' && error.fieldErrors.some((field) => field.path[0] === 'title')) {
    return 'invalid-title';
  }

  throw new Error('Failed to create workout');
}
