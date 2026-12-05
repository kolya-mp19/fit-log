import { Module } from '@nestjs/common';
import { AdminAccessModule } from '../admin-access/admin-access.module.js';
import { DatabaseModule, providePrismaRepository } from '../database/database.module.js';
import type { ExerciseRepository } from './application/ports/exercise-repository.js';
import { ExerciseCatalog } from './application/exercise-catalog.js';
import { PrismaExerciseRepository } from './infrastructure/persistence/prisma-exercise.repository.js';
import { AdminExercisesController } from './presentation/admin-exercises.controller.js';

export { createExerciseCatalogReader } from './infrastructure/persistence/prisma-exercise.repository.js';

@Module({
  imports: [AdminAccessModule, DatabaseModule],
  controllers: [AdminExercisesController],
  providers: [
    providePrismaRepository(PrismaExerciseRepository),
    {
      provide: ExerciseCatalog,
      inject: [PrismaExerciseRepository],
      useFactory: (repository: ExerciseRepository) => new ExerciseCatalog(repository),
    },
  ],
})
export class ExerciseCatalogModule {}
