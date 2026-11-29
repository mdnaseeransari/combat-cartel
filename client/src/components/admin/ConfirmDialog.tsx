import { AlertTriangle, X } from 'lucide-react';
import { useEffect, useId, useRef } from 'react';
import { Button } from '../ui/Button';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  busy?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  busy = false,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const titleId = useId();
  const descId = useId();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  const busyRef = useRef(busy);

  useEffect(() => {
    onCloseRef.current = onClose;
    busyRef.current = busy;
  }, [onClose, busy]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return undefined;
    }

    if (open) {
      previousFocusRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      if (!dialog.open) {
        dialog.showModal();
      }
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';

      const handleBackdropClick = (event: MouseEvent) => {
        if (event.target === dialog && !busyRef.current) {
          onCloseRef.current();
        }
      };
      dialog.addEventListener('click', handleBackdropClick);

      return () => {
        dialog.removeEventListener('click', handleBackdropClick);
        document.body.style.overflow = prevOverflow;
        if (dialog.open) {
          dialog.close();
        }
        previousFocusRef.current?.focus();
      };
    }

    if (dialog.open) {
      dialog.close();
    }
    return undefined;
  }, [open]);

  if (!open) {
    return <dialog ref={dialogRef} className="hidden" aria-hidden="true" />;
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={descId}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) {
          onClose();
        }
      }}
      className="m-auto w-[min(92vw,28rem)] rounded-xl border border-border bg-surface p-6 text-text shadow-2xl backdrop:bg-black/80"
    >
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
            <h2 id={titleId} className="font-display text-2xl tracking-wide uppercase text-text">
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close dialog"
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-border bg-bg text-text hover:bg-surface-elevated disabled:opacity-50 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p id={descId} className="text-sm leading-relaxed text-text-muted">
          {description}
        </p>

        <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={busy} className="min-h-[44px]">
            {cancelLabel}
          </Button>
          <Button onClick={onConfirm} disabled={busy} className="min-h-[44px]">
            {busy ? 'Working...' : confirmLabel}
          </Button>
        </div>
      </div>
    </dialog>
  );
}
