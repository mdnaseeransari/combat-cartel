import { transformCloudinaryUrl } from '../lib/links';

interface SafeImageProps {
  src: string;
  alt: string;
  width: number;
  height: number;
  className?: string;
}

export function SafeImage({ src, alt, width, height, className = '' }: SafeImageProps) {
  const safeSrc = transformCloudinaryUrl(src, width);

  return (
    <img
      src={safeSrc}
      alt={alt}
      width={width}
      height={height}
      loading="lazy"
      decoding="async"
      className={className}
    />
  );
}
