import { Plus, X } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';
import { addStringListItem, removeStringListItem } from '../../lib/adminContentSchemas';
import { Button } from '../ui/Button';

export const ADMIN_INPUT_CLASSES =
  'min-h-[44px] w-full rounded-md border border-border bg-bg px-3.5 py-2.5 text-sm text-text placeholder:text-text-muted/70 focus:border-primary focus:outline-none';

export function PublicSyncNote() {
  return (
    <p className="text-xs text-text-muted">
      Changes appear on the public website within about a minute.
    </p>
  );
}

interface FormFieldProps {
  id: string;
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  counter?: { current: number; max: number };
  children: ReactNode;
}

export function FormField({
  id,
  label,
  required = false,
  hint,
  error,
  counter,
  children,
}: FormFieldProps) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="block text-sm font-medium text-text">
          {label} {required ? <span className="text-accent">*</span> : null}
        </label>
        {counter ? (
          <span className="text-xs text-text-muted">
            {counter.current}/{counter.max}
          </span>
        ) : null}
      </div>

      {children}

      {error ? (
        <p id={`${id}-error`} role="alert" className="text-xs font-medium text-accent">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

interface StringListEditorProps {
  label: string;
  itemLabel: string;
  items: string[];
  maxItems: number;
  maxLength: number;
  placeholder?: string;
  error?: string;
  onChange: (items: string[]) => void;
}

export function StringListEditor({
  label,
  itemLabel,
  items,
  maxItems,
  maxLength,
  placeholder,
  error,
  onChange,
}: StringListEditorProps) {
  const inputId = useId();
  const [draft, setDraft] = useState('');
  const [addError, setAddError] = useState<string | null>(null);

  const handleAdd = () => {
    setAddError(null);
    const result = addStringListItem(items, draft, maxItems, maxLength);
    if (!result.ok) {
      setAddError(result.message);
      return;
    }
    onChange(result.items);
    setDraft('');
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={inputId} className="block text-sm font-medium text-text">
          {label}
        </label>
        <span className="text-xs text-text-muted">
          {items.length}/{maxItems}
        </span>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
        <div className="flex-1 space-y-1">
          <input
            id={inputId}
            type="text"
            value={draft}
            maxLength={maxLength}
            placeholder={placeholder}
            aria-invalid={Boolean(addError || error)}
            aria-describedby={addError ? `${inputId}-add-error` : `${inputId}-hint`}
            onChange={(event) => {
              setDraft(event.target.value);
              setAddError(null);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                handleAdd();
              }
            }}
            className={ADMIN_INPUT_CLASSES}
          />
          <div className="flex items-center justify-between gap-2 text-xs text-text-muted">
            <span id={`${inputId}-hint`}>Max {maxLength} characters per {itemLabel}.</span>
            <span>
              {draft.trim().length}/{maxLength}
            </span>
          </div>
        </div>

        <Button
          variant="secondary"
          onClick={handleAdd}
          disabled={items.length >= maxItems}
          className="min-h-[44px] shrink-0"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add
        </Button>
      </div>

      {addError ? (
        <p id={`${inputId}-add-error`} role="alert" className="text-xs font-medium text-accent">
          {addError}
        </p>
      ) : null}

      {error ? (
        <p role="alert" className="text-xs font-medium text-accent">
          {error}
        </p>
      ) : null}

      {items.length > 0 ? (
        <ul className="space-y-2">
          {items.map((item, index) => (
            <li
              key={`${item}-${index}`}
              className="flex items-center justify-between gap-3 rounded-md border border-border bg-bg px-3 py-2 text-sm text-text"
            >
              <span className="min-w-0 break-words">{item}</span>
              <button
                type="button"
                onClick={() => onChange(removeStringListItem(items, index))}
                aria-label={`Remove ${itemLabel}: ${item}`}
                className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-md text-text-muted hover:bg-surface-elevated hover:text-accent cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-text-muted">No {itemLabel}s added yet.</p>
      )}
    </div>
  );
}
