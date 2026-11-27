# Примеры frontend для Fit Log

Фрагменты показывают разделение формы, запроса и адаптивной вёрстки. Поля и коды ошибок приведены в тех же обозначениях, что и в [примере backend](backend-examples.md).

## Переиспользуемая форма

Одна форма может принимать начальные данные новой или существующей тренировки. Сценарий страницы передаёт обработчик сохранения. React Hook Form хранит значения, состояния отправки и ошибки, а Ant Design отображает поле.

~~~jsx
import { Button, Form, Input } from 'antd';
import { Controller, useFieldArray, useForm } from 'react-hook-form';

export function WorkoutSetsForm({ initialValues, onSave }) {
  const { control, handleSubmit, setError, formState } = useForm({
    defaultValues: initialValues,
  });
  const setList = 'mainExercises.0.sets';
  const { fields } = useFieldArray({ control, name: setList });

  const submit = handleSubmit(async (values) => {
    try {
      await onSave(values);
    } catch (error) {
      if (error.code === 'VALIDATION_ERROR' && error.fieldErrors?.length) {
        for (const { path, message } of error.fieldErrors) {
          setError(path, { type: 'server', message });
        }
        return;
      }
      setError('root.server', { message: error.message });
    }
  });

  return (
    <form onSubmit={submit}>
      {fields.map((row, index) => (
        <Controller
          key={row.id}
          control={control}
          name={`${setList}.${index}.weight`}
          render={({ field, fieldState }) => (
            <Form.Item
              label="Вес, кг"
              htmlFor={`weight-${row.id}`}
              help={fieldState.error?.message}
              validateStatus={fieldState.invalid ? 'error' : undefined}
            >
              <Input {...field} id={`weight-${row.id}`} inputMode="decimal" />
            </Form.Item>
          )}
        />
      ))}
      {formState.errors.root?.server && <p role="alert">{formState.errors.root.server.message}</p>}
      <Button htmlType="submit" loading={formState.isSubmitting}>Сохранить</Button>
    </form>
  );
}
~~~

Здесь показан редактируемый список подходов одного упражнения. `row.id` нужен для рендера, а идентификатор записи в БД хранится в отдельном поле формы. При загрузке другой записи обновляй начальные данные и версию вместе. Обработчик страницы собирает полный запрос. В этом примере пустой вес становится `null`, а `27,5` — строкой `27.5`.

~~~js
function normalizeWeight(input) {
  const value = (input ?? '').trim();
  return value === '' ? null : value.replace(',', '.');
}
~~~

## HTTP-клиент и запросы области

Общий транспорт сохраняет HTTP-статус и детали ошибки. Функция области задаёт маршрут и формат запроса. Продление входа использует правила технического плана и подключается в том же HTTP-слое.

~~~js
export async function requestApi(path, options) {
  const response = await fetch(`/api${path}`, { credentials: 'same-origin', ...options });

  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    const error = new Error(payload?.message ?? 'Запрос не выполнен');
    error.status = response.status;
    error.code = payload?.code;
    error.fieldErrors = payload?.fieldErrors;
    throw error;
  }

  return response.status === 204 ? null : response.json();
}

export function saveWorkout(workoutId, request) {
  return requestApi(`/workouts/${encodeURIComponent(workoutId)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });
}
~~~

Экран различает загрузку, ошибку и пустой результат. При смене даты или упражнения отмени предыдущий запрос через уже переданный `AbortSignal` либо проверь, что полученный ответ всё ещё относится к выбранному состоянию.

## Вёрстка от узкого экрана

Сетка полей начинает с одной колонки. На широком экране поля можно разместить рядом. Граница медиазапроса здесь служит примером, а контрольная ширина для приёмки определена в `UI-01`.

~~~css
.setFields {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 0.75rem;
}

@media (min-width: 48rem) {
  .setFields {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
~~~
