import { useEffect, useRef, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { clientEnv } from '../../lib/env';
import { Logo } from '../Logo';
import { Button } from '../ui/Button';
import { Container } from '../ui/Container';

const NAV_ITEMS = [
  { to: '/', label: 'Home' },
  { to: '/about', label: 'About' },
  { to: '/classes', label: 'Classes' },
  { to: '/trainers', label: 'Trainers' },
  { to: '/pricing', label: 'Pricing' },
  { to: '/gallery', label: 'Gallery' },
  { to: '/gear', label: 'Gear' },
  { to: '/contact', label: 'Contact' },
] as const;

interface NavbarProps {
  mobileOpen: boolean;
  onMobileOpenChange: (open: boolean) => void;
}

export function Navbar({ mobileOpen, onMobileOpenChange }: NavbarProps) {
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const drawerRef = useRef<HTMLDivElement | null>(null);
  const wasOpenRef = useRef(false);
  const [scrolled, setScrolled] = useState(
    () => typeof window !== 'undefined' && window.scrollY > 12,
  );

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 12);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) {
      if (wasOpenRef.current) {
        wasOpenRef.current = false;
        const btn = menuButtonRef.current;
        if (btn && btn.offsetParent !== null) {
          btn.focus();
        }
      }
      return undefined;
    }

    wasOpenRef.current = true;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const desktopMql = window.matchMedia('(min-width: 1024px)');
    const handleMediaChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        onMobileOpenChange(false);
      }
    };
    desktopMql.addEventListener('change', handleMediaChange);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onMobileOpenChange(false);
        return;
      }

      if (event.key !== 'Tab' || !drawerRef.current) {
        return;
      }

      const focusables = Array.from(
        drawerRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      );
      if (focusables.length === 0) {
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (!first || !last) {
        return;
      }

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      desktopMql.removeEventListener('change', handleMediaChange);
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileOpen, onMobileOpenChange]);

  return (
    <>
      <header className={`sticky top-0 z-40 glass-navbar ${scrolled ? 'glass-navbar--scrolled' : ''}`}>
        <Container className="flex h-16 items-center justify-between gap-2 sm:gap-4">
          <Logo />

          <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-6">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `relative py-1 text-sm font-medium transition-colors duration-150 after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:bg-primary after:transition-transform after:duration-150 ${
                    isActive
                      ? 'text-text after:scale-x-100'
                      : 'text-text-muted hover:text-text after:scale-x-0 hover:after:scale-x-50'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            {clientEnv.showAdminLink ? (
              <NavLink
                to={`/${clientEnv.adminPath}`}
                className={({ isActive }) =>
                  `relative py-1 text-sm font-medium transition-colors duration-150 after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:bg-primary after:transition-transform after:duration-150 ${
                    isActive
                      ? 'text-text after:scale-x-100'
                      : 'text-text-muted hover:text-text after:scale-x-0 hover:after:scale-x-50'
                  }`
                }
              >
                Login
              </NavLink>
            ) : null}
          </nav>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <Button
              to="/trial"
              className="whitespace-nowrap px-3.5 py-2 text-xs sm:px-5 sm:py-2 sm:text-sm"
            >
              <span className="sm:hidden">Free Trial</span>
              <span className="hidden sm:inline">Book Free Trial</span>
            </Button>

            <button
              ref={menuButtonRef}
              type="button"
              className="inline-flex lg:hidden h-11 w-11 items-center justify-center rounded-md bg-surface-elevated text-text transition-colors duration-150 hover:bg-surface hover:text-primary active:scale-95 cursor-pointer"
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              onClick={() => onMobileOpenChange(!mobileOpen)}
            >
              {mobileOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </Container>
      </header>

      {mobileOpen ? (
        <div
          id="mobile-nav-drawer"
          ref={drawerRef}
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          className="fixed inset-0 z-50 lg:hidden flex flex-col justify-between overflow-y-auto bg-bg p-6"
        >
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <span className="font-display text-2xl tracking-wider uppercase text-text">
                Menu
              </span>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={() => onMobileOpenChange(false)}
                aria-label="Close navigation menu"
                className="inline-flex h-11 w-11 items-center justify-center rounded-md bg-surface-elevated text-text hover:bg-surface hover:text-primary"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <nav aria-label="Mobile navigation links" className="flex flex-col gap-2">
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => onMobileOpenChange(false)}
                  className={({ isActive }) =>
                    `flex min-h-[44px] items-center rounded-md px-4 py-2.5 text-base font-semibold transition-colors duration-150 ${
                      isActive
                        ? 'bg-surface-elevated border-l-4 border-l-primary text-text'
                        : 'text-text-muted hover:bg-surface hover:text-text'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              {clientEnv.showAdminLink ? (
                <NavLink
                  to={`/${clientEnv.adminPath}`}
                  onClick={() => onMobileOpenChange(false)}
                  className={({ isActive }) =>
                    `flex min-h-[44px] items-center rounded-md px-4 py-2.5 text-base font-semibold transition-colors duration-150 ${
                      isActive
                        ? 'bg-surface-elevated border-l-4 border-l-primary text-text'
                        : 'text-text-muted hover:bg-surface hover:text-text'
                    }`
                  }
                >
                  Login
                </NavLink>
              ) : null}
            </nav>
          </div>

          <div className="mt-8 shrink-0 border-t border-border pt-5">
            <Button
              to="/trial"
              onClick={() => onMobileOpenChange(false)}
              className="w-full min-h-[44px]"
            >
              Book Free Trial
            </Button>
          </div>
        </div>
      ) : null}
    </>
  );
}
