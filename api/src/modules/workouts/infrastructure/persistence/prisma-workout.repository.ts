import type { PrismaService } from '../../../database/prisma.service.js';
import type { Prisma } from '../../../../generated/prisma/client.js';
import { catalogFields, type ActiveExerciseReader } from '../../../exercise-catalog/index.js';
import type { NewWorkout, WorkoutEditTransaction, WorkoutRepository } from '../../application/ports/workout-repository.js';

const calendarFields = {
  id: true,
  date: true,
  title: true,
  isCompleted: true,
} as const;

const detailsFields = {
  ...calendarFields,
  note: true,
  exercises: {
    orderBy: [{ isWarmup: 'desc' }, { position: 'asc' }],
    select: { isWarmup: true, position: true, exercise: { select: catalogFields } },
  },
} satisfies Prisma.WorkoutSessionSelect;

function toCalendarWorkout<T extends { date: Date }>({ date, ...row }: T) {
  return { ...row, date: date.toISOString().slice(0, 10) };
}

async function findOwnedWorkout(db: Prisma.TransactionClient, athleteId: number, id: number) {
  const row = await db.workoutSession.findUnique({
    where: { id, athleteId },
    select: detailsFields,
  });

  return row ? toCalendarWorkout(row) : null;
}

export class PrismaWorkoutRepository implements WorkoutRepository {
  readonly catalog: ActiveExerciseReader;

  constructor(
    private readonly prisma: PrismaService,
    private readonly createCatalogReader: (db: Prisma.TransactionClient) => ActiveExerciseReader,
  ) {
    this.catalog = createCatalogReader(prisma);
  }

  findOwned(athleteId: number, id: number) {
    return findOwnedWorkout(this.prisma, athleteId, id);
  }

  editTransaction<T>(run: (tx: WorkoutEditTransaction) => Promise<T>) {
    return this.prisma.$transaction((db) =>
      run({
        async updateUnfinished(athleteId, id, edit) {
          // Запись родителя сериализует добавления до чтения последних позиций разделов.
          const updated = await db.workoutSession.updateMany({
            where: { id, athleteId, isCompleted: false },
            data: { title: edit.title, note: edit.note || null },
          });

          if (!updated.count) {
            return null;
          }

          return findOwnedWorkout(db, athleteId, id);
        },
        catalog: this.createCatalogReader(db),
        async appendExercises(workoutId, entries) {
          const data = entries.map(({ exercise, position, isWarmup }) => ({ exerciseId: exercise.id, position, isWarmup }));
          const workout = await db.workoutSession.update({
            where: { id: workoutId },
            data: { exercises: { createMany: { data } } },
            select: detailsFields,
          });

          return toCalendarWorkout(workout);
        },
      }),
    );
  }

  async list(athleteId: number, start: Date, end: Date) {
    const rows = await this.prisma.workoutSession.findMany({
      where: { athleteId, date: { gte: start, lt: end } },
      select: calendarFields,
      orderBy: { date: 'asc' },
    });

    return rows.map(toCalendarWorkout);
  }

  async create(athleteId: number, workout: NewWorkout) {
    const [row] = await this.prisma.workoutSession.createManyAndReturn({
      data: [{ athleteId, title: workout.title, date: new Date(workout.date) }],
      skipDuplicates: true,
      select: calendarFields,
    });

    return row ? toCalendarWorkout(row) : null;
  }
}
