import { ConfigProvider, message } from 'antd';
import ruRU from 'antd/locale/ru_RU';
import type { ReactNode } from 'react';
import { ToastContext } from './use-toast';
import './styles/base.css';

function ToastProvider({ children }: { children: ReactNode }) {
  const [messages, holder] = message.useMessage({ duration: 5, maxCount: 1 });

  return (
    <ToastContext.Provider
      value={{
        error: messages.error,
        success: (content) => {
          void messages.success({ content, duration: 3, pauseOnHover: false });
        },
      }}
    >
      {holder}
      {children}
    </ToastContext.Provider>
  );
}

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
          Select: {
            colorBgElevated: 'var(--sheet)',
            optionSelectedColor: 'var(--ink)',
            optionSelectedBg: 'var(--signal-tint)',
            optionActiveBg: 'var(--chalk)',
            optionHeight: 44,
          },
          Modal: {
            contentBg: 'var(--sheet)',
            headerBg: 'var(--sheet)',
            titleColor: 'var(--ink)',
          },
          Message: { contentBg: 'var(--sheet)' },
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
      <ToastProvider>{children}</ToastProvider>
    </ConfigProvider>
  );
}
