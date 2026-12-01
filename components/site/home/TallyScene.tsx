'use client';

import { useRef } from 'react';
import { gsap, useGSAP } from '@/lib/gsap';
import { Container, Dot, Eyebrow } from '../Section';

const VISITS = [
  { t: 'Hi. What’s your name?', d: 'We write it on the cup. That’s where it starts.' },
  { t: 'Same again?', d: 'We remember how you like it.' },
  { t: 'Ghee roast, extra cheese.', d: 'You don’t even have to say it any more.' },
  { t: 'One more to go.', d: 'Your strokes are filling up.' },
  { t: 'That’s a tally.', d: 'Five visits, one regular. The next one’s on us.' },
];

const STROKES = [20, 46, 72, 98];

/**
 * How a regular is made. The section pins while you scroll and the tally draws itself,
 * one stroke per visit, then the lime slash. Pinning is CSS sticky (no DOM rewrites); GSAP only scrubs.
 * Reduced-motion and no-JS visitors get the five visits as a plain list with the tally already drawn.
 */
export function TallyScene() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const el = root.current!;
        const strokes = gsap.utils.toArray<SVGLineElement>('[data-stroke]', el);
        const captions = gsap.utils.toArray<HTMLElement>('[data-visit]', el);
        const counter = el.querySelector<HTMLElement>('[data-count]');
        const bar = el.querySelector<HTMLElement>('[data-bar]');

        gsap.set(strokes, { strokeDasharray: 1, strokeDashoffset: 1 });
        gsap.set(captions, { yPercent: 40, opacity: 0, filter: 'blur(8px)' });
        gsap.set(captions[0], { yPercent: 0, opacity: 1, filter: 'blur(0px)' });

        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: el,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0.7,
            onUpdate: (self) => {
              const v = Math.min(5, Math.max(1, Math.ceil(self.progress * 5 + 0.0001)));
              if (counter) counter.textContent = String(v).padStart(2, '0');
            },
          },
        });

        strokes.forEach((s, i) => {
          const at = i;
          tl.to(s, { strokeDashoffset: 0, duration: 0.55, ease: 'power2.inOut' }, at + 0.15);
          if (i > 0) {
            tl.to(captions[i - 1], { yPercent: -40, opacity: 0, filter: 'blur(8px)', duration: 0.3, ease: 'power2.in' }, at);
            tl.to(captions[i], { yPercent: 0, opacity: 1, filter: 'blur(0px)', duration: 0.4, ease: 'power3.out' }, at + 0.2);
          }
        });
        tl.to(captions[3], { yPercent: -40, opacity: 0, filter: 'blur(8px)', duration: 0.3, ease: 'power2.in' }, 4);
        tl.to(captions[4], { yPercent: 0, opacity: 1, filter: 'blur(0px)', duration: 0.4, ease: 'power3.out' }, 4.2);
        tl.fromTo('[data-tally]', { rotate: 0, scale: 1 }, { rotate: -4, scale: 1.04, duration: 0.5, ease: 'back.out(2)' }, 4.55);
        if (bar) tl.fromTo(bar, { scaleX: 0 }, { scaleX: 1, duration: 5, ease: 'none' }, 0);
        tl.to({}, { duration: 0.6 }); // a beat on the finished tally before the pin lets go
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} className="tally-scene on-dark relative bg-espresso text-milk" aria-labelledby="tally-title">
      <div className="tally-scene__stage">
        <Container className="flex h-full flex-col justify-center pb-8 pt-20 md:py-20">
          <div className="flex items-end justify-between gap-6">
            <div>
              <Eyebrow className="!text-milk/50">How a regular is made</Eyebrow>
              <h2 id="tally-title" className="t-headline mt-5">
                Five visits<span className="text-milk/40">,</span> <span className="accent">one regular</span>
                <Dot />
              </h2>
            </div>
            <p className="tally-scene__count t-label hidden shrink-0 text-milk/50 md:block" aria-hidden>
              Visit <span data-count className="text-milk">01</span> / 05
            </p>
          </div>

          <div className="tally-scene__body mt-8 grid grid-cols-1 items-center gap-8 md:mt-14 md:grid-cols-12 md:gap-8">
            <div className="md:col-span-5">
              <svg data-tally viewBox="0 0 120 120" className="w-[min(40vw,10rem)] [@media(max-height:700px)]:w-[min(30vw,7rem)] md:mx-auto md:w-[min(34vw,26rem)]" fill="none" strokeLinecap="round" role="img" aria-label="A tally of five: four strokes and a lime slash">
                {STROKES.map((x) => (
                  <line key={x} x1={x} y1={14} x2={x} y2={106} stroke="currentColor" strokeOpacity={0.12} strokeWidth={11} />
                ))}
                <line x1={6} y1={84} x2={114} y2={36} stroke="currentColor" strokeOpacity={0.12} strokeWidth={11} />
                {STROKES.map((x) => (
                  <line key={`s${x}`} data-stroke x1={x} y1={14} x2={x} y2={106} stroke="currentColor" strokeWidth={11} pathLength={1} />
                ))}
                <line data-stroke x1={6} y1={84} x2={114} y2={36} stroke="var(--color-lime)" strokeWidth={11} pathLength={1} />
              </svg>
            </div>

            <ol className="tally-scene__visits relative md:col-span-6 md:col-start-7">
              {VISITS.map((v, i) => (
                <li key={v.t} data-visit className="tally-scene__visit">
                  <p className="t-label text-lime">Visit {String(i + 1).padStart(2, '0')}</p>
                  <p className="t-title mt-2 max-w-[16ch] md:mt-4 md:!text-[clamp(2.25rem,3.4vw,3.25rem)]">{v.t}</p>
                  <p className="mt-2 max-w-[32ch] text-milk/65 md:mt-4 md:text-lg">{v.d}</p>
                </li>
              ))}
            </ol>
          </div>

          <div className="tally-scene__track mt-8 h-px w-full bg-milk/15 md:mt-16" aria-hidden>
            <div data-bar className="h-full origin-left bg-lime" style={{ transform: 'scaleX(0)' }} />
          </div>
        </Container>
      </div>
    </section>
  );
}
