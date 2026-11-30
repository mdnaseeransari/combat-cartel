import type { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
}

export function Card({ children, className = '' }: CardProps) {
  return (
    <div
      className={`glass-surface rounded-xl p-6 text-text transition-[border-color,box-shadow,transform] duration-300 ${className}`}
    >
      {children}
    </div>
  );
}
