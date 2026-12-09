import { apiClient, requestWithSession } from '../../../api/client';
import type { operations } from '../../../api/contract';

type CompleteResponses = operations['WorkoutsController_complete']['responses'];
export type CompletedWorkout = CompleteResponses[200]['content']['application/json'];
export type CompletionBlocked = Extract<CompleteResponses[400]['content']['application/json'], { code: 'COMPLETION_BLOCKED' }>;
export type CompleteResult =
  | { kind: 'completed'; workout: CompletedWorkout }
  | { kind: 'blocked'; blocked: CompletionBlocked }
  | { kind: 'future-date' }
  | { kind: 'signed-out' }
  | { kind: 'athlete-changed' };
const route = '/api/athletes/{athleteId}/workouts/{workoutId}/complete';

export async function completeWorkout(athleteId: number, workoutId: number): Promise<CompleteResult> {
  const { data, error, response } = await requestWithSession(() =>
    apiClient.POST(route, {
      params: { path: { athleteId: String(athleteId), workoutId } },
    }),
  );

  if (data) {
    return { kind: 'completed', workout: data };
  }

  if (response.status === 401) {
    return { kind: 'signed-out' };
  }

  if (error?.code === 'DIARY_OWNER_CHANGED') {
    return { kind: 'athlete-changed' };
  }

  if (error?.code === 'COMPLETION_FUTURE_DATE') {
    return { kind: 'future-date' };
  }

  if (error?.code === 'COMPLETION_BLOCKED') {
    return { kind: 'blocked', blocked: error };
  }

  throw new Error('Failed to complete workout');
}
