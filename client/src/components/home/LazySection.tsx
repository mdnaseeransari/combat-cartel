import { Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { Container } from '../ui/Container';
import { Skeleton } from '../ui/Skeleton';

interface LazySectionProps {
  children: ReactNode;
  minHeightClass?: string;
  bgClass?: 'bg-bg' | 'bg-surface';
  hasBorder?: boolean;
}

function SectionFallback({
  minHeightClass,
  bgClass,
  hasBorder,
}: {
  minHeightClass: string;
  bgClass: 'bg-bg' | 'bg-surface';
  hasBorder: boolean;
}) {
  return (
    <section className={`${hasBorder ? 'border-b border-border ' : ''}${bgClass} py-16 sm:py-24`}>
      <Container>
        <Skeleton className={`${minHeightClass} w-full rounded-[28px]`} label="Loading section" />
      </Container>
    </section>
  );
}

export function LazySection({
  children,
  minHeightClass = 'min-h-[256px]',
  bgClass = 'bg-bg',
  hasBorder = true,
}: LazySectionProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(
    () => typeof window === 'undefined' || typeof IntersectionObserver === 'undefined',
  );

  useEffect(() => {
    if (visible) {
      return undefined;
    }

    const node = containerRef.current;
    if (!node) {
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { rootMargin: '250px 0px' },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [visible]);

  return (
    <div ref={containerRef}>
      {visible ? (
        <Suspense
          fallback={
            <SectionFallback
              minHeightClass={minHeightClass}
              bgClass={bgClass}
              hasBorder={hasBorder}
            />
          }
        >
          {children}
        </Suspense>
      ) : (
        <SectionFallback
          minHeightClass={minHeightClass}
          bgClass={bgClass}
          hasBorder={hasBorder}
        />
      )}
    </div>
  );
}
