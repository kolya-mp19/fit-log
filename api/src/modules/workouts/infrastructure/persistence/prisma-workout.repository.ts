import type { PrismaService } from '../../../database/prisma.service.js';
import type { Prisma } from '../../../../generated/prisma/client.js';
import type { ExerciseCatalogReader } from '../../../exercise-catalog/index.js';
import type {
  NewWorkout,
  WorkoutCompletionTransaction,
  WorkoutEditTransaction,
  WorkoutRepository,
} from '../../application/ports/workout-repository.js';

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
    select: {
      isWarmup: true,
      position: true,
      exerciseId: true,
      sets: { orderBy: { position: 'asc' }, select: { quantity: true, weightKg: true } },
    },
  },
} satisfies Prisma.WorkoutSessionSelect;

function toCalendarWorkout<T extends { date: Date }>({ date, ...row }: T) {
  return { ...row, date: date.toISOString().slice(0, 10) };
}

async function loadWorkoutDetails(
  row: Prisma.WorkoutSessionGetPayload<{ select: typeof detailsFields }>,
  catalog: ExerciseCatalogReader,
) {
  const { exercises, ...workout } = row;
  const exerciseIds = [...new Set(exercises.map((entry) => entry.exerciseId))];
  const catalogExercises = await catalog.findExercisesByIds(exerciseIds);
  const exercisesById = new Map(catalogExercises.map((exercise) => [exercise.id, exercise]));

  return {
    ...toCalendarWorkout(workout),
    exercises: exercises.map(({ exerciseId, sets, ...entry }) => {
      const exercise = exercisesById.get(exerciseId);
      if (!exercise) {
        throw new Error(`Missing catalog exercise ${exerciseId} for workout ${row.id}`);
      }

      return {
        ...entry,
        exercise,
        sets: sets.map(({ quantity, weightKg }) => ({ quantity, weightKg: weightKg?.toNumber() ?? null })),
      };
    }),
  };
}

async function findOwnedWorkout(db: Prisma.TransactionClient, catalog: ExerciseCatalogReader, athleteId: number, id: number) {
  const row = await db.workoutSession.findUnique({
    where: { id, athleteId },
    select: detailsFields,
  });

  return row ? loadWorkoutDetails(row, catalog) : null;
}

export class PrismaWorkoutRepository implements WorkoutRepository {
  readonly catalog: ExerciseCatalogReader;

  constructor(
    private readonly prisma: PrismaService,
    private readonly createCatalogReader: (db: Prisma.TransactionClient) => ExerciseCatalogReader,
  ) {
    this.catalog = createCatalogReader(prisma);
  }

  findOwned(athleteId: number, id: number) {
    return this.prisma.$transaction((db) => findOwnedWorkout(db, this.createCatalogReader(db), athleteId, id), {
      isolationLevel: 'RepeatableRead',
    });
  }

  editTransaction<T>(run: (tx: WorkoutEditTransaction) => Promise<T>) {
    return this.prisma.$transaction((db) => {
      const catalog = this.createCatalogReader(db);
      return run({
        async updateUnfinished(athleteId, id, edit) {
          // Запись родителя сериализует добавления до чтения последних позиций разделов.
          const updated = await db.workoutSession.updateMany({
            where: { id, athleteId, isCompleted: false },
            data: { title: edit.title, note: edit.note || null },
          });

          if (!updated.count) {
            return null;
          }

          return findOwnedWorkout(db, catalog, athleteId, id);
        },
        catalog,
        async saveExercises(workoutId, additions, changes) {
          if (additions.length) {
            const data = additions.map(({ exercise, position, isWarmup }) => ({
              workoutId,
              exerciseId: exercise.id,
              position,
              isWarmup,
            }));
            await db.workoutExerciseEntry.createMany({ data });
          }

          for (const { exerciseId, isWarmup, sets } of changes) {
            const entry = await db.workoutExerciseEntry.update({
              where: { workoutId_isWarmup_exerciseId: { workoutId, isWarmup, exerciseId } },
              data: { sets: { deleteMany: {} } },
              select: { id: true },
            });

            if (sets.length) {
              const data = sets.map((set, position) => ({ ...set, position, exerciseEntryId: entry.id }));
              await db.workoutSet.createMany({ data });
            }
          }

          const workout = await db.workoutSession.findUniqueOrThrow({ where: { id: workoutId }, select: detailsFields });
          return loadWorkoutDetails(workout, catalog);
        },
      });
    });
  }

  completeTransaction<T>(run: (tx: WorkoutCompletionTransaction) => Promise<T>) {
    return this.prisma.$transaction(
      (db) => {
        const catalog = this.createCatalogReader(db);
        return run({
          loadOwned: (athleteId, id) => findOwnedWorkout(db, catalog, athleteId, id),
          async markCompleted(athleteId, id) {
            // Условное обновление защищает отметку от повторного запроса и гонки с редактированием.
            const updated = await db.workoutSession.updateMany({
              where: { id, athleteId, isCompleted: false },
              data: { isCompleted: true },
            });

            if (!updated.count) {
              return null;
            }

            return findOwnedWorkout(db, catalog, athleteId, id);
          },
        });
      },
      { isolationLevel: 'RepeatableRead' },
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
