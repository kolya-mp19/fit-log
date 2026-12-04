import { Module } from '@nestjs/common';
import { AccountsModule } from '../accounts/accounts.module.js';
import { DatabaseModule } from '../database/database.module.js';
import { PrismaService } from '../database/prisma.service.js';
import { WorkoutCalendar } from './application/workout-calendar.js';
import { PrismaWorkoutRepository } from './infrastructure/persistence/prisma-workout.repository.js';
import { WorkoutsController } from './presentation/workouts.controller.js';

@Module({
  imports: [AccountsModule, DatabaseModule],
  controllers: [WorkoutsController],
  providers: [
    {
      provide: WorkoutCalendar,
      inject: [PrismaService],
      useFactory: (prisma: PrismaService) =>
        new WorkoutCalendar(new PrismaWorkoutRepository(prisma)),
    },
  ],
})
export class WorkoutsModule {}
