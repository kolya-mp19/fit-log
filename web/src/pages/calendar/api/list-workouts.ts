import { apiClient, requestWithSession } from '../../../api/client';

export async function listWorkouts(athleteId: number, month: string, signal: AbortSignal) {
  const { data, response } = await requestWithSession(
    () =>
      apiClient.GET('/api/athletes/{athleteId}/workouts', {
        params: { path: { athleteId: String(athleteId) }, query: { month } },
        signal,
        cache: 'no-store',
      }),
    signal,
  );

  if (response.status === 401) {
    return null;
  }

  if (response.status === 403) {
    return 'athlete-changed';
  }

  if (!data) {
    throw new Error('Failed to load workouts');
  }

  return data;
}

export type CalendarWorkout = Exclude<Awaited<ReturnType<typeof listWorkouts>>, string | null>[number];
