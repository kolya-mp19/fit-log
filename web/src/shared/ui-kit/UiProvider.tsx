import { ConfigProvider } from 'antd';
import ruRU from 'antd/locale/ru_RU';
import type { ReactNode } from 'react';

export function UiProvider({ children }: { children: ReactNode }) {
  return (
    <ConfigProvider
      locale={ruRU}
      theme={{ token: { colorPrimary: '#aa3bff' } }}
    >
      {children}
    </ConfigProvider>
  );
}
