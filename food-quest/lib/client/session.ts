'use client';

import { emptyAnswers, type Answers } from '../answers';
import type { Stats } from '../schema';
import { FELT, PAINS, PAINS_PINNED, PRIORITIES, SURVEY_VERSION, TRIGGERS, TRIGGERS_PINNED } from '../questions';
import type { Step } from '../story';

export type Utm = { source?: string; medium?: string; campaign?: string };

export type Draft = {
  v: string;
  id: string;
  startedAt: number | null;
  /** Current screen: the intro, a chapter scene or a question. */
  at: 'intro' | Step;
  answers: Answers;
  utm: Utm;
  /** Option order per shuffled question, fixed for the whole session so Back and refresh never reorder. */
  order: Order;
  honeypot: string;
};

export type Order = { felt: string[]; pain: string[]; trigger: string[]; wants: string[] };

export type Completed = { id: string; answers: Answers; stats: Stats | null; at: number };

const DRAFT_KEY = 'lh:draft';
const DONE_KEY = 'lh:done';
const OPTIN_KEY = 'lh:optin';
const SOUND_KEY = 'lh:sound';

function read<T>(storage: () => Storage, key: string): T | null {
  try {
    const raw = storage().getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}
function write(storage: () => Storage, key: string, value: unknown) {
  try {
    if (value === null) storage().removeItem(key);
    else storage().setItem(key, JSON.stringify(value));
  } catch {
    /* private mode or storage full: the quest still works, it just won't survive a refresh */
  }
}

const session = () => window.sessionStorage;
const local = () => window.localStorage;

export const loadDraft = () => {
  const d = read<Draft>(session, DRAFT_KEY);
  return d && d.v === SURVEY_VERSION ? d : null;
};
export const saveDraft = (d: Draft | null) => write(session, DRAFT_KEY, d);
export const loadCompleted = () => {
  const c = read<Completed>(local, DONE_KEY);
  return c && c.answers && Array.isArray(c.answers.week) ? c : null;
};
export const saveCompleted = (c: Completed | null) => write(local, DONE_KEY, c);
export const loadOptedIn = () => read<boolean>(local, OPTIN_KEY) === true;
export const saveOptedIn = (on: boolean) => write(local, OPTIN_KEY, on);
export const loadSound = () => read<boolean>(local, SOUND_KEY) === true;
export const saveSound = (on: boolean) => write(local, SOUND_KEY, on);

export function uuid(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  // Fallback for non-secure contexts (e.g. testing over a LAN IP).
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

function shuffle<T>(list: T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Randomise option order to reduce position bias, keeping "none/other/skip" style options last. */
const shuffledCodes = (list: readonly { code: string }[], pinned: string[]) => [
  ...shuffle(list.map((o) => o.code).filter((c) => !pinned.includes(c))),
  ...pinned,
];

const clip = (v: string | null) => (v ? v.slice(0, 100) : undefined);

export function readUtm(): Utm {
  const p = new URLSearchParams(window.location.search);
  return {
    source: clip(p.get('utm_source') ?? p.get('source') ?? p.get('ref')),
    medium: clip(p.get('utm_medium')),
    campaign: clip(p.get('utm_campaign')),
  };
}

export function deviceType(): 'mobile' | 'tablet' | 'desktop' {
  const ua = navigator.userAgent;
  const uaMobile = (navigator as Navigator & { userAgentData?: { mobile?: boolean } }).userAgentData?.mobile;
  if (uaMobile || /iPhone|iPod|Android.+Mobile|Mobi/i.test(ua)) return 'mobile';
  const touch = window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
  if (/iPad|Android|Tablet/i.test(ua) || (touch && /Macintosh/.test(ua))) return 'tablet';
  if (touch && Math.min(window.innerWidth, window.innerHeight) < 600) return 'mobile';
  return 'desktop';
}

export function newDraft(utm: Utm): Draft {
  return {
    v: SURVEY_VERSION,
    id: uuid(),
    startedAt: null,
    at: 'intro',
    answers: emptyAnswers(),
    utm,
    order: {
      felt: shuffledCodes(FELT, []),
      pain: shuffledCodes(PAINS, PAINS_PINNED),
      trigger: shuffledCodes(TRIGGERS, TRIGGERS_PINNED),
      wants: shuffledCodes(PRIORITIES, []),
    },
    honeypot: '',
  };
}
