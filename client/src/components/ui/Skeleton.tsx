interface SkeletonProps {
  className?: string;
  label?: string;
}

export function Skeleton({ className = 'h-6 w-full', label = 'Loading content' }: SkeletonProps) {
  return (
    <div
      role="status"
      aria-label={label}
      className={`animate-pulse rounded-2xl bg-surface-elevated ${className}`}
    />
  );
}

interface DelayedLoadingBannerProps {
  visible: boolean;
}

export function DelayedLoadingBanner({ visible }: DelayedLoadingBannerProps) {
  if (!visible) {
    return null;
  }

  return (
    <p role="status" className="text-sm text-text-muted">
      Waking things up, one moment...
    </p>
  );
}
