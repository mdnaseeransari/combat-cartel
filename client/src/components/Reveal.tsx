import { useEffect, useRef, useState, type ReactNode } from 'react';

type StaggerIndex = 0 | 1 | 2 | 3;

interface RevealProps {
  children: ReactNode;
  delayIndex?: number;
  className?: string;
}

const DELAY_CLASS_MAP: Record<StaggerIndex, string> = {
  0: 'reveal-delay-0',
  1: 'reveal-delay-1',
  2: 'reveal-delay-2',
  3: 'reveal-delay-3',
};

function canAnimateMotion(): boolean {
  if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
    return false;
  }
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function Reveal({ children, delayIndex = 0, className = '' }: RevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(() => !canAnimateMotion());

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
      { threshold: 0.08, rootMargin: '0px 0px -32px 0px' },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [visible]);

  const bucket = (Math.abs(Math.trunc(delayIndex)) % 4) as StaggerIndex;
  const delayClass = DELAY_CLASS_MAP[bucket];

  return (
    <div
      ref={ref}
      className={`reveal ${delayClass} ${visible ? 'reveal--visible' : ''} ${className}`.trim()}
    >
      {children}
    </div>
  );
}
