import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router-dom';

type ButtonVariant = 'primary' | 'secondary';

interface BaseProps {
  variant?: ButtonVariant;
  children: ReactNode;
  className?: string;
}

interface LinkButtonProps extends BaseProps {
  to: string;
  href?: never;
  onClick?: () => void;
}

interface AnchorButtonProps extends BaseProps {
  href: string;
  to?: never;
  external?: boolean;
  onClick?: () => void;
}

type NativeButtonProps = BaseProps &
  ButtonHTMLAttributes<HTMLButtonElement> & {
    to?: never;
    href?: never;
  };

export type ButtonProps = LinkButtonProps | AnchorButtonProps | NativeButtonProps;

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-accent text-text-on-accent hover:bg-accent-hover border border-transparent font-semibold shadow-[var(--cta-shadow)] hover:-translate-y-0.5',
  secondary:
    'bg-surface/60 text-text border border-primary/55 hover:border-primary hover:bg-surface-elevated hover:-translate-y-0.5 font-semibold',
};

const BASE_CLASSES =
  'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm tracking-wide transition-[color,background-color,border-color,box-shadow,transform] duration-200 active:scale-[0.98] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none';

export function Button(props: ButtonProps) {
  const variant = props.variant ?? 'primary';
  const classes = `${BASE_CLASSES} ${VARIANT_CLASSES[variant]} ${props.className ?? ''}`;

  if ('to' in props && props.to !== undefined) {
    return (
      <Link to={props.to} onClick={props.onClick} className={classes}>
        {props.children}
      </Link>
    );
  }

  if ('href' in props && props.href !== undefined) {
    return (
      <a
        href={props.href}
        onClick={props.onClick}
        className={classes}
        {...(props.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      >
        {props.children}
      </a>
    );
  }

  const { variant: _v, className: _c, children, type = 'button', ...buttonRest } = props;
  void _v;
  void _c;

  return (
    <button type={type} className={classes} {...buttonRest}>
      {children}
    </button>
  );
}
