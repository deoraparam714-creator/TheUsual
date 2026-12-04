'use client';

import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Answers } from '@/lib/answers';
import type { Draft } from '@/lib/client/session';
import {
  AGE_GROUPS,
  DIETARY_PREFERENCES,
  FRUSTRATIONS,
  LATEST_MEAL_PRICES,
  LATEST_MEAL_SOURCES,
  LIVING_SITUATIONS,
  MAX_PRIORITIES,
  MEAL_PRIORITIES,
  MEAL_SOURCES,
  NEIGHBOURHOOD_AUTOCOMPLETE,
  NEIGHBOURHOOD_SUGGESTIONS,
  OCCUPATIONS,
  PURCHASE_FREQUENCIES,
  STORY_BONUS_MIN_CHARS,
  XP_STORY_BONUS,
  labelOf,
  type QuestionId,
} from '@/lib/questions';
import { LIMITS } from '@/lib/schema';
import { Chip, OptionCard, OptionGroup, TextField, cx } from './ui';

export type QProps = {
  a: Answers;
  /** Update answers without moving on. */
  set: (patch: Partial<Answers>) => void;
  /** Update a single-choice answer; may move on automatically the first time it is answered. */
  pick: (patch: Partial<Answers>, autoAdvance: boolean) => void;
  order: Draft['order'];
  storyNudged: boolean;
  onSkipRecall: () => void;
};

type Copy = { title: React.ReactNode; helper?: React.ReactNode };

export const QUESTION_COPY: Record<QuestionId, (a: Answers) => Copy> = {
  q1: () => ({ title: 'Which age group are you in?' }),
  q2: () => ({ title: 'What’s your current work or study situation?' }),
  q3: () => ({ title: 'Where do you spend most of your weekdays in Bengaluru?', helper: 'Just the area, like where your college or office is. No exact addresses.' }),
  q4: () => ({ title: 'What’s your current living situation?' }),
  q5: () => ({ title: 'What’s your food preference?' }),
  q6: () => ({ title: 'Where do your weekday lunches and dinners usually come from?', helper: 'Pick all that apply.' }),
  q7: () => ({ title: 'In the last 7 days, how many times did you purchase a ready-made lunch or dinner?', helper: 'No right or wrong week. Roughly what actually happened is perfect.' }),
  q8: (a) =>
    a.purchase_frequency === '0'
      ? { title: 'Let’s rewind to the last time you bought a ready-made meal.', helper: 'Even if it was a while ago. Think of that one meal.' }
      : { title: 'Let’s rewind to your most recent purchased meal.', helper: 'Think of that one specific meal, not a typical one.' },
  q9: () => ({ title: 'When choosing your everyday meals, what matters MOST to you?', helper: 'Pick up to three.' }),
  q10: () => ({ title: 'What’s your BIGGEST frustration with your current everyday food options?', helper: 'Pick the one that bothers you most.' }),
  q11: () => ({ title: 'Tell us about the last time this actually happened.' }),
};

function OtherInput({ value, onChange, label, placeholder, autoFocus = true }: { value?: string; onChange: (v: string) => void; label: string; placeholder: string; autoFocus?: boolean }) {
  return (
    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
      <TextField
        label={label}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        maxLength={LIMITS.other}
        autoFocus={autoFocus}
        className="pt-3"
        autoComplete="off"
      />
    </motion.div>
  );
}

// ── Level 1

function Q1({ a, pick }: QProps) {
  return (
    <OptionGroup label="Age group" className="grid grid-cols-2 gap-3">
      {AGE_GROUPS.map((o, i) => (
        <OptionCard key={o.code} index={i} tile label={<span className="font-display text-[1.5rem] font-medium leading-none">{o.label}</span>} selected={a.age_group === o.code} onSelect={() => pick({ age_group: o.code }, true)} />
      ))}
    </OptionGroup>
  );
}

function Q2({ a, set, pick }: QProps) {
  return (
    <>
      <OptionGroup label="Work or study situation" className="grid gap-2.5">
        {OCCUPATIONS.map((o, i) => (
          <OptionCard key={o.code} index={i} label={o.label} selected={a.occupation === o.code} onSelect={() => pick({ occupation: o.code }, o.code !== 'other')} />
        ))}
      </OptionGroup>
      <AnimatePresence>
        {a.occupation === 'other' && <OtherInput label="What do you do? (optional)" placeholder="e.g. Homemaker, between jobs" value={a.occupation_other} onChange={(v) => set({ occupation_other: v })} />}
      </AnimatePresence>
    </>
  );
}

function Q3({ a, set }: QProps) {
  const input = useRef<HTMLInputElement>(null);
  const [typing, setTyping] = useState(false);
  const value = a.neighbourhood ?? '';
  const matches = useMemo(() => {
    const q = value.trim().toLowerCase();
    if (!typing || q.length < 2) return [];
    return NEIGHBOURHOOD_AUTOCOMPLETE.filter((n) => n.toLowerCase().includes(q) && n.toLowerCase() !== q).slice(0, 5);
  }, [value, typing]);

  return (
    <div>
      <TextField
        ref={input}
        label="Your weekday area"
        hideLabel
        value={value}
        onChange={(e) => {
          setTyping(true);
          set({ neighbourhood: e.target.value });
        }}
        placeholder="Type your area, e.g. Koramangala"
        maxLength={LIMITS.neighbourhood}
        autoComplete="off"
        enterKeyHint="next"
      />
      <AnimatePresence>
        {matches.length > 0 && (
          <motion.ul initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-2 overflow-hidden rounded-2xl border-2 border-line bg-paper" aria-label="Suggestions">
            {matches.map((m) => (
              <li key={m}>
                <button
                  type="button"
                  className="block min-h-11 w-full px-4 py-2.5 text-left font-medium hover:bg-cream focus-visible:bg-cream"
                  onClick={() => {
                    set({ neighbourhood: m });
                    setTyping(false);
                  }}
                >
                  {m}
                </button>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
      <p className="mt-6 t-eyebrow text-ink-mute">Popular picks</p>
      <OptionGroup label="Suggested neighbourhoods" className="mt-3 flex flex-wrap gap-2">
        {NEIGHBOURHOOD_SUGGESTIONS.map((n, i) => (
          <Chip
            key={n}
            index={i}
            label={n}
            selected={value.trim().toLowerCase() === n.toLowerCase()}
            onSelect={() => {
              set({ neighbourhood: n });
              setTyping(false);
            }}
          />
        ))}
        <Chip
          index={NEIGHBOURHOOD_SUGGESTIONS.length}
          label="Other"
          selected={false}
          onSelect={() => {
            if (NEIGHBOURHOOD_SUGGESTIONS.includes(value)) set({ neighbourhood: '' });
            input.current?.focus();
          }}
        />
      </OptionGroup>
    </div>
  );
}

function Q4({ a, set, pick }: QProps) {
  return (
    <>
      <OptionGroup label="Living situation" className="grid gap-2.5">
        {LIVING_SITUATIONS.map((o, i) => (
          <OptionCard key={o.code} index={i} label={o.label} selected={a.living_situation === o.code} onSelect={() => pick({ living_situation: o.code }, o.code !== 'other')} />
        ))}
      </OptionGroup>
      <AnimatePresence>
        {a.living_situation === 'other' && <OtherInput label="Tell us more (optional)" placeholder="e.g. With relatives" value={a.living_situation_other} onChange={(v) => set({ living_situation_other: v })} />}
      </AnimatePresence>
    </>
  );
}

function Q5({ a, set, pick }: QProps) {
  return (
    <>
      <OptionGroup label="Food preference" className="grid gap-2.5">
        {DIETARY_PREFERENCES.map((o, i) => (
          <OptionCard key={o.code} index={i} label={o.label} selected={a.dietary_preference === o.code} onSelect={() => pick({ dietary_preference: o.code }, o.code !== 'other')} />
        ))}
      </OptionGroup>
      <AnimatePresence>
        {a.dietary_preference === 'other' && <OtherInput label="Tell us more (optional)" placeholder="e.g. Jain, eggetarian on weekends" value={a.dietary_preference_other} onChange={(v) => set({ dietary_preference_other: v })} />}
      </AnimatePresence>
    </>
  );
}

// ── Level 2

function Q6({ a, set, order }: QProps) {
  const toggle = (code: string) => set({ meal_sources: a.meal_sources.includes(code) ? a.meal_sources.filter((c) => c !== code) : [...a.meal_sources, code] });
  return (
    <>
      <OptionGroup label="Meal sources" multi className="grid gap-2.5">
        {order.q6.map((code, i) => (
          <OptionCard key={code} index={i} multi label={labelOf(MEAL_SOURCES, code)} selected={a.meal_sources.includes(code)} onSelect={() => toggle(code)} />
        ))}
      </OptionGroup>
      <p className="mt-4 text-sm font-medium text-ink-mute" aria-live="polite">
        {a.meal_sources.length === 0 ? 'Select at least one.' : `${a.meal_sources.length} selected`}
      </p>
    </>
  );
}

const DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

/** A playful week strip: one plate per bought meal, never a score. */
function WeekStrip({ plates, answered }: { plates: number; answered: boolean }) {
  return (
    <div className="rounded-[var(--radius-card)] border-2 border-line bg-paper p-4 shadow-[var(--shadow-card)]" aria-hidden>
      <div className="grid grid-cols-7 gap-1.5">
        {DAYS.map((d, i) => {
          const on = i < plates;
          return (
            <div key={i} className="flex flex-col items-center gap-2">
              <div className={cx('relative grid aspect-square w-full max-w-12 place-items-center rounded-full border-2 transition-colors duration-300', on ? 'border-ink bg-gold-soft' : 'border-dashed border-line-strong bg-cream')}>
                <AnimatePresence>
                  {on && (
                    <motion.svg
                      key="meal"
                      viewBox="0 0 24 24"
                      className="size-[62%]"
                      initial={{ scale: 0, rotate: -40, y: -10 }}
                      animate={{ scale: 1, rotate: 0, y: 0 }}
                      exit={{ scale: 0, opacity: 0 }}
                      transition={{ type: 'spring', stiffness: 460, damping: 18, delay: i * 0.05 }}
                    >
                      <path d="M3.5 11.5h17a8.5 8.5 0 0 1-17 0Z" fill="#e85d3f" stroke="#16332a" strokeWidth="1.5" strokeLinejoin="round" />
                      <path d="M8.5 8.5c-.9-1.1.9-1.9 0-3.1M12 8.5c-.9-1.1.9-1.9 0-3.1M15.5 8.5c-.9-1.1.9-1.9 0-3.1" stroke="#16332a" strokeWidth="1.4" strokeLinecap="round" fill="none" />
                    </motion.svg>
                  )}
                </AnimatePresence>
              </div>
              <span className="text-xs font-semibold text-ink-mute">{d}</span>
            </div>
          );
        })}
      </div>
      <p className="mt-3 text-center text-sm font-medium text-ink-soft">{answered ? (plates === 0 ? 'No bought meals this week' : plates === 7 ? 'Bought meals most days' : `About ${plates === 2 ? '1–2' : plates === 4 ? '3–4' : '5–6'} bought meals`) : 'Your week, roughly'}</p>
    </div>
  );
}

function Q7({ a, pick }: QProps) {
  const sel = PURCHASE_FREQUENCIES.find((f) => f.code === a.purchase_frequency);
  return (
    <>
      <WeekStrip plates={sel?.plates ?? 0} answered={!!sel} />
      <OptionGroup label="Bought meals in the last 7 days" className="mt-4 grid gap-2.5">
        {PURCHASE_FREQUENCIES.map((o, i) => (
          <OptionCard
            key={o.code}
            index={i}
            label={o.label}
            selected={a.purchase_frequency === o.code}
            onSelect={() => pick({ purchase_frequency: o.code, ...(o.code !== '0' ? { recall_skipped: false } : {}) }, true)}
          />
        ))}
      </OptionGroup>
    </>
  );
}

function Step({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-[var(--radius-card)] border-2 border-line bg-paper/70 p-4">
      <h2 className="flex items-center gap-2.5 text-[1.02rem] font-semibold">
        <span className="grid size-6 place-items-center rounded-full bg-ink text-xs font-bold text-cream">{n}</span>
        {title}
      </h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function Q8({ a, set, onSkipRecall }: QProps) {
  const zero = a.purchase_frequency === '0';
  // Any edit means they do have a meal to talk about.
  const edit = (patch: Partial<Answers>) => set({ ...patch, recall_skipped: false });
  return (
    <div className="grid gap-3">
      {a.recall_skipped && zero && (
        <p className="rounded-2xl bg-sage px-4 py-3 text-sm font-medium" role="status">
          Skipped. If a meal comes to mind, fill it in below and we’ll use that instead.
        </p>
      )}
      <Step n="A" title="What did you eat?">
        <TextField
          label="What did you eat?"
          hideLabel
          value={a.latest_meal_description ?? ''}
          onChange={(e) => edit({ latest_meal_description: e.target.value })}
          placeholder="Paneer roll, rice bowl, dosa, thali, burger, etc."
          maxLength={LIMITS.mealDescription}
          autoComplete="off"
        />
      </Step>
      <Step n="B" title="Where did you get it?">
        <OptionGroup label="Where did you get it?" className="flex flex-wrap gap-2">
          {LATEST_MEAL_SOURCES.map((o, i) => (
            <Chip key={o.code} index={i} label={o.label} selected={a.latest_meal_source === o.code} onSelect={() => edit({ latest_meal_source: o.code })} />
          ))}
        </OptionGroup>
        <AnimatePresence>
          {a.latest_meal_source === 'other' && <OtherInput label="Where was it from? (optional)" placeholder="e.g. Bakery, friend’s home kitchen" value={a.latest_meal_source_other} onChange={(v) => edit({ latest_meal_source_other: v })} />}
        </AnimatePresence>
      </Step>
      <Step n="C" title="Roughly how much did you pay per person?">
        <OptionGroup label="Price per person" className="flex flex-wrap gap-2">
          {LATEST_MEAL_PRICES.map((o, i) => (
            <Chip key={o.code} index={i} label={o.label} selected={a.latest_meal_price === o.code} onSelect={() => edit({ latest_meal_price: o.code })} />
          ))}
        </OptionGroup>
      </Step>
      {zero && !a.recall_skipped && (
        <button type="button" onClick={onSkipRecall} className="mx-auto mt-1 min-h-11 px-3 text-sm font-semibold text-ink-soft underline decoration-line-strong underline-offset-4 hover:text-ink">
          I genuinely can’t think of one. Skip this.
        </button>
      )}
    </div>
  );
}

function Q9({ a, set, order }: QProps) {
  const [bump, setBump] = useState(0);
  const n = a.meal_priorities.length;
  const full = n >= MAX_PRIORITIES;
  const toggle = (code: string) => {
    if (a.meal_priorities.includes(code)) set({ meal_priorities: a.meal_priorities.filter((c) => c !== code) });
    else if (full) setBump((b) => b + 1);
    else set({ meal_priorities: [...a.meal_priorities, code] });
  };
  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-3 rounded-full border-2 border-line bg-paper px-4 py-2">
        <p key={bump} className={cx('text-sm font-bold tabular-nums', bump > 0 && full && 'animate-shake text-coral-deep')} aria-live="polite">
          {n} of {MAX_PRIORITIES} priorities selected
        </p>
        <div className="flex gap-1.5" aria-hidden>
          {Array.from({ length: MAX_PRIORITIES }, (_, i) => (
            <motion.span key={i} className="size-3 rounded-full border-2 border-ink" animate={{ backgroundColor: i < n ? '#e85d3f' : '#fffbf3', scale: i < n ? [1, 1.35, 1] : 1 }} transition={{ duration: 0.3 }} />
          ))}
        </div>
      </div>
      <OptionGroup label="Your top priorities" multi className="flex flex-wrap gap-2">
        {order.q9.map((code, i) => (
          <Chip key={code} index={i} multi label={labelOf(MEAL_PRIORITIES, code)} selected={a.meal_priorities.includes(code)} dimmed={full} onSelect={() => toggle(code)} />
        ))}
      </OptionGroup>
      <AnimatePresence>
        {full && (
          <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-4 text-sm font-medium text-ink-mute">
            That’s your top three. Tap one to swap it out.
          </motion.p>
        )}
      </AnimatePresence>
    </>
  );
}

// ── Level 3

function Q10({ a, set, pick, order }: QProps) {
  return (
    <>
      <OptionGroup label="Biggest frustration" className="grid gap-2.5">
        {order.q10.map((code, i) => (
          <OptionCard
            key={code}
            index={i}
            label={labelOf(FRUSTRATIONS, code)}
            selected={a.biggest_frustration === code}
            onSelect={() => pick({ biggest_frustration: code }, code !== 'something_else')}
          />
        ))}
      </OptionGroup>
      <AnimatePresence>
        {a.biggest_frustration === 'something_else' && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <TextField
              label="What is it?"
              value={a.frustration_other_text ?? ''}
              onChange={(e) => set({ frustration_other_text: e.target.value })}
              placeholder="In a few words"
              maxLength={LIMITS.frustrationOther}
              autoFocus
              className="pt-3"
              autoComplete="off"
            />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

const GUIDE = ['What were you looking for?', 'What options did you consider?', 'What did you eventually do?', 'What was missing?'];

function Q11({ a, set, storyNudged }: QProps) {
  const [example, setExample] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);
  const len = (a.recent_experience ?? '').trim().length;
  const meter = Math.min(1, len / STORY_BONUS_MIN_CHARS);

  useEffect(() => {
    if (storyNudged) area.current?.focus();
  }, [storyNudged]);

  // Grow with the text so nothing scrolls inside a tiny box on phones.
  useEffect(() => {
    const el = area.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(el.scrollHeight, 168)}px`;
  }, [a.recent_experience]);

  return (
    <div>
      <p className="text-[1.05rem] leading-relaxed text-ink-soft">
        Think about a recent lunch or dinner when you couldn’t find what you wanted, or when your food experience disappointed you.
        {a.biggest_frustration === 'no_problem' && ' Even without a big problem, a small “meh” moment counts.'}
      </p>
      <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {GUIDE.map((g, i) => (
          <motion.li key={g} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.06 }} className="flex items-start gap-2 text-[0.95rem] font-medium">
            <span className="mt-1.5 size-2 shrink-0 rounded-full bg-coral" aria-hidden />
            {g}
          </motion.li>
        ))}
      </ul>

      <AnimatePresence>
        {storyNudged && len === 0 && (
          <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-5 rounded-2xl bg-coral-soft px-4 py-3 text-[0.95rem] font-medium text-ink" role="status">
            This is the most useful answer in the whole quest. Even one honest sentence helps. Or tap <strong>Finish anyway</strong>.
          </motion.p>
        )}
      </AnimatePresence>

      <label htmlFor="story" className="sr-only">
        Your story
      </label>
      <textarea
        ref={area}
        id="story"
        value={a.recent_experience ?? ''}
        onChange={(e) => set({ recent_experience: e.target.value })}
        maxLength={LIMITS.story}
        rows={6}
        placeholder="Start anywhere: what day it was, where you were, what happened…"
        className="mt-5 block w-full resize-none rounded-[var(--radius-card)] border-2 border-line bg-paper px-4 py-4 text-[1.05rem] leading-relaxed text-ink shadow-[var(--shadow-card)] outline-none transition-colors placeholder:text-ink-mute/80 focus:border-ink"
      />
      <div className="mt-3 flex items-center gap-3">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-line/70" aria-hidden>
          <motion.div className={cx('h-full rounded-full', meter >= 1 ? 'bg-ink' : 'bg-gold')} animate={{ width: `${meter * 100}%` }} transition={{ type: 'spring', stiffness: 160, damping: 24 }} />
        </div>
        <span className={cx('shrink-0 text-xs font-bold', meter >= 1 ? 'text-ink' : 'text-ink-mute')} aria-live="polite">
          {meter >= 1 ? `+${XP_STORY_BONUS} XP storyteller bonus` : 'Storyteller bonus'}
        </span>
      </div>

      <div className="mt-5">
        <button type="button" onClick={() => setExample((v) => !v)} aria-expanded={example} className="min-h-11 text-sm font-semibold text-ink-soft underline decoration-line-strong underline-offset-4 hover:text-ink">
          {example ? 'Hide the example' : 'Need an example?'}
        </button>
        <AnimatePresence>
          {example && (
            <motion.blockquote initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
              <p className="mt-2 rounded-2xl border-2 border-dashed border-line-strong px-4 py-3 text-[0.95rem] italic leading-relaxed text-ink-soft">
                “Thursday night after a late class. I wanted something warm before 10 pm. I scrolled two apps and checked the place downstairs, but everything was either shut or far away. I ended up with instant noodles. What was missing was something proper, close by, that late.”
              </p>
              <p className="mt-2 text-xs text-ink-mute">Just an example of the detail that helps. Your situation is probably very different, and that’s what we want to hear.</p>
            </motion.blockquote>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export const QUESTION_BODY: Record<QuestionId, (p: QProps) => React.ReactNode> = { q1: Q1, q2: Q2, q3: Q3, q4: Q4, q5: Q5, q6: Q6, q7: Q7, q8: Q8, q9: Q9, q10: Q10, q11: Q11 };
