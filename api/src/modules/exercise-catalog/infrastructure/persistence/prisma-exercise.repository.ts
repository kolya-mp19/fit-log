import type { PrismaService } from '../../../database/prisma.service.js';
import type {
  ExerciseRepository,
  NewExercise,
} from '../../application/ports/exercise-repository.js';

const catalogFields = {
  id: true,
  name: true,
  unit: true,
  weightPerSide: true,
  isBodyweight: true,
  isArchived: true,
} as const;

export class PrismaExerciseRepository implements ExerciseRepository {
  constructor(private readonly prisma: PrismaService) {}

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
