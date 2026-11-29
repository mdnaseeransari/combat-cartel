import { createContext, useContext } from 'react';

export type ToastVariant = 'success' | 'error';

export interface ToastApi {
  showToast: (variant: ToastVariant, message: string) => void;
}

export const ToastContext = createContext<ToastApi | null>(null);

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return ctx;
}
