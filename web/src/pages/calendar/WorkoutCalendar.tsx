import { useCallback, useEffect, useState } from 'react';
import dayjs, { type Dayjs } from 'dayjs';
import 'dayjs/locale/ru';
import {
  Button,
  Calendar,
  Modal,
  useErrorToast,
  useSuccessToast,
} from '../../shared/ui-kit';
import { CreateWorkoutForm } from '../../features/create-workout';
import { WorkoutDetailsPanel } from '../../features/edit-workout';
import { listWorkouts, type CalendarWorkout } from './api/list-workouts';
import { CalendarLoading } from './CalendarLoading';
import styles from './WorkoutCalendar.module.css';

const monthFormat = new Intl.DateTimeFormat('ru', {
  month: 'long',
  year: 'numeric',
});
const dateFormat = new Intl.DateTimeFormat('ru', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

export function WorkoutCalendar({ athleteId }: { athleteId: number }) {
  const [day, setDay] = useState(() => dayjs());
  const [revision, setRevision] = useState(0);
  return (
    <WorkoutMonth
      key={day.format('YYYY-MM') + '/' + revision}
      day={day}
      athleteId={athleteId}
      onNavigate={setDay}
      onReload={() => setRevision((value) => value + 1)}
    />
  );
}

function WorkoutMonth({
  athleteId,
  day,
  onNavigate,
  onReload,
}: {
  athleteId: number;
  day: Dayjs;
  onNavigate: (day: Dayjs) => void;
  onReload: () => void;
}) {
  const month = day.format('YYYY-MM');
  const [workouts, setWorkouts] = useState<CalendarWorkout[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [openDate, setOpenDate] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const showError = useErrorToast();
  const showSuccess = useSuccessToast();
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const rows = await listWorkouts(athleteId, month, controller.signal);
        if (controller.signal.aborted) return;
        if (rows === null) window.location.replace('/login');
        else if (rows === 'athlete-changed') window.location.reload();
        else setWorkouts(rows);
      } catch {
        if (controller.signal.aborted) return;
        setFailed(true);
        showError('Не удалось загрузить тренировки за месяц.');
      }
    }
    void load();
    return () => controller.abort();
  }, [athleteId, month, showError]);
  const selectedWorkout = workouts?.find(
    (workout) => workout.date === openDate,
  );
  const updateCalendar = useCallback((workout: CalendarWorkout) => {
    setWorkouts((current) =>
      [
        ...(current ?? []).filter((row) => row.date !== workout.date),
        workout,
      ].sort((a, b) => a.date.localeCompare(b.date)),
    );
  }, []);
  function renderDay(date: Dayjs, { today }: { today: Dayjs }) {
    const key = date.format('YYYY-MM-DD');
    if (!date.isSame(day, 'month'))
      return <span className={styles.outside}>{date.date()}</span>;
    const workout = workouts?.find((row) => row.date === key);
    const label = dateFormat.format(date.toDate());
    return (
      <button
        type="button"
        className={styles.day}
        disabled={!workouts}
        aria-current={date.isSame(today, 'day') ? 'date' : undefined}
        aria-label={
          workout
            ? label + ', ' + workout.title + ', ' + workoutStatus(workout)
            : label
        }
        onClick={() => setOpenDate(key)}
      >
        <span>{date.date()}</span>
        {workout && (
          <span className={styles.dayTitle}>
            {workout.isCompleted && '✓ '}
            {workout.title}
          </span>
        )}
      </button>
    );
  }

  return (
    <section aria-label="Календарь тренировок">
      <Calendar
        value={day}
        fullCellRender={renderDay}
        disabledDate={(date) => !date.isSame(day, 'month')}
        headerRender={() => (
          <div className={styles.monthHeader}>
            <h1 className={styles.month}>{monthFormat.format(day.toDate())}</h1>
            <div className={styles.controls}>
              <Button
                aria-label="Предыдущий месяц"
                onClick={() => onNavigate(day.subtract(1, 'month'))}
              >
                ‹
              </Button>
              <Button onClick={() => onNavigate(dayjs())}>Сегодня</Button>
              <Button
                aria-label="Следующий месяц"
                onClick={() => onNavigate(day.add(1, 'month'))}
              >
                ›
              </Button>
            </div>
          </div>
        )}
      />
      {failed ? (
        <Button onClick={onReload}>Загрузить тренировки ещё раз</Button>
      ) : workouts === null ? (
        <CalendarLoading />
      ) : workouts.length === 0 ? (
        <p className={styles.empty}>
          В этом месяце тренировок пока нет. Выберите дату, чтобы создать
          первую.
        </p>
      ) : (
        <ul className={styles.monthList} aria-label="Тренировки за месяц">
          {workouts.map((workout) => (
            <li key={workout.id}>
              <button type="button" onClick={() => setOpenDate(workout.date)}>
                <time dateTime={workout.date}>
                  {dayjs(workout.date).format('DD.MM')}
                </time>
                <span>{workout.title}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {openDate && (
        <Modal
          open
          closable={!saving}
          keyboard={!saving}
          mask={{ closable: !saving }}
          onCancel={() => setOpenDate(null)}
          footer={null}
          title={dateFormat.format(dayjs(openDate).toDate())}
        >
          {selectedWorkout ? (
            <WorkoutDetailsPanel
              key={selectedWorkout.id}
              athleteId={athleteId}
              workoutId={selectedWorkout.id}
              onLoaded={updateCalendar}
              saving={saving}
              onSavingChange={setSaving}
              onSaved={(updated) => {
                updateCalendar(updated);
                setOpenDate(null);
                showSuccess('Изменения сохранены.');
              }}
            />
          ) : (
            <CreateWorkoutForm
              athleteId={athleteId}
              key={openDate}
              date={openDate}
              onCreated={(created) => {
                updateCalendar(created);
                showSuccess('Тренировка создана.');
              }}
              onReload={onReload}
            />
          )}
        </Modal>
      )}
    </section>
  );
}

function workoutStatus(workout: CalendarWorkout) {
  return workout.isCompleted ? 'Завершена' : 'Не завершена';
}
