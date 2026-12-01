'use client';

import { useRef, type ElementType, type ReactNode } from 'react';
import { gsap, useGSAP } from '@/lib/gsap';

type Line = { text: string; className?: string };

/** Letters jump up one by one with a little random tilt and settle, when the title scrolls into view. */
export function PopTitle({ lines, as: Tag = 'h2', className, id, after }: { lines: Line[]; as?: ElementType; className?: string; id?: string; after?: ReactNode }) {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const chars = gsap.utils.toArray<HTMLElement>('.ch', root.current!);
        gsap.from(chars, {
          yPercent: 110,
          opacity: 0,
          rotate: () => gsap.utils.random(-14, 14),
          duration: 1,
          ease: 'back.out(1.7)',
          stagger: 0.035,
          scrollTrigger: { trigger: root.current, start: 'top 88%', once: true },
        });
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <Tag ref={root} className={className} id={id} aria-label={lines.map((l) => l.text).join(' ')}>
      {lines.map((l, i) => (
        <span key={i} aria-hidden className={['block overflow-hidden pb-[0.08em]', l.className].filter(Boolean).join(' ')}>
          {[...l.text].map((c, j) => (
            <span key={j} className="ch inline-block">
              {c === ' ' ? ' ' : c}
            </span>
          ))}
          {i === lines.length - 1 && after}
        </span>
      ))}
    </Tag>
  );
}
