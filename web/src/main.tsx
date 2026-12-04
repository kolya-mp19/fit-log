import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AppRoutes } from './app/AppRoutes';
import { UiProvider } from './shared/ui-kit';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <UiProvider>
      <AppRoutes
        pathname={window.location.pathname}
        search={window.location.search}
      />
    </UiProvider>
  </StrictMode>,
);
