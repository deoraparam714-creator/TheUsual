import Image from 'next/image';
import { ProteinBadge } from '@/components/brand/ProteinBadge';
import { Lines } from '@/components/motion/Lines';
import { Reveal } from '@/components/motion/Reveal';
import { FeelText } from '@/components/motion/FeelText';
import { OpenOutImage } from '@/components/motion/OpenOutImage';
import { ButtonLink } from '@/components/ui/Button';
import { Container, Dot, Eyebrow } from '../Section';

export function Hero() {
  return (
    <section className="relative pt-28 md:pt-40" aria-labelledby="hero-title">
      <Container>
        <Lines
          as="h1"
          id="hero-title"
          className="t-display"
          delay={120}
          stagger={110}
          lines={[
            'Everyone',
            <>
              has a <span className="accent">usual</span>
              <Dot />
            </>,
          ]}
        />

        <div className="mt-8 grid grid-cols-1 items-end gap-6 md:mt-12 md:grid-cols-12">
          <Reveal delay={350} className="md:col-span-6">
            <p className="t-body-lg max-w-[36ch] text-grind">
              Coffee, high-protein paneer rolls &amp; bowls at Mesa, Bengaluru. Pre-order by 11, lunch by 1, your name on the cup.
            </p>
          </Reveal>
          <Reveal delay={450} className="flex gap-3 md:col-span-6 md:justify-end">
            <ButtonLink href="/menu" variant="espresso" arrow>
              See the menu
            </ButtonLink>
            <ButtonLink href="/#find-us" variant="outline">
              Find us
            </ButtonLink>
          </Reveal>
        </div>
      </Container>

      <div className="relative mt-12 md:mt-16">
        <OpenOutImage>
          <figure className="relative aspect-square bg-toast sm:aspect-[16/10] lg:aspect-[16/8]">
            <div data-media className="absolute inset-0 will-change-transform">
              <Image
                src="/images/storefront.jpg"
                alt="the usual: espresso fascia with the logo and ‘regulars welcome.’ on the window, regulars at the long table"
                fill
                preload
                quality={90}
                sizes="100vw"
                className="object-cover object-[22%_50%]"
              />
            </div>
          </figure>
        </OpenOutImage>
        <Container className="pointer-events-none absolute inset-x-0 top-0">
          <Reveal variant="zoom" delay={700} className="absolute -top-8 right-4 z-10 md:-top-10 md:right-14">
            <ProteinBadge className="w-28 text-[12px] md:w-48 md:text-[19px]" />
          </Reveal>
        </Container>
      </div>
    </section>
  );
}

/** The idea in one breath: words light up as you scroll. */
export function Statement() {
  return (
    <section className="py-24 md:py-40" aria-labelledby="statement-title">
      <Container>
        <Reveal variant="fade">
          <Eyebrow className="text-center">The idea</Eyebrow>
        </Reveal>
        <FeelText
          as="h2"
          id="statement-title"
          className="mx-auto mt-8 max-w-[20ch] text-center md:max-w-[34ch] font-display text-[clamp(2rem,6.4vw,5rem)] font-extrabold leading-[1.02] tracking-[-0.03em]"
          parts={[
            { text: 'Chains serve everyone the same.' },
            { text: 'We remember your usual.', accent: true, br: true },
          ]}
        />
        <Reveal delay={150} className="mt-10 flex justify-center md:mt-14">
          <ButtonLink href="/about" variant="outline" arrow>
            Our story
          </ButtonLink>
        </Reveal>
      </Container>
    </section>
  );
}
