import { Loader2, RefreshCw, Trash2, Upload } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { useUploadAdminImage } from '../../hooks/useAdminApi';
import { useToast } from '../../hooks/useToast';
import { isPlaceholderImageUrl, validateUploadFile } from '../../lib/adminContentSchemas';
import { ApiError } from '../../lib/api';
import { SafeImage } from '../SafeImage';
import { Button } from '../ui/Button';
import { PlaceholderWarningBadge } from './ActiveBadge';

interface ImageUploadFieldProps {
  label: string;
  url: string;
  publicId: string | null;
  placeholderDefaultUrl?: string | null;
  required?: boolean;
  hint?: string;
  error?: string;
  onChange: (next: { url: string; publicId: string | null }) => void;
  onUploadingChange?: (uploading: boolean) => void;
}

export function ImageUploadField({
  label,
  url,
  placeholderDefaultUrl = null,
  required = false,
  hint,
  error,
  onChange,
  onUploadingChange,
}: ImageUploadFieldProps) {
  const inputId = useId();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadMutation = useUploadAdminImage();
  const { showToast } = useToast();

  const [previewObjectUrl, setPreviewObjectUrl] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewObjectUrl) {
        URL.revokeObjectURL(previewObjectUrl);
      }
    };
  }, [previewObjectUrl]);

  const setUploading = (uploading: boolean) => {
    onUploadingChange?.(uploading);
  };

  const handleFileSelected = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      return;
    }

    setUploadError(null);
    const check = validateUploadFile(file);
    if (!check.ok) {
      setUploadError(check.message);
      return;
    }

    const nextObjectUrl = URL.createObjectURL(file);
    setPreviewObjectUrl((prev) => {
      if (prev) {
        URL.revokeObjectURL(prev);
      }
      return nextObjectUrl;
    });

    setUploading(true);
    try {
      const uploaded = await uploadMutation.mutateAsync(file);
      // Do NOT delete the previous image from the client; server cleans up old assets when saving.
      onChange({ url: uploaded.url, publicId: uploaded.publicId });
      setPreviewObjectUrl((prev) => {
        if (prev) {
          URL.revokeObjectURL(prev);
        }
        return null;
      });
      showToast('success', 'Image uploaded cleanly.');
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : 'Unable to upload image right now.';
      setUploadError(message);
      setPreviewObjectUrl((prev) => {
        if (prev) {
          URL.revokeObjectURL(prev);
        }
        return null;
      });
      showToast('error', message);
    } finally {
      setUploading(false);
    }
  };

  const handleUsePlaceholder = () => {
    if (!placeholderDefaultUrl) {
      return;
    }
    setUploadError(null);
    onChange({ url: placeholderDefaultUrl, publicId: null });
  };

  const activePreviewUrl = previewObjectUrl ?? url;
  const usingPlaceholder = !previewObjectUrl && isPlaceholderImageUrl(url);
  const combinedError = uploadError ?? error;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={inputId} className="block text-sm font-medium text-text">
          {label} {required ? <span className="text-accent">*</span> : null}
        </label>
        {usingPlaceholder ? <PlaceholderWarningBadge /> : null}
      </div>

      <div className="flex flex-col gap-4 rounded-xl border border-border bg-bg p-4 sm:flex-row sm:items-center">
        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg border border-border bg-surface sm:w-48 sm:shrink-0">
          {activePreviewUrl ? (
            previewObjectUrl ? (
              <img
                src={previewObjectUrl}
                alt="Uploading preview"
                className="h-full w-full object-cover"
              />
            ) : (
              <SafeImage
                src={activePreviewUrl}
                alt="Current image preview"
                width={640}
                height={480}
                className="h-full w-full object-cover"
              />
            )
          ) : (
            <div className="flex h-full w-full items-center justify-center px-3 text-center text-xs text-text-muted">
              No photo selected yet
            </div>
          )}

          {uploadMutation.isPending ? (
            <div
              role="status"
              aria-label="Uploading image"
              className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-bg/80 text-xs font-medium text-text"
            >
              <Loader2 className="h-6 w-6 animate-spin text-accent" aria-hidden="true" />
              <span>Uploading...</span>
            </div>
          ) : null}
        </div>

        <div className="flex flex-1 flex-col gap-3">
          <input
            ref={fileInputRef}
            id={inputId}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(event) => void handleFileSelected(event)}
            aria-describedby={combinedError ? `${inputId}-error` : `${inputId}-hint`}
            className="sr-only"
          />

          <div className="flex flex-wrap gap-2.5">
            <Button
              variant="secondary"
              disabled={uploadMutation.isPending}
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[44px]"
            >
              {activePreviewUrl ? (
                <>
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  Replace Image
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  Upload Image
                </>
              )}
            </Button>

            {placeholderDefaultUrl && !usingPlaceholder && activePreviewUrl ? (
              <Button
                variant="secondary"
                disabled={uploadMutation.isPending}
                onClick={handleUsePlaceholder}
                className="min-h-[44px]"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Remove (Use Placeholder)
              </Button>
            ) : null}
          </div>

          <p id={`${inputId}-hint`} className="text-xs text-text-muted">
            {hint ?? 'JPEG, PNG, or WebP up to 5 MB.'}
          </p>

          {combinedError ? (
            <p id={`${inputId}-error`} role="alert" className="text-xs font-medium text-accent">
              {combinedError}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
