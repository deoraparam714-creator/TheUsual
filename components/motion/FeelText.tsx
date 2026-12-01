'use client';

import { useRef, type ElementType } from 'react';
import { gsap, useGSAP } from '@/lib/gsap';

type Part = { text: string; accent?: boolean; br?: boolean };

/**
 * A statement whose words light up one by one as you scroll through it.
 * Words start faint (never invisible), so it still reads with motion off.
 */
export function FeelText({ parts, as: Tag = 'p', className, id }: { parts: Part[]; as?: ElementType; className?: string; id?: string }) {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const words = gsap.utils.toArray<HTMLElement>('.w', root.current!);
        gsap.fromTo(
          words,
          { opacity: 0.14 },
          { opacity: 1, ease: 'none', stagger: 0.08, scrollTrigger: { trigger: root.current, start: 'top 82%', end: 'bottom 45%', scrub: 0.5 } },
        );
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <Tag ref={root} className={className} id={id}>
      {parts.map((p, i) => (
        <span key={i} className={p.accent ? 'accent' : undefined}>
          {p.br && <br />}
          {p.text.split(' ').map((w, j) => (
            <span key={j} className="w inline-block">
              {w}
              {' '}
            </span>
          ))}
        </span>
      ))}
    </Tag>
  );
}
