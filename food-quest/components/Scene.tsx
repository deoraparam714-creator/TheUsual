'use client';

import { motion } from 'motion/react';
import { useEffect, useRef } from 'react';
import { SCENES, type SceneId } from '@/lib/story';
import { Buddy, Moon, Skyline, Sun } from './art';

const ease = [0.22, 1, 0.36, 1] as const;
const DAYS_BACK = ['FRI', 'THU', 'WED', 'TUE', 'MON'];
const BUDDY_SAYS: Record<SceneId, string> = { morning: 'Morning! Yawn…', rewind: 'Rewinding…', lunch: 'Rumble rumble', after: 'Food coma?', evening: 'Wish time!' };

/** Sun position on an arc across the sky: 0 = left horizon, 0.5 = top, 1 = right horizon. */
const sunPos = (t: number) => ({ left: `${8 + t * 84}%`, top: `${58 - Math.sin(Math.PI * t) * 46}%` });

/** Full-screen chapter card between sections. Auto-continues; tap or press Continue to skip. */
export function SceneCard({ id, role, onDone }: { id: SceneId; role: string | null; onDone: () => void }) {
  const s = SCENES[id];
  const heading = useRef<HTMLHeadingElement>(null);
  const done = useRef(false);
  const finish = () => {
    if (done.current) return;
    done.current = true;
    onDone();
  };
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    const t = window.setTimeout(finish, id === 'rewind' ? 3200 : 2900);
    // Enter, Space or Escape skips the card for keyboard users.
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === 'Escape' || e.key === ' ') {
        e.preventDefault();
        finish();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const rewind = id === 'rewind';
  return (
    <motion.div
      className="fixed inset-0 z-40 flex cursor-pointer flex-col overflow-hidden"
      style={{ background: `linear-gradient(180deg, ${s.sky[0]} 0%, ${s.sky[1]} 78%)` }}
      onClick={finish}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
      data-scene={id}
    >
      {/* Sky */}
      <div className="absolute inset-x-0 top-0 h-[36%]" aria-hidden>
        {s.sun !== null && (
          <motion.div className="absolute -translate-x-1/2 -translate-y-1/2" initial={sunPos(Math.max(0, s.sun - 0.12))} animate={sunPos(s.sun)} transition={{ duration: 2.2, ease }}>
            {s.sun > 0.92 ? <Moon size={52} /> : <Sun size={64} />}
          </motion.div>
        )}
        {rewind && (
          <>
            {Array.from({ length: 7 }, (_, i) => (
              <motion.div key={i} className="absolute inset-x-0 h-px bg-ink/15" style={{ top: `${12 + i * 12}%` }} animate={{ x: ['-100%', '100%'] }} transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.12, ease: 'linear' }} />
            ))}
            <div className="absolute inset-x-0 top-[18%] flex justify-center gap-2">
              {DAYS_BACK.map((d, i) => (
                <motion.span
                  key={d}
                  className="rounded-lg border-2 border-ink bg-paper px-2.5 py-1.5 font-mono text-sm font-bold"
                  initial={{ opacity: 0, x: 40, rotateY: -60 }}
                  animate={{ opacity: [0, 1, 1, 0.35], x: 0, rotateY: 0 }}
                  transition={{ delay: 0.3 + i * 0.28, duration: 0.6 }}
                >
                  {d}
                </motion.span>
              ))}
            </div>
            <motion.p className="absolute left-5 top-[max(1.25rem,env(safe-area-inset-top))] font-mono text-sm font-bold text-coral" animate={{ opacity: [1, 0.2, 1] }} transition={{ duration: 1, repeat: Infinity }}>
              ◀◀ REWIND
            </motion.p>
          </>
        )}
      </div>

      {/* Copy */}
      <div className="relative z-10 mx-auto mt-[24vh] w-full max-w-xl px-6">
        <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15, ease }} className="t-eyebrow text-coral">
          {s.chapter} · {s.clock}
        </motion.p>
        <motion.h1 ref={heading} tabIndex={-1} initial={{ opacity: 0, y: 24, filter: 'blur(6px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ delay: 0.25, duration: 0.7, ease }} className="font-display mt-2 text-[clamp(3rem,14vw,5rem)] font-medium leading-[0.95] outline-none">
          {s.title}
        </motion.h1>
        <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.55, duration: 0.6, ease }} className="mt-4 max-w-[30ch] text-[1.15rem] leading-relaxed text-ink-soft">
          {s.line}
        </motion.p>
      </div>

      {/* Ground: the buddy walks in and says something, the city sits on a solid strip that holds the Continue button. */}
      <div className="absolute inset-x-0 bottom-0" aria-hidden>
        <div className="relative">
          <motion.div className="absolute bottom-[clamp(3.5rem,14vw,5.5rem)] left-1/2 z-10 -translate-x-1/2" initial={{ x: '-60vw', opacity: 0 }} animate={{ x: '-50%', opacity: 1 }} transition={{ delay: 0.2, type: 'spring', stiffness: 60, damping: 14 }}>
            <Buddy role={role} mood={id === 'after' ? 'sleepy' : id === 'lunch' ? 'hungry' : id === 'rewind' ? 'thinking' : id === 'evening' ? 'excited' : 'happy'} size={136} />
            <motion.span
              className="absolute -top-5 left-[60%] whitespace-nowrap rounded-2xl rounded-bl-sm border-2 border-ink bg-paper px-3 py-1.5 text-sm font-bold"
              initial={{ opacity: 0, scale: 0.5, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ delay: 1, type: 'spring', stiffness: 320, damping: 16 }}
            >
              {BUDDY_SAYS[id]}
            </motion.span>
          </motion.div>
          <Skyline className="block h-[clamp(7rem,30vw,11rem)] w-full" />
        </div>
        <div className="h-[calc(4.25rem+env(safe-area-inset-bottom))] bg-ink" />
      </div>

      <div className="absolute inset-x-0 bottom-[max(0.9rem,env(safe-area-inset-bottom))] z-20 flex justify-center">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            finish();
          }}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-cream px-6 text-sm font-bold text-ink"
        >
          Continue
          <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
            <path d="M4 10h11M11 5.5 15.5 10 11 14.5" />
          </svg>
        </button>
      </div>
      <motion.div className="absolute inset-x-0 top-0 z-20 h-1 origin-left bg-coral" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: rewind ? 3.2 : 2.9, ease: 'linear' }} aria-hidden />
    </motion.div>
  );
}
