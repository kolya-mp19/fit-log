import type { Prisma } from '../../../../generated/prisma/client.js';
import type { ActiveExerciseReader, ExerciseRepository, NewExercise } from '../../application/ports/exercise-repository.js';

export const catalogFields = {
  id: true,
  name: true,
  unit: true,
  weightPerSide: true,
  isBodyweight: true,
  isArchived: true,
} as const;

export class PrismaExerciseRepository implements ExerciseRepository, ActiveExerciseReader {
  constructor(private readonly prisma: Prisma.TransactionClient) {}

  listActiveExercises(ids?: number[]) {
    return this.prisma.catalogExercise.findMany({
      where: { isArchived: false, id: ids ? { in: ids } : undefined },
      select: catalogFields,
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
    });
  }

  list() {
    return this.prisma.catalogExercise.findMany({
      select: catalogFields,
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
    });
  }

  async createIfNameAvailable(exercise: NewExercise) {
    const [saved] = await this.prisma.catalogExercise.createManyAndReturn({
      data: [exercise],
      skipDuplicates: true,
      select: catalogFields,
    });

    return saved ?? null;
  }

  async archive(id: number) {
    const [archived] = await this.prisma.catalogExercise.updateManyAndReturn({
      where: { id },
      data: { isArchived: true },
      select: catalogFields,
    });

    return archived ?? null;
  }
}

export function createActiveExerciseReader(db: Prisma.TransactionClient): ActiveExerciseReader {
  return new PrismaExerciseRepository(db);
}
