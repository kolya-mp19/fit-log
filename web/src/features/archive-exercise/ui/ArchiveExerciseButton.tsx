import { useState } from 'react';
import { apiClient } from '../../../api/client';
import type { CatalogExercise } from '../../../entities/catalog-exercise';
import { Button, useErrorToast } from '../../../shared/ui-kit';

interface ArchiveExerciseButtonProps {
  exercise: CatalogExercise;
  onArchived: (exercise: CatalogExercise) => void;
  onSessionExpired: () => void;
}

export function ArchiveExerciseButton({ exercise, onArchived, onSessionExpired }: ArchiveExerciseButtonProps) {
  const [pending, setPending] = useState(false);
  const showError = useErrorToast();

  async function archiveExercise() {
    if (pending) {
      return;
    }

    setPending(true);

    try {
      const { data, response } = await apiClient.PUT('/api/admin/exercises/{exerciseId}/archive', {
        params: { path: { exerciseId: String(exercise.id) } },
      });

      if (data) {
        onArchived(data);
      } else if (response.status === 401) {
        showError('Сессия истекла. Войдите снова.');
        onSessionExpired();
      } else if (response.status === 404) {
        showError('Упражнение не найдено. Обновите страницу.');
      } else {
        throw new Error('Failed to archive exercise');
      }
    } catch {
      showError('Не удалось архивировать упражнение. Повторите попытку.');
    } finally {
      setPending(false);
    }
  }

  return (
    <Button aria-label={`Архивировать упражнение «${exercise.name}»`} loading={pending} onClick={archiveExercise}>
      Архивировать
    </Button>
  );
}
