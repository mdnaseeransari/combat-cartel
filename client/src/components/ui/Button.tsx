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
    'bg-accent text-text-on-accent hover:bg-accent-hover border border-transparent font-semibold',
  secondary:
    'bg-transparent text-text border border-primary/60 hover:bg-surface-elevated font-semibold',
};

const BASE_CLASSES =
  'inline-flex items-center justify-center gap-2 rounded-md px-5 py-2.5 text-sm tracking-wide transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed';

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
