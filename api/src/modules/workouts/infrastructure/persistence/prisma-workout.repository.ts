import type { PrismaService } from '../../../database/prisma.service.js';
import type {
  NewWorkout,
  WorkoutRepository,
} from '../../application/ports/workout-repository.js';

const calendarFields = {
  id: true,
  date: true,
  title: true,
  isCompleted: true,
} as const;

function toCalendarWorkout(row: {
  id: number;
  date: Date;
  title: string;
  isCompleted: boolean;
}) {
  return { ...row, date: row.date.toISOString().slice(0, 10) };
}

export class PrismaWorkoutRepository implements WorkoutRepository {
  constructor(private readonly prisma: PrismaService) {}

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
