import { Suspense, useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useReducedMotion } from '@/hooks';
import { PageLoader } from '@/components/common/PageLoader';
import { PlaceholderDialog, type PlaceholderPageInfo } from '@/components/common/PlaceholderDialog';
import { PublicVoiceDemoProvider } from '@/components/common/PublicVoiceDemoContext';
import { Footer } from '@/components/Footer';
import { NavBar } from '@/components/NavBar';

export function PublicLayout(): JSX.Element {
  const reducedMotion = useReducedMotion();
  const { pathname, hash } = useLocation();
  const [scrollProgress, setScrollProgress] = useState<number>(0);
  const [pointer, setPointer] = useState<{ x: number; y: number }>({ x: -400, y: -400 });
  const [placeholderItem, setPlaceholderItem] = useState<PlaceholderPageInfo | null>(null);

  useEffect(() => {
    const updateProgress = (): void => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      setScrollProgress(max > 0 ? (window.scrollY / max) * 100 : 0);
    };
    window.addEventListener('scroll', updateProgress, { passive: true });
    updateProgress();
    return () => window.removeEventListener('scroll', updateProgress);
  }, [pathname]);

  useEffect(() => {
    if (reducedMotion) return;
    const handleMove = (event: MouseEvent): void => {
      setPointer({ x: event.clientX, y: event.clientY });
    };
    window.addEventListener('mousemove', handleMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMove);
  }, [reducedMotion]);

  // Scroll restoration & hash target scrolling across route transitions
  useEffect(() => {
    if (hash) {
      const id = hash.replace(/^#/, '');
      const timer = window.setTimeout(() => {
        const el = document.getElementById(id);
        if (el) {
          el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
        }
      }, 60);
      return () => window.clearTimeout(timer);
    }

    window.scrollTo({ top: 0, behavior: 'auto' });
    return undefined;
  }, [pathname, hash, reducedMotion]);

  return (
    <PublicVoiceDemoProvider>
      <div
        aria-hidden="true"
        style={{ width: `${scrollProgress}%` }}
        className="fixed left-0 top-0 z-40 h-[3px] bg-navy"
      />
      {!reducedMotion ? (
        <div
          aria-hidden="true"
          style={{ left: `${pointer.x}px`, top: `${pointer.y}px` }}
          className="pointer-events-none fixed z-0 h-[340px] w-[340px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-powder/35 blur-3xl"
        />
      ) : null}

      <NavBar onOpenPlaceholder={setPlaceholderItem} />

      <main id="main-content" className="min-h-[60vh]">
        <Suspense fallback={<PageLoader />}>
          <Outlet />
        </Suspense>
      </main>

      <Footer onOpenPlaceholder={setPlaceholderItem} />

      <PlaceholderDialog
        item={placeholderItem}
        onOpenChange={(open) => {
          if (!open) setPlaceholderItem(null);
        }}
      />
    </PublicVoiceDemoProvider>
  );
}
