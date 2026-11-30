import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { PublicGalleryImage } from '../lib/schemas';
import { SafeImage } from './SafeImage';

interface GalleryLightboxProps {
  images: PublicGalleryImage[];
  activeIndex: number | null;
  onClose: () => void;
  onSelectIndex: (index: number) => void;
}

export function GalleryLightbox({
  images,
  activeIndex,
  onClose,
  onSelectIndex,
}: GalleryLightboxProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  const isOpen = activeIndex !== null && activeIndex >= 0 && activeIndex < images.length;
  const activeImage = isOpen ? images[activeIndex] : null;
  const hasMultiple = images.length > 1;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }

    if (isOpen) {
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
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !hasMultiple || activeIndex === null) {
      return undefined;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        onSelectIndex((activeIndex - 1 + images.length) % images.length);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        onSelectIndex((activeIndex + 1) % images.length);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, hasMultiple, activeIndex, images.length, onSelectIndex]);

  if (!isOpen || !activeImage || activeIndex === null) {
    return <dialog ref={dialogRef} className="hidden" aria-hidden="true" />;
  }

  return (
    <dialog
      ref={dialogRef}
      aria-label={activeImage.caption || 'Gallery image preview'}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="glass-dialog m-auto max-h-[92vh] w-[min(94vw,56rem)] rounded-xl p-4 sm:p-5 text-text backdrop:bg-black/80"
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-4">
          <p className="text-xs font-medium tracking-wider uppercase text-text-muted">
            {activeIndex + 1} of {images.length}
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close image viewer"
            className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-border bg-bg/85 text-text transition-[background-color,border-color,transform] duration-150 hover:border-primary/60 hover:bg-surface-elevated active:scale-95 cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="relative flex items-center justify-center overflow-hidden rounded-lg border border-border bg-bg">
          <SafeImage
            src={activeImage.url}
            alt={activeImage.caption || 'Combat Cartel facility photo'}
            width={1400}
            height={933}
            priority
            className="max-h-[68vh] w-auto max-w-full object-contain"
          />
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-text">{activeImage.caption || 'Combat Cartel'}</p>

          {hasMultiple ? (
            <div className="flex items-center gap-2 self-end sm:self-auto">
              <button
                type="button"
                onClick={() => onSelectIndex((activeIndex - 1 + images.length) % images.length)}
                aria-label="Previous image"
                className="inline-flex min-h-[44px] items-center gap-1 rounded-md border border-border bg-bg/85 px-3.5 py-2 text-xs font-semibold text-text transition-[background-color,border-color,transform] duration-150 hover:border-primary/60 hover:bg-surface-elevated active:scale-95 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Prev
              </button>
              <button
                type="button"
                onClick={() => onSelectIndex((activeIndex + 1) % images.length)}
                aria-label="Next image"
                className="inline-flex min-h-[44px] items-center gap-1 rounded-md border border-border bg-bg/85 px-3.5 py-2 text-xs font-semibold text-text transition-[background-color,border-color,transform] duration-150 hover:border-primary/60 hover:bg-surface-elevated active:scale-95 cursor-pointer"
              >
                Next
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </dialog>
  );
}
