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

/**
 * Sections above a scroll scene can change height after first paint (fonts, images, the desktop menu rail
 * switching to its pinned layout). Re-measure every scroll scene whenever the page height settles.
 */
function RefreshOnResize() {
  useEffect(() => {
    let t = 0;
    let last = document.body.scrollHeight;
    const ro = new ResizeObserver(() => {
      const h = document.body.scrollHeight;
      if (Math.abs(h - last) < 2) return;
      last = h;
      clearTimeout(t);
      t = window.setTimeout(() => ScrollTrigger.refresh(), 150);
    });
    ro.observe(document.body);
    return () => {
      ro.disconnect();
      clearTimeout(t);
    };
  }, []);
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
      <RefreshOnResize />
      <ScrollTopOnRoute />
      {children}
    </ReactLenis>
  );
}
