import { ArrowDown, ArrowUp } from 'lucide-react';

interface OrderButtonsProps {
  index: number;
  total: number;
  itemLabel: string;
  disabled?: boolean;
  onMove: (index: number, direction: 'up' | 'down') => void;
}

export function OrderButtons({
  index,
  total,
  itemLabel,
  disabled = false,
  onMove,
}: OrderButtonsProps) {
  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        disabled={disabled || index <= 0}
        onClick={() => onMove(index, 'up')}
        aria-label={`Move ${itemLabel} up`}
        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-border bg-bg text-text hover:bg-surface-elevated disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
      >
        <ArrowUp className="h-4 w-4" aria-hidden="true" />
      </button>
      <button
        type="button"
        disabled={disabled || index >= total - 1}
        onClick={() => onMove(index, 'down')}
        aria-label={`Move ${itemLabel} down`}
        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-border bg-bg text-text hover:bg-surface-elevated disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
      >
        <ArrowDown className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
