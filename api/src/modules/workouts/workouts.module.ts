import { Module } from '@nestjs/common';
import { AccountsModule } from '../accounts/accounts.module.js';
import { DatabaseModule, providePrismaRepository } from '../database/database.module.js';
import { createExerciseCatalogReader } from '../exercise-catalog/exercise-catalog.module.js';
import type { WorkoutRepository } from './application/ports/workout-repository.js';
import { WorkoutCalendar } from './application/workout-calendar.js';
import { PrismaWorkoutRepository } from './infrastructure/persistence/prisma-workout.repository.js';
import { WorkoutsController } from './presentation/workouts.controller.js';

// Fit Log работает на машине атлета, поэтому локальная дата сервера совпадает с его календарём.
function currentLocalDate() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');

  return `${now.getFullYear()}-${month}-${day}`;
}

@Module({
  imports: [AccountsModule, DatabaseModule],
  controllers: [WorkoutsController],
  providers: [
    providePrismaRepository(PrismaWorkoutRepository, createExerciseCatalogReader),
    {
      provide: WorkoutCalendar,
      inject: [PrismaWorkoutRepository],
      useFactory: (repository: WorkoutRepository) => new WorkoutCalendar(repository, currentLocalDate),
    },
  ],
})
export class WorkoutsModule {}
