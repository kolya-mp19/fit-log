import { createContext, useContext } from 'react';

type Toast = (text: string) => void;
export const ToastContext = createContext<{
  error: Toast;
  success: Toast;
} | null>(null);

function useToast() {
  const toast = useContext(ToastContext);

  if (!toast) {
    throw new Error('useToast requires UiProvider');
  }

  return toast;
}

export function useErrorToast() {
  return useToast().error;
}

export function useSuccessToast() {
  return useToast().success;
}
