import type { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
}

export function Card({ children, className = '' }: CardProps) {
  return (
    <div
      className={`rounded-[24px] border border-border bg-surface p-6 sm:p-7 shadow-xl shadow-bg/40 transition-[border-color,background-color,transform] duration-300 ease-out ${className}`}
    >
      {children}
    </div>
  );
}
