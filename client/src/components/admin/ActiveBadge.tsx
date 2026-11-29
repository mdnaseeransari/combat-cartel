import { AlertTriangle } from 'lucide-react';

export function ActiveBadge({ isActive }: { isActive: boolean }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        isActive
          ? 'bg-primary/20 text-primary'
          : 'border border-border bg-bg text-text-muted'
      }`}
    >
      {isActive ? 'Visible on site' : 'Hidden'}
    </span>
  );
}

export function PlaceholderWarningBadge() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/60 bg-surface-elevated px-2.5 py-0.5 text-xs font-medium text-accent">
      <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>Using placeholder image: upload a real photo</span>
    </span>
  );
}
