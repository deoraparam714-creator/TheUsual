'use client';

import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import { useProfile } from '@/store/profile';

const EASE = [0.16, 1, 0.3, 1] as const;
const SEEN_KEY = 'the-usual:ssup';

/** One line to brighten the day, picked by the hour in Bengaluru. */
function lineFor(now = new Date()) {
  const h = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', hour12: false }).format(now));
  const pools: string[][] =
    h < 5
      ? [['Up late?', 'Same.'], ['Night owl mode.', 'Respect.']]
      : h < 11
        ? [['Coffee first.', 'Everything else after.'], ['Fresh day.', 'Same usual.'], ['Rise and', 'roll.']]
        : h < 15
          ? [['Lunch,', 'sorted.'], ['35g+ protein.', 'Zero effort.'], ['Hungry?', 'We got you.']]
          : h < 19
            ? [['Long day?', 'Treat yourself.'], ['Chai break?', 'Coffee break.'], ['Halfway there.', 'Refuel.']]
            : [['Evening.', 'You earned it.'], ['Long day?', 'We got you.']];
  return pools[Math.floor(Math.random() * pools.length)];
}

/**
 * A two-second "ssup" splash the first time someone opens the ordering app in a session.
 * Tap anywhere to skip. Reduced-motion users and deep links straight to an item skip it.
 */
export function SsupIntro({ skip = false }: { skip?: boolean }) {
  const reduce = useReducedMotion();
  const name = useProfile((s) => s.name);
  const [show, setShow] = useState(false);
  const [line, setLine] = useState<string[]>(['', '']);

  useEffect(() => {
    if (skip || reduce) return;
    let seen = false;
    try {
      seen = sessionStorage.getItem(SEEN_KEY) === '1';
      sessionStorage.setItem(SEEN_KEY, '1');
    } catch {}
    if (seen) return;
    setLine(lineFor());
    setShow(true);
    const t = setTimeout(() => setShow(false), 2300);
    return () => clearTimeout(t);
  }, [skip, reduce]);

  useEffect(() => {
    if (!show) return;
    const html = document.documentElement;
    html.style.overflow = 'hidden';
    return () => {
      html.style.overflow = '';
    };
  }, [show]);

  const letters = ['s', 's', 'u', 'p'];

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="ssup"
          role="status"
          aria-label={`ssup${name ? ` ${name}` : ''}. ${line.join(' ')}`}
          onClick={() => setShow(false)}
          className="on-dark fixed inset-0 z-[90] flex cursor-pointer flex-col items-center justify-center overflow-hidden bg-espresso px-6 text-milk"
          initial={{ clipPath: 'inset(0 0 0 0)' }}
          exit={{ clipPath: 'inset(0 0 100% 0)', transition: { duration: 0.75, ease: EASE } }}
        >
          {/* soft lime glow that breathes behind the word */}
          <motion.div
            aria-hidden
            className="pointer-events-none absolute left-1/2 top-1/2 size-[90vmin] -translate-x-1/2 -translate-y-1/2 rounded-full bg-lime/25 blur-[90px]"
            initial={{ scale: 0.4, opacity: 0 }}
            animate={{ scale: [0.4, 1.1, 0.95], opacity: [0, 1, 0.8] }}
            transition={{ duration: 1.6, ease: EASE }}
          />

          <div aria-hidden className="relative flex items-end font-display text-[clamp(6rem,30vw,16rem)] font-extrabold leading-[0.85] tracking-[-0.05em]">
            {letters.map((l, i) => (
              <motion.span
                key={i}
                className="inline-block"
                initial={{ y: '110%', rotate: i % 2 ? 12 : -12, opacity: 0 }}
                animate={{ y: ['110%', '-14%', '0%'], rotate: [i % 2 ? 12 : -12, i % 2 ? -4 : 4, 0], opacity: 1 }}
                transition={{ delay: 0.1 + i * 0.08, duration: 0.7, ease: EASE, times: [0, 0.6, 1] }}
              >
                {l}
              </motion.span>
            ))}
            {/* the lime dot drops in and gives a little wave */}
            <motion.span
              className="mb-[0.08em] ml-[0.04em] inline-block size-[0.2em] rounded-full bg-lime"
              initial={{ y: '-260%', scale: 0.4, opacity: 0 }}
              animate={{ y: ['-260%', '0%', '-40%', '0%'], scale: [0.4, 1, 1.15, 1], opacity: 1 }}
              transition={{ delay: 0.5, duration: 0.8, ease: 'easeOut', times: [0, 0.5, 0.75, 1] }}
            />
          </div>

          {name && (
            <motion.p
              aria-hidden
              className="hand relative mt-2 text-4xl text-lime md:text-5xl"
              initial={{ opacity: 0, y: 10, rotate: -6 }}
              animate={{ opacity: 1, y: 0, rotate: -4 }}
              transition={{ delay: 0.75, duration: 0.6, ease: EASE }}
            >
              {name}?
            </motion.p>
          )}

          <div aria-hidden className="relative mt-6 overflow-hidden text-center font-display text-xl font-semibold tracking-[-0.01em] md:text-2xl">
            {line.map((part, i) => (
              <motion.span
                key={i}
                className={['inline-block', i === 1 ? 'ml-2 font-serif italic font-normal text-milk/80' : ''].join(' ')}
                initial={{ y: '100%', opacity: 0 }}
                animate={{ y: '0%', opacity: 1 }}
                transition={{ delay: 0.95 + i * 0.18, duration: 0.6, ease: EASE }}
              >
                {part}
              </motion.span>
            ))}
          </div>

          <motion.p
            aria-hidden
            className="absolute bottom-[max(2rem,env(safe-area-inset-bottom))] text-xs text-milk/40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.4 }}
          >
            tap to skip
          </motion.p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
