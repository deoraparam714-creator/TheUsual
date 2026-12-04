'use client';

import { CHAT_VERSION, type ChatMessage, type Lang } from '../chat';

export type Utm = { source?: string; medium?: string; campaign?: string };

/** A chat in progress. Lives in this browser tab only, so a refresh resumes it. Nothing is sent to storage until Finish. */
export type Draft = {
  v: string;
  id: string;
  lang: Lang | null;
  startedAt: number | null;
  messages: ChatMessage[];
  /** True once Tara has sent her closing message. */
  ended: boolean;
  utm: Utm;
  honeypot: string;
};

export type Completed = { id: string; lang: Lang; at: number };

const DRAFT_KEY = 'lh:chat';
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
    /* private mode or storage full: the chat still works, it just won't survive a refresh */
  }
}

const session = () => window.sessionStorage;
const local = () => window.localStorage;

export const loadDraft = () => {
  const d = read<Draft>(session, DRAFT_KEY);
  return d && d.v === CHAT_VERSION && Array.isArray(d.messages) ? d : null;
};
export const saveDraft = (d: Draft | null) => write(session, DRAFT_KEY, d);
export const loadCompleted = () => {
  const c = read<Completed>(local, DONE_KEY);
  return c && typeof c.id === 'string' && c.lang ? c : null;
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
  return { v: CHAT_VERSION, id: uuid(), lang: null, startedAt: null, messages: [], ended: false, utm, honeypot: '' };
}
