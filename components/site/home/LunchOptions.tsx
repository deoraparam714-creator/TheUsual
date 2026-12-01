'use client';

import { useRef } from 'react';
import { Tally } from '@/components/brand/Tally';
import { ButtonLink } from '@/components/ui/Button';
import { gsap, useGSAP } from '@/lib/gsap';
import { Container, Dot, Eyebrow } from '../Section';

const OPTIONS = [
  { t: 'The canteen thali', d: 'Same taste. Every. Single. Day.' },
  { t: 'A sad sandwich', d: 'Gone in ten minutes, hungry by four.' },
  { t: 'That fancy salad', d: 'Costs a lot, fills you a little.' },
  { t: 'Skipping lunch', d: 'We’ve all done it. Please don’t.' },
];

const ANSWERS = [
  { t: 'Tasty', d: 'Home-style recipes we’d eat every day.' },
  { t: 'High-protein', d: '35g+ protein from 80–100g paneer in every roll.' },
  { t: 'Homely', d: 'Made fresh, the same way, priced for every day.' },
];

/**
 * The story in one scroll: the 1 pm options get struck out one by one with a lime marker,
 * then the answer card lands. Reduced motion shows the struck list and the card as they are.
 */
export function LunchOptions() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.utils.toArray<HTMLElement>('[data-option]', root.current!).forEach((row) => {
          const strike = row.querySelector('[data-strike]');
          const text = row.querySelectorAll('[data-text]');
          const tl = gsap.timeline({ scrollTrigger: { trigger: row, start: 'top 72%', end: 'top 42%', scrub: 0.5 } });
          tl.fromTo(row, { opacity: 0, y: 40, filter: 'blur(6px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.4, ease: 'power2.out' })
            .fromTo(strike, { scaleX: 0 }, { scaleX: 1, duration: 0.5, ease: 'power2.inOut' }, 0.35)
            .fromTo(text, { opacity: 1 }, { opacity: 0.55, duration: 0.3 }, 0.6);
        });
        gsap.from('[data-answer]', {
          y: 80,
          rotate: -3,
          scale: 0.94,
          opacity: 0,
          duration: 1.1,
          ease: 'back.out(1.5)',
          scrollTrigger: { trigger: '[data-answer]', start: 'top 82%', once: true },
        });
        gsap.from('[data-answer-item]', { y: 30, opacity: 0, duration: 0.8, ease: 'power3.out', stagger: 0.12, scrollTrigger: { trigger: '[data-answer]', start: 'top 70%', once: true } });
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} className="py-24 md:py-36" aria-labelledby="options-title">
      <Container>
        <div className="grid grid-cols-1 gap-12 md:grid-cols-12 md:gap-8">
          <div className="md:col-span-5">
            <div className="md:sticky md:top-32">
              <Eyebrow>The 1 pm problem</Eyebrow>
              <h2 id="options-title" className="t-headline mt-5">
                It’s 1 pm. You’re starving. Your <span className="accent">options</span>:
              </h2>
            </div>
          </div>

          <ol className="md:col-span-7">
            {OPTIONS.map((o, i) => (
              <li key={o.t} data-option className="border-b border-line py-6 first:border-t md:py-8">
                <div className="flex items-baseline gap-4">
                  <span className="t-label w-6 shrink-0 text-grind">{String(i + 1).padStart(2, '0')}</span>
                  <div className="min-w-0">
                    <p className="relative inline-block t-title">
                      <span data-text>{o.t}</span>
                      <span data-strike aria-hidden className="strike absolute left-[-3%] top-[50%] h-[0.13em] w-[106%] origin-left -rotate-2 rounded-full bg-lime" />
                    </p>
                    <p data-text className="mt-2 text-grind">{o.d}</p>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div data-answer className="on-dark relative mt-16 overflow-hidden rounded-[28px] bg-espresso p-7 text-milk md:mt-24 md:p-14">
          <div className="flex items-start justify-between gap-6">
            <div>
              <p className="t-label text-lime">Or…</p>
              <p className="t-display mt-3 !text-[clamp(2.75rem,8vw,6.5rem)]">
                your <span className="accent">usual</span>
                <Dot />
              </p>
            </div>
            <Tally count={5} className="w-14 shrink-0 text-milk md:w-24" label="A full tally" />
          </div>
          <ul className="mt-10 grid grid-cols-1 gap-6 border-t border-milk/15 pt-8 md:mt-14 md:grid-cols-3 md:gap-10">
            {ANSWERS.map((a) => (
              <li key={a.t} data-answer-item>
                <p className="t-title">
                  {a.t}
                  <Dot />
                </p>
                <p className="mt-2 text-milk/65">{a.d}</p>
              </li>
            ))}
          </ul>
          <div data-answer-item className="mt-10 flex flex-wrap gap-3 md:mt-14">
            <ButtonLink href="/order" variant="lime" size="lg" arrow>
              Order lunch
            </ButtonLink>
            <ButtonLink href="/about" variant="ghost-light" size="lg">
              Why we started
            </ButtonLink>
          </div>
        </div>
      </Container>
    </section>
  );
}
