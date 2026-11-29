import { X } from 'lucide-react';
import { useEffect, useId, useRef } from 'react';
import { Button } from '../ui/Button';

interface MessageDetailDialogProps {
  open: boolean;
  title: string;
  subtitle?: string;
  message: string;
  onClose: () => void;
}

export function MessageDetailDialog({
  open,
  title,
  subtitle,
  message,
  onClose,
}: MessageDetailDialogProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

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
        if (event.target === dialog) {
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
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="m-auto w-[min(92vw,34rem)] rounded-xl border border-border bg-surface p-6 text-text shadow-2xl backdrop:bg-black/80"
    >
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 id={titleId} className="font-display text-2xl tracking-wide uppercase text-text">
              {title}
            </h2>
            {subtitle ? <p className="text-xs text-text-muted">{subtitle}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close message dialog"
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-border bg-bg text-text hover:bg-surface-elevated cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[55vh] overflow-y-auto rounded-lg border border-border bg-bg p-4">
          <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-text">
            {message}
          </p>
        </div>

        <div className="flex justify-end">
          <Button variant="secondary" onClick={onClose} className="min-h-[44px]">
            Close
          </Button>
        </div>
      </div>
    </dialog>
  );
}
