import { useEffect, useRef, useState, type ReactNode } from 'react';

interface RevealProps {
  children: ReactNode;
  className?: string;
  delayIndex?: number;
}

const DELAY_CLASSES = [
  'reveal-delay-0',
  'reveal-delay-1',
  'reveal-delay-2',
  'reveal-delay-3',
] as const;

export function Reveal({ children, className = '', delayIndex = 0 }: RevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(
    () => typeof window === 'undefined' || typeof IntersectionObserver === 'undefined',
  );

  useEffect(() => {
    if (visible) {
      return undefined;
    }

    const node = ref.current;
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
      { rootMargin: '0px 0px -40px 0px', threshold: 0.05 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [visible]);

  const delayClass = DELAY_CLASSES[Math.min(Math.max(delayIndex, 0), DELAY_CLASSES.length - 1)];

  return (
    <div
      ref={ref}
      className={`reveal ${delayClass} ${visible ? 'reveal--visible' : ''} ${className}`}
    >
      {children}
    </div>
  );
}
