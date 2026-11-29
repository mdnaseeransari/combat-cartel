import { createContext, useContext, useEffect } from 'react';

export interface UnsavedChangesApi {
  isDirty: boolean;
  setDirty: (dirty: boolean) => void;
  runIfSavedOrConfirm: (action: () => void) => void;
}

export const UnsavedChangesContext = createContext<UnsavedChangesApi | null>(null);

export function useUnsavedChanges(): UnsavedChangesApi {
  const ctx = useContext(UnsavedChangesContext);
  if (!ctx) {
    throw new Error('useUnsavedChanges must be used within UnsavedChangesProvider');
  }
  return ctx;
}

export function useUnsavedChangesGuard(isDirty: boolean): void {
  const { setDirty } = useUnsavedChanges();

  useEffect(() => {
    setDirty(isDirty);
    return () => {
      setDirty(false);
    };
  }, [isDirty, setDirty]);
}
