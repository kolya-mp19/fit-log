import { createContext, useContext } from 'react';

export const ErrorToastContext = createContext<((text: string) => void) | null>(
  null,
);

export function useErrorToast() {
  const showError = useContext(ErrorToastContext);
  if (!showError) throw new Error('useErrorToast requires UiProvider');
  return showError;
}
