import { Link } from 'react-router-dom';

export const LOGO_IMAGE_PATH: string | null = null;

interface LogoProps {
  className?: string;
}

export function Logo({ className = '' }: LogoProps) {
  return (
    <Link
      to="/"
      className={`inline-flex items-center gap-2 font-display text-2xl tracking-wider text-text uppercase hover:text-primary transition-colors ${className}`}
      aria-label="Combat Cartel Home"
    >
      {LOGO_IMAGE_PATH ? (
        <img
          src={LOGO_IMAGE_PATH}
          alt="Combat Cartel"
          width={140}
          height={40}
          className="h-9 w-auto object-contain"
        />
      ) : (
        <span>
          COMBAT <span className="text-primary">CARTEL</span>
        </span>
      )}
    </Link>
  );
}
