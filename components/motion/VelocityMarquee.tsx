'use client';

import { useRef } from 'react';
import { gsap, ScrollTrigger, useGSAP } from '@/lib/gsap';

/**
 * A ribbon that drifts on its own and surges when you scroll fast, then eases back.
 * Content is doubled so a -50% loop is seamless.
 */
export function VelocityMarquee({ items, reverse = false, muted = false, duration = 40, className }: { items: string[]; reverse?: boolean; muted?: boolean; duration?: number; className?: string }) {
  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const loop = gsap.fromTo(track.current, { xPercent: reverse ? -50 : 0 }, { xPercent: reverse ? 0 : -50, duration, ease: 'none', repeat: -1 });
        const st = ScrollTrigger.create({
          trigger: root.current,
          start: 'top bottom',
          end: 'bottom top',
          onToggle: (self) => (self.isActive ? loop.play() : loop.pause()),
          onUpdate: (self) => {
            const boost = Math.min(4, 1 + Math.abs(self.getVelocity()) / 600);
            gsap.to(loop, { timeScale: boost, duration: 0.25, overwrite: true, onComplete: () => void gsap.to(loop, { timeScale: 1, duration: 1.4, ease: 'power2.out' }) });
          },
        });
        return () => st.kill();
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  const run = [...items, ...items, ...items];
  return (
    <div ref={root} className={['overflow-hidden whitespace-nowrap', className].filter(Boolean).join(' ')} aria-hidden>
      <div ref={track} className="inline-flex will-change-transform">
        {[0, 1].map((half) => (
          <div key={half} className="inline-flex shrink-0">
            {run.map((t, i) => (
              <span key={i} className={['font-display text-[clamp(2.5rem,9vw,7rem)] font-extrabold uppercase leading-none tracking-[-0.03em]', muted ? 'opacity-25' : ''].join(' ')}>
                {t}
                <span className="mx-6 inline-block size-[0.22em] rounded-full bg-lime align-middle md:mx-10" />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
