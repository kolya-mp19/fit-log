import type { PrismaService } from '../../../database/prisma.service.js';
import type {
  NewWorkout,
  WorkoutEdit,
  WorkoutRepository,
} from '../../application/ports/workout-repository.js';

const calendarFields = {
  id: true,
  date: true,
  title: true,
  isCompleted: true,
} as const;

const detailsFields = { ...calendarFields, note: true, version: true } as const;

function toCalendarWorkout<T extends { date: Date }>({ date, ...row }: T) {
  return { ...row, date: date.toISOString().slice(0, 10) };
}

export class PrismaWorkoutRepository implements WorkoutRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findOwned(athleteId: number, id: number) {
    const row = await this.prisma.workoutSession.findUnique({
      where: { id, athleteId },
      select: detailsFields,
    });
    return row ? toCalendarWorkout(row) : null;
  }

  async updateUnfinished(athleteId: number, id: number, edit: WorkoutEdit) {
    const [row] = await this.prisma.workoutSession.updateManyAndReturn({
      where: { id, athleteId, isCompleted: false, version: edit.version },
      data: {
        title: edit.title,
        note: edit.note || null,
        version: { increment: 1 },
      },
      select: detailsFields,
    });
    return row ? toCalendarWorkout(row) : null;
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
