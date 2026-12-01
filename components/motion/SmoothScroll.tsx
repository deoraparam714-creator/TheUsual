'use client';

import { ReactLenis, useLenis } from 'lenis/react';
import { usePathname } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { gsap, ScrollTrigger } from '@/lib/gsap';

function ScrollTopOnRoute() {
  const lenis = useLenis();
  const pathname = usePathname();
  useEffect(() => {
    if (!window.location.hash) lenis?.scrollTo(0, { immediate: true, force: true });
    // New page, new layout: let scroll-linked scenes re-measure.
    requestAnimationFrame(() => ScrollTrigger.refresh());
  }, [pathname, lenis]);
  return null;
}

/** Lenis runs on GSAP's clock, and every Lenis scroll updates ScrollTrigger, so scrubbed scenes never drift. */
function GsapBridge() {
  const lenis = useLenis(() => ScrollTrigger.update());
  useEffect(() => {
    if (!lenis) return;
    const tick = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => gsap.ticker.remove(tick);
  }, [lenis]);
  return null;
}

/** Lenis smooth scrolling for the marketing site. Off for reduced-motion users; touch keeps native momentum. */
export function SmoothScroll({ children }: { children: ReactNode }) {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setEnabled(!mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  if (!enabled) return <>{children}</>;
  return (
    <ReactLenis root options={{ lerp: 0.1, wheelMultiplier: 0.9, smoothWheel: true, anchors: true, autoRaf: false }}>
      <GsapBridge />
      <ScrollTopOnRoute />
      {children}
    </ReactLenis>
  );
}
