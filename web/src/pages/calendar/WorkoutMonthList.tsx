import dayjs from 'dayjs';
import { Button } from '../../shared/ui-kit';
import type { CalendarWorkout } from './api/list-workouts';
import { CalendarLoading } from './CalendarLoading';
import styles from './WorkoutMonthList.module.css';

type WorkoutMonthListProps = {
  workouts: CalendarWorkout[] | null;
  failed: boolean;
  onReload: () => void;
  onOpenDate: (date: string) => void;
};

export function WorkoutMonthList({ workouts, failed, onReload, onOpenDate }: WorkoutMonthListProps) {
  if (failed) {
    return <Button onClick={onReload}>Загрузить тренировки ещё раз</Button>;
  }

  if (workouts === null) {
    return <CalendarLoading />;
  }

  if (workouts.length === 0) {
    return <p className={styles.empty}>В этом месяце тренировок пока нет. Выберите дату, чтобы создать первую.</p>;
  }

  return (
    <ul className={styles.monthList} aria-label="Тренировки за месяц">
      {workouts.map((workout) => (
        <li key={workout.id}>
          <button type="button" onClick={() => onOpenDate(workout.date)}>
            <time dateTime={workout.date}>{dayjs(workout.date).format('DD.MM')}</time>
            <span>{workout.title}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
