import { Lines } from '@/components/motion/Lines';
import { Reveal } from '@/components/motion/Reveal';
import { ButtonLink } from '@/components/ui/Button';
import { Container, Dot } from '../Section';
import { HeroStack } from './HeroStack';

const PROOF = ['Home-style recipes', '35g+ protein in every roll', 'Ready by 1'];

/** Problem and answer in the first screen: lunch for students and office-goers, made like home. */
export function Hero() {
  return (
    <section className="relative overflow-hidden pb-14 pt-28 md:pb-20 md:pt-36" aria-labelledby="hero-title">
      <Container>
        <div className="relative">
          <Lines
            as="h1"
            id="hero-title"
            className="t-display"
            delay={120}
            stagger={110}
            lines={[
              'Lunch that',
              <>
                feels like <span className="accent">home</span>
                <Dot />
              </>,
            ]}
          />
          {/* A note in the margin, like someone scribbled it on the menu. */}
          <Reveal variant="zoom" delay={900} className="pointer-events-none absolute right-[8%] top-[0.4rem] hidden w-[13rem] md:block">
            <p className="hand rotate-[-6deg] text-[1.35rem] leading-[1.05] text-espresso md:text-[1.9rem]" aria-hidden>
              no more canteen thali
            </p>
            <svg viewBox="0 0 80 60" className="ml-4 mt-1 w-12 rotate-[8deg] text-espresso md:ml-10 md:w-16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
              <path d="M70 4 C 60 30, 40 44, 10 50" />
              <path d="M10 50 L 22 40 M10 50 L 24 56" />
            </svg>
          </Reveal>
        </div>

        <div className="mt-4 grid grid-cols-1 items-center gap-6 md:mt-12 md:grid-cols-12 md:gap-8">
          <div className="md:col-span-6">
            <Reveal delay={350}>
              <p className="t-body-lg max-w-[40ch] text-grind">
                <span className="font-semibold text-espresso">Canteen food again? Not today.</span> Tasty, high-protein, home-style rolls and bowls for students and office-goers at Mesa, Bengaluru.
              </p>
            </Reveal>
            <Reveal delay={450} className="mt-7 flex flex-wrap gap-3">
              <ButtonLink href="/order" variant="espresso" arrow>
                Order lunch
              </ButtonLink>
              <ButtonLink href="/menu" variant="outline">
                See the menu
              </ButtonLink>
            </Reveal>
            <ul className="mt-8 flex flex-wrap gap-2" aria-label="What you get">
              {PROOF.map((p, i) => (
                <Reveal as="li" key={p} delay={600 + i * 90} className="inline-flex items-center gap-2 rounded-full border border-line-strong px-3.5 py-1.5 text-sm font-medium">
                  <span className="size-1.5 rounded-full bg-lime" aria-hidden />
                  {p}
                </Reveal>
              ))}
            </ul>
          </div>
          <HeroStack className="order-first h-[clamp(260px,70vw,330px)] md:order-none md:col-span-6 md:h-[clamp(380px,40vw,520px)]" />
        </div>
      </Container>
    </section>
  );
}
