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
  const transitionCountRef = useRef(0);
  const [mobileOpen, setMobileOpen] = useState(false);

  useLayoutEffect(() => {
    if (isFirstRender.current) {
      return;
    }

    const main = mainRef.current;
    if (!main) {
      return;
    }

    transitionCountRef.current += 1;
    const isOdd = transitionCountRef.current % 2 === 1;
    main.classList.remove('page-transition-enter-a', 'page-transition-enter-b');
    main.classList.add(isOdd ? 'page-transition-enter-a' : 'page-transition-enter-b');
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
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-sm focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:uppercase focus:tracking-wider focus:text-text-on-accent"
      >
        Skip to content
      </a>

      <Navbar mobileOpen={mobileOpen} onMobileOpenChange={setMobileOpen} />

      <main
        ref={mainRef}
        id="main-content"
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
