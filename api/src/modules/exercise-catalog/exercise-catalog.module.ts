import { Module } from '@nestjs/common';
import { AdminAccessModule } from '../admin-access/admin-access.module.js';
import { DatabaseModule } from '../database/database.module.js';
import { PrismaService } from '../database/prisma.service.js';
import { ExerciseCatalog } from './application/exercise-catalog.js';
import { PrismaExerciseRepository } from './infrastructure/persistence/prisma-exercise.repository.js';
import { AdminExercisesController } from './presentation/admin-exercises.controller.js';

@Module({
  imports: [AdminAccessModule, DatabaseModule],
  controllers: [AdminExercisesController],
  providers: [
    {
      provide: ExerciseCatalog,
      inject: [PrismaService],
      useFactory: (prisma: PrismaService) =>
        new ExerciseCatalog(new PrismaExerciseRepository(prisma)),
    },
  ],
})
export class ExerciseCatalogModule {}
