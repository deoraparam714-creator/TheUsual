'use client';

import Image from 'next/image';
import { useRef } from 'react';
import { NameSticker } from '@/components/brand/NameSticker';
import { ProteinBadge } from '@/components/brand/ProteinBadge';
import { gsap, useGSAP } from '@/lib/gsap';

type Print = { src: string; alt: string; caption: string; x: number; y: number; r: number; pos: string; sticker?: 'protein' | 'name' };

// x is a percent of the card's own width, y in px, r in degrees: a loose fan, like prints dropped on a table.
const PRINTS: Print[] = [
  { src: '/images/bowl-ghee-roast.jpg', alt: 'Ghee Roast Bowl with paneer, dal makhani and rice', caption: 'ghee roast bowl', x: -78, y: 18, r: -13, pos: '50% 50%' },
  { src: '/images/roll-chipotle-cheese.jpg', alt: 'Chipotle Cheese Roll cut in half', caption: 'chipotle cheese roll', x: -26, y: -14, r: -4, pos: '55% 50%', sticker: 'protein' },
  { src: '/images/cold-coffee.jpg', alt: 'Cold coffee in a the usual cup', caption: 'cold coffee, less sweet', x: 26, y: 10, r: 6, pos: '50% 40%', sticker: 'name' },
  { src: '/images/roll-makhani-dunk.jpg', alt: 'Makhani Dunk roll with makhani gravy to dip', caption: 'makhani dunk', x: 78, y: -8, r: 14, pos: '50% 50%' },
];

/**
 * The hero's lunch spread: four prints deal out from a pile on load, drift a little while you look,
 * and fan wider as you scroll away. Static fan for reduced motion and no-JS.
 */
export function HeroStack({ className }: { className?: string }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const cards = gsap.utils.toArray<HTMLElement>('[data-print]', root.current!);
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        cards.forEach((c, i) => {
          const p = PRINTS[i];
          gsap.fromTo(
            c,
            { xPercent: -50, yPercent: -50, x: 0, y: 140, rotate: gsap.utils.random(-6, 6), scale: 0.8, opacity: 0 },
            { xPercent: -50 + p.x, y: p.y, rotate: p.r, scale: 1, opacity: 1, duration: 1.1, delay: 0.55 + i * 0.11, ease: 'back.out(1.4)' },
          );
          // Each print breathes on its own rhythm (inner element, so it never fights the scroll fan).
          gsap.to(c.firstElementChild, { y: i % 2 ? 6 : -6, rotate: i % 2 ? 0.8 : -0.8, duration: 2.6 + i * 0.4, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 1.6 });
          // The wider fan on scroll is desktop only: on phones the text sits right under the prints.
          if (!window.matchMedia('(min-width: 768px)').matches) return;
          gsap.to(c, {
            xPercent: -50 + p.x * 1.35,
            y: p.y + (i % 2 ? 40 : -30),
            rotate: p.r * 1.45,
            ease: 'none',
            immediateRender: false,
            scrollTrigger: { trigger: root.current, start: 'top 35%', end: 'bottom top', scrub: 0.6 },
          });
        });
        gsap.fromTo('[data-sticker]', { scale: 0, rotate: -40 }, { scale: 1, rotate: 0, duration: 0.8, delay: 1.25, ease: 'back.out(2.2)', stagger: 0.15 });
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <div ref={root} className={['relative', className].filter(Boolean).join(' ')} aria-label="Today's lunch: bowls, rolls and cold coffee" role="img">
      {PRINTS.map((p) => (
        <div
          key={p.src}
          data-print
          className="hero-print absolute left-1/2 top-1/2 w-[42%] max-w-[15rem] will-change-transform"
          style={{ transform: `translate(${-50 + p.x}%, -50%) translateY(${p.y}px) rotate(${p.r}deg)` }}
        >
          <figure className="relative rounded-[6px] bg-[#fdfbf6] p-[5%] pb-[16%] shadow-[0_24px_50px_-20px_rgb(28_26_23_/_0.45),0_2px_6px_rgb(28_26_23_/_0.08)]">
            <div className="relative aspect-[4/5] overflow-hidden rounded-[3px] bg-toast">
              <Image src={p.src} alt="" fill sizes="(min-width: 768px) 15rem, 42vw" className="object-cover" style={{ objectPosition: p.pos }} preload={p.sticker === 'protein'} />
            </div>
            <figcaption className="hand absolute inset-x-0 bottom-[3%] text-center text-[clamp(0.95rem,3.6vw,1.35rem)] leading-none text-espresso/80">{p.caption}</figcaption>
            {p.sticker === 'protein' && (
              <div data-sticker className="absolute -right-[16%] -top-[14%] w-[48%]">
                <ProteinBadge className="w-full text-[clamp(7px,1.9vw,10px)]" />
              </div>
            )}
            {p.sticker === 'name' && (
              <div data-sticker className="absolute -bottom-[10%] -right-[12%] w-[46%] rotate-[-8deg]">
                <NameSticker name="Riya" className="w-full shadow-md" />
              </div>
            )}
          </figure>
        </div>
      ))}
    </div>
  );
}
