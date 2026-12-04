import { lazy, Suspense } from 'react';
import { RegistrationPage } from '../pages/registration';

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
      return <RegistrationPage />;
    case '/confirm-email':
      return (
        <RegistrationPage
          confirmationToken={new URLSearchParams(search).get('token')}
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
