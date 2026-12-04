import { useState } from 'react';
import { apiClient } from '../../../api/client';
import {
  unitLabels,
  weightLabels,
  type CatalogExercise,
  type NewExercise,
} from '../../../entities/catalog-exercise';
import { Button, Form, Input, Select } from '../../../shared/ui-kit';

type ExerciseFormValues = Pick<NewExercise, 'name' | 'unit'> & {
  weight: keyof typeof weightLabels;
};
const units = Object.entries(unitLabels).map(([value, label]) => ({
  value,
  label,
}));
const weights = Object.entries(weightLabels).map(([value, label]) => ({
  value,
  label,
}));
const nameRequired = 'Введите название упражнения.';

function getFieldErrors(
  field: string | number,
  code: string,
): { name: keyof ExerciseFormValues; errors: string[] }[] {
  switch (field) {
    case 'name':
      return [
        {
          name: 'name',
          errors: [
            code === 'EXERCISE_NAME_TAKEN'
              ? 'Упражнение с таким названием уже есть в справочнике.'
              : nameRequired,
          ],
        },
      ];
    case 'unit':
      return [{ name: 'unit', errors: ['Выберите единицу измерения.'] }];
    case 'isBodyweight':
    case 'weightPerSide':
      return [
        {
          name: 'weight',
          errors: [
            code === 'BODYWEIGHT_PER_SIDE'
              ? 'Для упражнения с собственным весом нельзя учитывать вес на каждую сторону.'
              : 'Выберите способ учёта веса.',
          ],
        },
      ];
    default:
      return [];
  }
}

export function CreateExerciseForm({
  onCreated,
  onSessionExpired,
}: {
  onCreated: (exercise: CatalogExercise) => void;
  onSessionExpired: () => void;
}) {
  const [form] = Form.useForm<ExerciseFormValues>();
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);

  async function createExercise({ name, unit, weight }: ExerciseFormValues) {
    if (saving) return;
    setFailed(false);
    setSaving(true);
    try {
      const { data, error } = await apiClient.POST('/api/admin/exercises', {
        body: {
          name: name.trim(),
          unit,
          weightPerSide: weight === 'perSide',
          isBodyweight: weight === 'bodyweight',
        },
      });
      if (data) {
        form.resetFields();
        onCreated(data);
        return;
      }
      if (error?.code === 'UNAUTHORIZED') {
        onSessionExpired();
        return;
      }
      if (
        error?.code === 'VALIDATION_ERROR' ||
        error?.code === 'EXERCISE_NAME_TAKEN'
      ) {
        const fields = error.fieldErrors.flatMap(({ path, code }) =>
          getFieldErrors(path[0], code),
        );
        if (fields.length) {
          form.setFields(fields);
          return;
        }
      }
      setFailed(true);
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Form
      form={form}
      layout="vertical"
      name="new-exercise"
      initialValues={{ unit: 'REPETITIONS', weight: 'total' }}
      disabled={saving}
      onFinish={createExercise}
      scrollToFirstError={{ focus: true }}
    >
      <Form.Item
        name="name"
        label="Название"
        rules={[{ required: true, whitespace: true, message: nameRequired }]}
      >
        <Input />
      </Form.Item>
      <Form.Item name="unit" label="Единица измерения">
        <Select options={units} />
      </Form.Item>
      <Form.Item name="weight" label="Учёт веса">
        <Select options={weights} />
      </Form.Item>
      {failed && (
        <p role="alert">Не удалось создать упражнение. Повторите попытку.</p>
      )}
      <Button type="primary" htmlType="submit" loading={saving}>
        Создать упражнение
      </Button>
    </Form>
  );
}
