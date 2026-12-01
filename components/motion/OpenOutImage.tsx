'use client';

import { useRef, type ReactNode } from 'react';
import { gsap, useGSAP } from '@/lib/gsap';

/**
 * Full-width media that starts inset with rounded corners (matching the page gutter) and opens out
 * edge to edge as you scroll, while the picture inside settles from a slight zoom.
 */
export function OpenOutImage({ children, className }: { children: ReactNode; className?: string }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const el = root.current!;
        const gutter = () => (window.innerWidth >= 1280 ? 48 : window.innerWidth >= 768 ? 32 : 16);
        const media = el.querySelector<HTMLElement>('[data-media]');
        gsap.fromTo(
          el,
          { clipPath: () => `inset(0px ${gutter()}px 0px ${gutter()}px round 18px)` },
          { clipPath: 'inset(0px 0px 0px 0px round 0px)', ease: 'none', scrollTrigger: { trigger: el, start: 'top 70%', end: 'top 5%', scrub: 0.6, invalidateOnRefresh: true } },
        );
        if (media) gsap.fromTo(media, { scale: 1.18 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <div ref={root} className={['open-out', className].filter(Boolean).join(' ')}>
      {children}
    </div>
  );
}
