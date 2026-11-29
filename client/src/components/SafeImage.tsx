import { buildCloudinarySrcSet, transformCloudinaryUrl } from '../lib/links';

interface SafeImageProps {
  src: string;
  alt: string;
  width: number;
  height: number;
  sizes?: string;
  priority?: boolean;
  className?: string;
}

const DEFAULT_SIZES = '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw';

export function SafeImage({
  src,
  alt,
  width,
  height,
  sizes = DEFAULT_SIZES,
  priority = false,
  className = '',
}: SafeImageProps) {
  const safeSrc = transformCloudinaryUrl(src, width);
  const srcSet = buildCloudinarySrcSet(src);

  return (
    <img
      src={safeSrc}
      srcSet={srcSet}
      sizes={srcSet ? sizes : undefined}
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
