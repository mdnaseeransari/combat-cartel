import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { Footer } from './Footer';
import { Navbar } from './Navbar';
import { WhatsAppFloat } from './WhatsAppFloat';

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const { pathname } = useLocation();
  const isFirstRender = useRef(true);
  const mainRef = useRef<HTMLElement | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useLayoutEffect(() => {
    if (isFirstRender.current) {
      return;
    }

    const mainEl = mainRef.current;
    if (!mainEl) {
      return;
    }

    const useAlt = mainEl.classList.contains('page-transition-enter-a');
    mainEl.classList.remove('page-transition-enter-a', 'page-transition-enter-b');
    mainEl.classList.add(useAlt ? 'page-transition-enter-b' : 'page-transition-enter-a');
  }, [pathname]);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    window.scrollTo(0, 0);
    const heading = document.querySelector<HTMLElement>('main h1');
    heading?.focus();
  }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col bg-bg text-text">
      <a
        href="#main-content"
        inert={mobileOpen}
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-text-on-accent"
      >
        Skip to content
      </a>

      <Navbar mobileOpen={mobileOpen} onMobileOpenChange={setMobileOpen} />

      <main
        id="main-content"
        ref={mainRef}
        tabIndex={-1}
        inert={mobileOpen}
        className="flex-1 outline-none"
      >
        {children}
      </main>

      <Footer inert={mobileOpen} />
      <WhatsAppFloat inert={mobileOpen} />
    </div>
  );
}
