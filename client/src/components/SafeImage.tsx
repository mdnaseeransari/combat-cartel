import { transformCloudinaryUrl } from '../lib/links';

interface SafeImageProps {
  src: string;
  alt: string;
  width: number;
  height: number;
  priority?: boolean;
  className?: string;
}

export function SafeImage({
  src,
  alt,
  width,
  height,
  priority = false,
  className = '',
}: SafeImageProps) {
  const safeSrc = transformCloudinaryUrl(src, width);

  return (
    <img
      src={safeSrc}
      alt={alt}
      width={width}
      height={height}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      decoding="async"
      className={className}
    />
  );
}
