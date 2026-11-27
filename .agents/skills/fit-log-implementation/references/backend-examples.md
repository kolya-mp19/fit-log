# Примеры backend для Fit Log

Фрагменты адаптированы под JavaScript и предметную область Fit Log. Имена полей и коды ошибок в примерах сверяй с контрактом задачи перед реализацией.

## Модуль, REST и слой валидации

Модуль связывает провайдеры. Контроллер получает атлета из запроса после проверки guard, передаёт тело валидатору и вызывает сервис. `@Dependencies` и `@Bind` показывают явное связывание зависимостей и аргументов в JavaScript.

~~~js
// db.module.js
@Module({ providers: [PrismaService], exports: [PrismaService] })
export class DbModule {}

// workouts.module.js
@Module({
  imports: [DbModule],
  controllers: [WorkoutsController],
  providers: [WorkoutsService, WorkoutsRepository, WorkoutFormValidator],
})
export class WorkoutsModule {}

// workouts.controller.js
@Controller('workouts')
@UseGuards(AthleteGuard)
@Dependencies(WorkoutsService, WorkoutFormValidator)
export class WorkoutsController {
  constructor(workouts, validator) {
    this.workouts = workouts;
    this.validator = validator;
  }

  @Put(':workoutId')
  @Bind(Param('workoutId'), Req(), Body())
  save(workoutId, request, body) {
    const form = this.validator.parse(body);
    return this.workouts.save({ workoutId, athleteId: request.user.id, form });
  }
}
~~~

Импорты Nest, guard и провайдеров опущены. Валидатор возвращает разобранные входные данные или сообщает о проблемах. Например, для черновика `null` допустим, а указанный вес проверяется на формат.

~~~js
function validateDraftWeight(weight, path, fieldErrors) {
  const isDecimal = typeof weight === 'string' && /^\d+(?:\.\d)?$/.test(weight);
  if (weight === null || isDecimal) return;

  fieldErrors.push({ path, message: 'Введите вес с точностью до одного знака после запятой' });
}
~~~

Преобразование ошибки на HTTP-границе даёт клиенту код и путь к полю.

~~~json
{
  "statusCode": 400,
  "code": "VALIDATION_ERROR",
  "message": "Проверьте поля тренировки",
  "fieldErrors": [
    { "path": "mainExercises.0.sets.0.weight", "message": "Введите вес с точностью до одного знака после запятой" }
  ]
}
~~~

## Репозиторий и транзакция

`DbModule` экспортирует провайдер Prisma Client. Репозиторий получает его через Nest DI и управляет транзакцией сохранения. Проверка версии входит в условие обновления, а упражнения и подходы записываются тем же транзакционным клиентом.

~~~js
@Injectable()
@Dependencies(PrismaService)
export class WorkoutsRepository {
  constructor(prisma) {
    this.prisma = prisma;
  }

  save({ workoutId, athleteId, form }) {
    return this.prisma.$transaction(async (tx) => {
      const workout = await tx.workout.findFirst({
        where: { id: workoutId, athleteId },
        select: { completed: true, version: true },
      });

      if (!workout) return { outcome: 'notFound' };
      if (workout.version !== form.version) return { outcome: 'versionConflict' };
      if (workout.completed) return { outcome: 'completed' };

      const changed = await tx.workout.updateMany({
        where: { id: workoutId, athleteId, version: form.version, completed: false },
        data: { note: form.note, version: { increment: 1 } },
      });

      if (changed.count === 0) return { outcome: 'versionConflict' };

      await writeWorkoutContents(tx, workoutId, form);
      return { outcome: 'saved', version: form.version + 1 };
    });
  }
}
~~~

`writeWorkoutContents` обозначает запись разделов, упражнений и подходов через переданный `tx`. Репозиторий возвращает результат операции, сервис трактует его, а HTTP-слой сопоставляет его с публичным контрактом. Ошибка записи содержимого прерывает транзакцию вместе с изменением версии.
