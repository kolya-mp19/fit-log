import { Module } from '@nestjs/common';
import { AccountsModule } from '../accounts/accounts.module.js';
import { DatabaseModule, providePrismaRepository } from '../database/database.module.js';
import { createActiveExerciseReader } from '../exercise-catalog/index.js';
import type { WorkoutRepository } from './application/ports/workout-repository.js';
import { WorkoutCalendar } from './application/workout-calendar.js';
import { PrismaWorkoutRepository } from './infrastructure/persistence/prisma-workout.repository.js';
import { WorkoutsController } from './presentation/workouts.controller.js';

@Module({
  imports: [AccountsModule, DatabaseModule],
  controllers: [WorkoutsController],
  providers: [
    providePrismaRepository(PrismaWorkoutRepository, createActiveExerciseReader),
    {
      provide: WorkoutCalendar,
      inject: [PrismaWorkoutRepository],
      useFactory: (repository: WorkoutRepository) => new WorkoutCalendar(repository),
    },
  ],
})
export class WorkoutsModule {}
