import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { UnsavedChangesContext } from '../../hooks/useUnsavedChanges';
import { ConfirmDialog } from './ConfirmDialog';

export function UnsavedChangesProvider({ children }: { children: ReactNode }) {
  const [isDirty, setIsDirty] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const pendingActionRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!isDirty) {
      return undefined;
    }

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [isDirty]);

  const setDirty = useCallback((dirty: boolean) => {
    setIsDirty(dirty);
  }, []);

  const runIfSavedOrConfirm = useCallback(
    (action: () => void) => {
      if (!isDirty) {
        action();
        return;
      }
      pendingActionRef.current = action;
      setConfirmOpen(true);
    },
    [isDirty],
  );

  const handleConfirmLeave = () => {
    const action = pendingActionRef.current;
    pendingActionRef.current = null;
    setConfirmOpen(false);
    setIsDirty(false);
    action?.();
  };

  const handleCancelLeave = () => {
    pendingActionRef.current = null;
    setConfirmOpen(false);
  };

  const value = useMemo(
    () => ({ isDirty, setDirty, runIfSavedOrConfirm }),
    [isDirty, setDirty, runIfSavedOrConfirm],
  );

  return (
    <UnsavedChangesContext.Provider value={value}>
      {children}
      <ConfirmDialog
        open={confirmOpen}
        title="Unsaved Changes"
        description="You have unsaved changes on this form. Leave without saving?"
        confirmLabel="Discard Changes"
        cancelLabel="Stay Here"
        onConfirm={handleConfirmLeave}
        onClose={handleCancelLeave}
      />
    </UnsavedChangesContext.Provider>
  );
}
