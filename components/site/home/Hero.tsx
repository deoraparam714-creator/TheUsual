import { ProteinBadge } from '@/components/brand/ProteinBadge';
import { FeelText } from '@/components/motion/FeelText';
import { Lines } from '@/components/motion/Lines';
import { Reveal } from '@/components/motion/Reveal';
import { ButtonLink } from '@/components/ui/Button';
import { Container, Dot, Eyebrow } from '../Section';

const PROOF = ['Home-style recipes', '35g+ protein in every roll', 'Pre-order by 11, lunch by 1'];

/** Problem and answer, in the first screen: lunch for people who don't have time for bad lunch. */
export function Hero() {
  return (
    <section className="relative flex min-h-[100svh] flex-col pt-28 md:pt-40" aria-labelledby="hero-title">
      <Container className="relative flex flex-1 flex-col">
        <Reveal variant="fade">
          <Eyebrow>For students &amp; office-goers at Mesa, Bengaluru</Eyebrow>
        </Reveal>
        <Lines
          as="h1"
          id="hero-title"
          className="t-display mt-6 md:mt-8"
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

        <div className="mt-8 grid grid-cols-1 items-end gap-6 md:mt-12 md:grid-cols-12">
          <Reveal delay={350} className="md:col-span-7">
            <p className="t-body-lg max-w-[44ch] text-grind">
              Canteen food that tastes the same every day. Sandwiches that leave you hungry by 3. We fix lunch: tasty, high-protein, home-style rolls and bowls, made fresh and ready when you are.
            </p>
          </Reveal>
          <Reveal delay={450} className="flex flex-wrap gap-3 md:col-span-5 md:justify-end">
            <ButtonLink href="/order" variant="espresso" arrow>
              Order lunch
            </ButtonLink>
            <ButtonLink href="/menu" variant="outline">
              See the menu
            </ButtonLink>
          </Reveal>
        </div>

        <ul className="mt-auto grid grid-cols-1 gap-3 border-t border-line pb-8 pt-6 sm:grid-cols-3 md:pb-12" aria-label="What you get">
          {PROOF.map((p, i) => (
            <Reveal as="li" key={p} delay={600 + i * 100} className="flex items-center gap-3 text-[0.9375rem] font-medium">
              <span className="dot !ml-0" aria-hidden />
              {p}
            </Reveal>
          ))}
        </ul>

        <Reveal variant="zoom" delay={700} className="pointer-events-none absolute right-4 top-[38%] hidden md:block lg:right-12 lg:top-[30%]">
          <ProteinBadge className="w-40 text-[16px] lg:w-48 lg:text-[19px]" />
        </Reveal>
      </Container>
    </section>
  );
}

const ANSWERS = [
  { n: '01', t: 'Tasty', d: 'Home-style recipes we’d happily eat every day. Ghee roast, makhani, chipotle: flavour first, always.' },
  { n: '02', t: 'High-protein', d: '80–100g of paneer and 35g+ protein in every roll. Lunch that carries you through the afternoon, not into a nap.' },
  { n: '03', t: 'Homely', d: 'Made fresh, the same way every time, priced for every day. Your name on the cup, your order remembered.' },
];

/** The story: the 1 pm problem, then our answer. */
export function Story() {
  return (
    <section className="py-24 md:py-40" aria-labelledby="story-title">
      <Container>
        <Reveal variant="fade">
          <Eyebrow>The 1 pm problem</Eyebrow>
        </Reveal>
        <FeelText
          as="h2"
          id="story-title"
          className="mt-8 max-w-[24ch] font-display text-[clamp(1.875rem,5.6vw,4.5rem)] font-extrabold leading-[1.04] tracking-[-0.03em]"
          parts={[
            { text: 'Between classes and calls, lunch becomes whatever is closest. Greasy, pricey, or gone in ten minutes and hungry again by four.' },
            { text: 'You deserve a lunch you look forward to.', accent: true, br: true },
          ]}
        />

        <div className="mt-20 md:mt-32">
          <Reveal variant="fade">
            <Eyebrow>Our answer</Eyebrow>
          </Reveal>
          <ol className="mt-8 grid grid-cols-1 border-t border-line md:grid-cols-3">
            {ANSWERS.map((a, i) => (
              <Reveal as="li" key={a.t} delay={i * 120} className="border-b border-line py-8 md:border-b-0 md:border-r md:px-8 md:py-10 md:first:pl-0 md:last:border-r-0">
                <p className="t-label text-grind">{a.n}</p>
                <h3 className="t-title mt-4">
                  {a.t}
                  <Dot />
                </h3>
                <p className="mt-4 max-w-[34ch] text-grind">{a.d}</p>
              </Reveal>
            ))}
          </ol>
          <Reveal delay={200} className="mt-10 md:mt-14">
            <ButtonLink href="/about" variant="outline" arrow>
              Why we started
            </ButtonLink>
          </Reveal>
        </div>
      </Container>
    </section>
  );
}
