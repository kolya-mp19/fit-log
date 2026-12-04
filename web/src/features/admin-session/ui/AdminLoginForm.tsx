import { useState } from 'react';
import { apiClient } from '../../../api/client';
import type { paths } from '../../../api/contract';
import { Button, Form, Input } from '../../../shared/ui-kit';

type Credentials =
  paths['/api/admin/login']['post']['requestBody']['content']['application/json'];
const fieldMessages = { login: 'Введите логин.', password: 'Введите пароль.' };

export function AdminLoginForm({ expired }: { expired: boolean }) {
  const [form] = Form.useForm<Credentials>();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');

  async function logIn({ login, password }: Credentials) {
    if (pending) return;
    setMessage('');
    setPending(true);
    try {
      const { error, response } = await apiClient.POST('/api/admin/login', {
        body: { login: login.trim(), password },
      });
      if (response.ok) {
        window.location.reload();
        return;
      }
      if (error?.code === 'UNAUTHORIZED') {
        setMessage('Неверный логин или пароль.');
        return;
      }
      if (error?.code === 'VALIDATION_ERROR') {
        const fields = error.fieldErrors.flatMap<{
          name: keyof Credentials;
          errors: string[];
        }>(({ path: [field] }) =>
          field === 'login' || field === 'password'
            ? [{ name: field, errors: [fieldMessages[field]] }]
            : [],
        );
        if (fields.length) {
          form.setFields(fields);
          return;
        }
      }
      throw new Error('Admin login failed');
    } catch {
      setMessage('Не удалось войти. Повторите попытку.');
    } finally {
      setPending(false);
    }
  }

  return (
    <Form
      form={form}
      name="admin-login"
      layout="vertical"
      disabled={pending}
      onFinish={logIn}
      scrollToFirstError={{ focus: true }}
    >
      {expired && <p role="status">Сессия истекла. Войдите снова.</p>}
      <Form.Item
        name="login"
        label="Логин"
        rules={[
          { required: true, whitespace: true, message: fieldMessages.login },
        ]}
      >
        <Input autoComplete="username" />
      </Form.Item>
      <Form.Item
        name="password"
        label="Пароль"
        rules={[{ required: true, message: fieldMessages.password }]}
      >
        <Input.Password autoComplete="current-password" />
      </Form.Item>
      {message && <p role="alert">{message}</p>}
      <Button htmlType="submit" type="primary" loading={pending}>
        Войти
      </Button>
    </Form>
  );
}
