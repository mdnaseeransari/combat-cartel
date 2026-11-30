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
    'bg-accent text-text-on-accent hover:bg-accent-hover border border-transparent font-semibold shadow-lg shadow-bg/40',
  secondary:
    'bg-transparent text-text border border-text/25 hover:border-primary hover:bg-surface-elevated font-semibold',
};

const BASE_CLASSES =
  'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm tracking-wide transition-[color,background-color,border-color,transform] duration-200 ease-out hover:scale-[1.02] active:scale-[0.98] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none';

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
