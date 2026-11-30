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
      className="m-auto max-h-[92vh] w-[min(94vw,56rem)] rounded-[28px] border border-border bg-surface p-5 sm:p-6 text-text shadow-2xl backdrop:bg-black/80"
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
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-bg text-text transition-colors hover:bg-surface-elevated cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="relative flex items-center justify-center overflow-hidden rounded-[20px] border border-border bg-bg">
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
                className="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-border bg-bg px-4 py-2 text-xs font-semibold text-text transition-colors hover:bg-surface-elevated cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Prev
              </button>
              <button
                type="button"
                onClick={() => onSelectIndex((activeIndex + 1) % images.length)}
                aria-label="Next image"
                className="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-border bg-bg px-4 py-2 text-xs font-semibold text-text transition-colors hover:bg-surface-elevated cursor-pointer"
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
