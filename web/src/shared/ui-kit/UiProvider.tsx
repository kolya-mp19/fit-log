import { ConfigProvider } from 'antd';
import ruRU from 'antd/locale/ru_RU';
import type { ReactNode } from 'react';
import './styles/base.css';

export function UiProvider({ children }: { children: ReactNode }) {
  return (
    <ConfigProvider
      locale={ruRU}
      theme={{
        token: {
          colorPrimary: '#ffc62e',
          colorPrimaryHover: '#ffd35c',
          colorPrimaryActive: '#e0a815',
          colorError: 'var(--alert)',
          colorLink: 'var(--ink)',
          colorLinkHover: 'var(--steel)',
          colorLinkActive: 'var(--ink)',
          colorText: 'var(--ink)',
          colorBgContainer: 'var(--sheet)',
          colorBorder: 'var(--rule)',
          fontFamily: 'var(--body-font)',
          fontSize: 16,
          controlHeight: 44,
        },
        components: {
          Button: {
            primaryColor: '#1a1e25',
            primaryShadow: 'none',
            defaultShadow: 'none',
            borderRadius: 8,
            fontWeight: 600,
          },
          Input: {
            controlHeight: 46,
            activeShadow: '0 0 0 3px var(--signal-tint)',
            activeBorderColor: 'var(--ink)',
            hoverBorderColor: 'var(--steel)',
          },
        },
      }}
    >
      {children}
    </ConfigProvider>
  );
}
