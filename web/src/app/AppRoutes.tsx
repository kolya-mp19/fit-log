import { lazy, Suspense } from 'react';
import { AccountPage } from '../pages/account';
import { loadAdminPage } from '../pages/admin';
import { CalendarLoading, loadCalendarPage } from '../pages/calendar';

const CalendarPage = lazy(loadCalendarPage);
const AdminPage = lazy(loadAdminPage);

const HealthPage = lazy(async () => {
  await import('../index.css');
  return import('../App');
});

export function AppRoutes({
  pathname,
  search,
}: {
  pathname: string;
  search: string;
}) {
  switch (pathname.replace(/\/$/, '')) {
    case '':
    case '/register':
      return <AccountPage screen="register" />;
    case '/login':
      return <AccountPage screen="login" />;
    case '/admin':
      return (
        <Suspense fallback={<p role="status">Загружаем справочник…</p>}>
          <AdminPage />
        </Suspense>
      );
    case '/forgot-password':
      return <AccountPage screen="forgot-password" />;
    case '/calendar':
      return (
        <Suspense fallback={<CalendarLoading />}>
          <CalendarPage />
        </Suspense>
      );
    case '/confirm-email':
      return (
        <AccountPage
          screen="confirm"
          token={new URLSearchParams(search).get('token')}
        />
      );
    case '/reset-password':
      return (
        <AccountPage
          screen="reset-password"
          token={new URLSearchParams(search).get('token')}
        />
      );
    case '/health':
      return (
        <Suspense>
          <HealthPage />
        </Suspense>
      );
    default:
      return (
        <p>
          Страница не найдена. <a href="/">На главную</a>
        </p>
      );
  }
}
