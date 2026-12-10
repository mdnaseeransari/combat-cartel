import {
  Award,
  CalendarClock,
  CalendarDays,
  CreditCard,
  Dumbbell,
  Image as ImageIcon,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Quote,
  Settings,
  ShoppingBag,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAdminLogout } from '../../hooks/useAdminApi';
import { useToast } from '../../hooks/useToast';
import { useUnsavedChanges } from '../../hooks/useUnsavedChanges';
import { clientEnv } from '../../lib/env';
import { Seo } from '../Seo';

interface AdminLayoutProps {
  adminEmail: string;
  pageTitle: string;
  children: ReactNode;
}

export function AdminLayout({ adminEmail, pageTitle, children }: AdminLayoutProps) {
  const adminBase = `/${clientEnv.adminPath}`;
  const navigate = useNavigate();
  const logoutMutation = useAdminLogout();
  const { showToast } = useToast();
  const { isDirty, runIfSavedOrConfirm } = useUnsavedChanges();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const drawerRef = useRef<HTMLDivElement | null>(null);
  const wasOpenRef = useRef(false);

  const navItems = [
    { to: adminBase, label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: `${adminBase}/trial-bookings`, label: 'Trial Bookings', icon: CalendarCheckIcon, end: false },
    { to: `${adminBase}/enquiries`, label: 'Enquiries', icon: MessageSquare, end: false },
    { to: `${adminBase}/classes`, label: 'Classes', icon: Dumbbell, end: false },
    { to: `${adminBase}/schedule`, label: 'Schedule', icon: CalendarDays, end: false },
    { to: `${adminBase}/trainers`, label: 'Trainers', icon: Users, end: false },
    { to: `${adminBase}/pricing`, label: 'Pricing', icon: CreditCard, end: false },
    { to: `${adminBase}/gallery`, label: 'Gallery', icon: ImageIcon, end: false },
    { to: `${adminBase}/gear`, label: 'Gear', icon: ShoppingBag, end: false },
    { to: `${adminBase}/highlights`, label: 'Highlights', icon: Sparkles, end: false },
    { to: `${adminBase}/achievements`, label: 'Achievements', icon: Award, end: false },
    { to: `${adminBase}/testimonials`, label: 'Testimonials', icon: Quote, end: false },
    { to: `${adminBase}/settings`, label: 'Site Settings', icon: Settings, end: false },
    { to: `${adminBase}/change-password`, label: 'Change Password', icon: KeyRound, end: false },
  ] as const;

  useEffect(() => {
    if (!drawerOpen) {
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
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const desktopMql = window.matchMedia('(min-width: 1024px)');
    const handleMediaChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setDrawerOpen(false);
      }
    };
    desktopMql.addEventListener('change', handleMediaChange);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setDrawerOpen(false);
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
      document.body.style.overflow = prevOverflow;
    };
  }, [drawerOpen]);

  const handleLogout = async () => {
    try {
      await logoutMutation.mutateAsync();
      showToast('success', 'Signed out cleanly.');
    } catch {
      // Cache is cleared unconditionally in onSettled; redirect to login either way.
    } finally {
      setDrawerOpen(false);
      navigate(`${adminBase}/login`, { replace: true });
    }
  };

  const renderNavLinks = (closeOnSelect: boolean) => (
    <nav aria-label="Admin navigation" className="flex flex-col gap-1">
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={(event) => {
              if (isDirty) {
                event.preventDefault();
                runIfSavedOrConfirm(() => {
                  if (closeOnSelect) {
                    setDrawerOpen(false);
                  }
                  navigate(item.to);
                });
              } else if (closeOnSelect) {
                setDrawerOpen(false);
              }
            }}
            className={({ isActive }) =>
              `flex min-h-[44px] items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-primary/20 text-text border border-primary/50'
                  : 'text-text-muted hover:bg-surface-elevated hover:text-text border border-transparent'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
            <span>{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <>
      <Seo
        title={pageTitle}
        description="Combat Cartel administration console."
        noIndex
      />

      <div className="min-h-screen bg-bg text-text">
        {/* Desktop fixed sidebar */}
        <aside
          inert={drawerOpen}
          className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-border lg:bg-surface"
        >
          <div className="border-b border-border px-4 py-4">
            <p className="font-display text-2xl tracking-wide uppercase text-text">
              Combat <span className="text-primary">Cartel</span>
            </p>
            <p className="mt-1 truncate text-xs text-text-muted">{adminEmail}</p>
          </div>

          <div className="themed-scrollbar flex-1 overflow-y-auto px-3 py-4">
            {renderNavLinks(false)}
          </div>

          <div className="border-t border-border p-3">
            <button
              type="button"
              onClick={() => void handleLogout()}
              disabled={logoutMutation.isPending}
              className="flex min-h-[44px] w-full items-center gap-3 rounded-lg border border-border bg-bg px-3 py-2 text-sm font-semibold text-text transition-colors hover:bg-surface-elevated disabled:opacity-50 cursor-pointer"
            >
              <LogOut className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
              <span>{logoutMutation.isPending ? 'Logging out...' : 'Logout'}</span>
            </button>
          </div>
        </aside>

        {/* Main column wrapper (inert only when mobile drawer is open) */}
        <div inert={drawerOpen} className="flex min-h-screen min-w-0 flex-col lg:pl-64">
          <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur">
            <div className="flex min-h-[60px] min-w-0 items-center justify-between gap-3 px-4 sm:px-6">
              <div className="flex min-w-0 items-center gap-3">
                <button
                  ref={menuButtonRef}
                  type="button"
                  onClick={() => setDrawerOpen(true)}
                  aria-expanded={drawerOpen}
                  aria-controls="admin-mobile-drawer"
                  aria-label="Open admin menu"
                  className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-md border border-border bg-bg text-text hover:bg-surface-elevated lg:hidden cursor-pointer"
                >
                  <Menu className="h-5 w-5" aria-hidden="true" />
                </button>
                <div className="min-w-0">
                  <p className="truncate font-display text-xl tracking-wide uppercase text-text sm:text-2xl">
                    Admin Console
                  </p>
                  <p className="truncate text-xs text-text-muted lg:hidden">{adminEmail}</p>
                </div>
              </div>

              <div className="flex min-w-0 items-center gap-3">
                <span className="hidden min-w-0 max-w-[14rem] truncate text-xs text-text-muted sm:inline-block xl:max-w-xs">
                  Signed in as <strong className="font-medium text-text">{adminEmail}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  disabled={logoutMutation.isPending}
                  className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-md border border-border bg-bg px-3 py-2 text-xs font-semibold text-text transition-colors hover:bg-surface-elevated disabled:opacity-50 cursor-pointer"
                >
                  <LogOut className="h-4 w-4 text-accent" aria-hidden="true" />
                  <span className="hidden sm:inline">
                    {logoutMutation.isPending ? 'Logging out...' : 'Logout'}
                  </span>
                </button>
              </div>
            </div>
          </header>

          <main className="themed-scrollbar mx-auto w-full min-w-0 max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
            {children}
          </main>
        </div>

        {/* Mobile navigation drawer */}
        {drawerOpen ? (
          <div
            id="admin-mobile-drawer"
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Admin navigation menu"
            className="fixed inset-0 z-50 flex flex-col bg-bg lg:hidden"
          >
            <div className="flex items-center justify-between border-b border-border bg-surface px-4 py-3">
              <div className="min-w-0">
                <p className="font-display text-2xl tracking-wide uppercase text-text">
                  Combat <span className="text-primary">Cartel</span>
                </p>
                <p className="truncate text-xs text-text-muted">{adminEmail}</p>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close admin menu"
                className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-md border border-border bg-bg text-text hover:bg-surface-elevated cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="themed-scrollbar flex-1 overflow-y-auto px-4 py-4">
              {renderNavLinks(true)}
            </div>

            <div className="border-t border-border bg-surface p-4">
              <button
                type="button"
                onClick={() => void handleLogout()}
                disabled={logoutMutation.isPending}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-border bg-bg px-4 py-2.5 text-sm font-semibold text-text hover:bg-surface-elevated disabled:opacity-50 cursor-pointer"
              >
                <LogOut className="h-4 w-4 text-accent" aria-hidden="true" />
                <span>{logoutMutation.isPending ? 'Logging out...' : 'Logout'}</span>
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </>
  );
}

function CalendarCheckIcon({ className }: { className?: string }) {
  return <CalendarClock className={className} aria-hidden="true" />;
}
