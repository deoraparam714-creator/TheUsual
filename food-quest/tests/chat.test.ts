import { describe, expect, it } from 'vitest';
import { END_MARKER, LIMITS, MarkerFilter, OPENERS, chatRequestSchema, finishSchema, redact, userTurns, type ChatMessage } from '@/lib/chat';
import { insightsSchema } from '@/lib/insights';
import { normaliseIndianMobile, optinSchema } from '@/lib/optin';
import { toApiMessages } from '@/lib/server/claude';
import { toOpenRouterMessages } from '@/lib/server/openrouter';
import { systemPrompt, wrapUpNote } from '@/lib/server/interview';

const id = '7b1c2f7e-9a3d-4c55-8e21-3f6a1d2b9c10';
const openers = (lang: 'en' | 'hi' | 'hinglish' = 'en'): ChatMessage[] => OPENERS[lang].map((content) => ({ role: 'assistant', content }));

describe('redact', () => {
  it('removes emails and phone numbers in common formats', () => {
    expect(redact('mail me at riya.k+lunch@gmail.com ok')).toBe('mail me at [email removed] ok');
    expect(redact('call 98450 12345 please')).toBe('call [number removed] please');
    expect(redact('+91-98450-12345')).toBe('[number removed]');
    expect(redact('Aadhaar 1234 5678 9012')).toBe('Aadhaar [number removed]');
  });
  it('leaves prices, times and short numbers alone', () => {
    const s = 'I pay ₹150-200, lunch at 1:30, 3 days a week, 40 min break';
    expect(redact(s)).toBe(s);
  });
  it('keeps Hindi text intact', () => {
    expect(redact('मैं रोज़ ₹120 का खाना खाता हूँ')).toBe('मैं रोज़ ₹120 का खाना खाता हूँ');
  });
});

describe('MarkerFilter', () => {
  const run = (chunks: string[]) => {
    const f = new MarkerFilter();
    const out = chunks.map((c) => f.push(c)).join('') + f.flush();
    return { out, ended: f.ended };
  };
  it('strips the marker when it arrives whole', () => {
    expect(run([`Thank you so much! ${END_MARKER}`])).toEqual({ out: 'Thank you so much! ', ended: true });
  });
  it('strips the marker when split across chunks and never shows a partial', () => {
    const f = new MarkerFilter();
    const shown = [f.push('Bye! [['), f.push('EN'), f.push('D]]')];
    expect(shown.join('')).toBe('Bye! ');
    expect(shown.some((s) => s.includes('['))).toBe(false);
    expect(f.ended).toBe(true);
  });
  it('lets ordinary brackets through', () => {
    expect(run(['A [note] and [', '[x]] here'])).toEqual({ out: 'A [note] and [[x]] here', ended: false });
  });
});

describe('request validation', () => {
  it('accepts a normal chat turn', () => {
    const ok = chatRequestSchema.safeParse({ id, lang: 'hi', messages: [...openers('hi'), { role: 'user', content: 'मैं student हूँ' }] });
    expect(ok.success).toBe(true);
  });
  it('rejects a turn that does not end with the participant', () => {
    expect(chatRequestSchema.safeParse({ id, lang: 'en', messages: openers() }).success).toBe(false);
  });
  it('rejects over-long participant messages and unknown languages', () => {
    expect(chatRequestSchema.safeParse({ id, lang: 'en', messages: [{ role: 'user', content: 'x'.repeat(LIMITS.userChars + 1) }] }).success).toBe(false);
    expect(chatRequestSchema.safeParse({ id, lang: 'ta', messages: [{ role: 'user', content: 'hi' }] }).success).toBe(false);
  });
  it('rejects a bad id and too many messages', () => {
    expect(chatRequestSchema.safeParse({ id: 'nope', lang: 'en', messages: [{ role: 'user', content: 'hi' }] }).success).toBe(false);
    const many = Array.from({ length: LIMITS.messages + 1 }, (_, i): ChatMessage => ({ role: i % 2 ? 'assistant' : 'user', content: 'ok' }));
    expect(chatRequestSchema.safeParse({ id, lang: 'en', messages: many }).success).toBe(false);
  });
  it('finish payload: defaults utm and blanks empty values', () => {
    const r = finishSchema.parse({ id, lang: 'en', messages: [{ role: 'user', content: 'hi' }], completed: true, durationSeconds: 120 });
    expect(r.utm).toEqual({ source: null, medium: null, campaign: null });
    const r2 = finishSchema.parse({ id, lang: 'en', messages: [{ role: 'user', content: 'hi' }], completed: false, durationSeconds: 5, utm: { source: '  ', campaign: 'insta' } });
    expect(r2.utm).toEqual({ source: null, medium: null, campaign: 'insta' });
  });
});

describe('interviewer prompt', () => {
  it('starts the API conversation with the participant (openers live in the system prompt)', () => {
    const msgs = toApiMessages([...openers(), { role: 'user', content: 'Student' }]);
    expect(msgs).toEqual([{ role: 'user', content: 'Student' }]);
    expect(systemPrompt('en')).toContain(OPENERS.en[2]);
  });
  it('adds a wrap-up note once the chat is long', () => {
    const long: ChatMessage[] = [...openers()];
    for (let i = 0; i < LIMITS.wrapUpAfter; i++) long.push({ role: 'user', content: `a${i}` }, { role: 'assistant', content: `q${i}` });
    long.pop();
    expect(userTurns(long)).toBe(LIMITS.wrapUpAfter);
    const msgs = toApiMessages(long);
    expect(msgs[msgs.length - 1]).toMatchObject({ role: 'system' });
    expect(toApiMessages(long.slice(0, 5)).some((m) => m.role === 'system')).toBe(false);
  });
  it('sets the language rule and never names the brand or product', () => {
    expect(systemPrompt('hi')).toContain('Devanagari');
    expect(systemPrompt('hinglish')).toContain('Roman script');
    for (const l of ['en', 'hi', 'hinglish'] as const) {
      const p = systemPrompt(l).toLowerCase();
      expect(p).not.toContain('the usual');
      expect(p).toContain(END_MARKER.toLowerCase());
    }
  });
});

describe('insights schema', () => {
  it('accepts a sparse summary where most things are unknown', () => {
    const r = insightsSchema.safeParse({
      role: 'student', age_group: 'unknown', area: null, living: 'unknown', diet: 'unknown', usual_sources: [], home_food_days_per_week: null,
      last_lunch_what: null, last_lunch_source: 'unknown', last_lunch_price_inr: null, last_lunch_feeling: null, typical_spend_inr: null, budget_max_inr: null,
      decides_when: 'unknown', lunch_break_minutes: null, pains: [], biggest_pain: 'none', wants: [], ideal_lunch: null, homely_gap: 'unclear',
      homely_gap_evidence: null, quotes: [], summary: 'A student who said very little.', language: 'en', topics_covered: 1, engagement: 'low',
    });
    expect(r.success).toBe(true);
  });
});

describe('opt-in number', () => {
  it('normalises Indian mobiles and rejects others', () => {
    expect(normaliseIndianMobile('98450 12345')).toBe('+919845012345');
    expect(normaliseIndianMobile('+91-98450-12345')).toBe('+919845012345');
    expect(normaliseIndianMobile('09845012345')).toBe('+919845012345');
    expect(normaliseIndianMobile('12345 67890')).toBeNull();
    expect(optinSchema.safeParse({ whatsapp: '555' }).success).toBe(false);
  });
});

describe('providers', () => {
  const openers = (): ChatMessage[] => OPENERS.en.map((content) => ({ role: 'assistant', content }));
  it('OpenRouter conversation: system prompt first, then the participant onwards', () => {
    const c = toOpenRouterMessages('hi', [...openers(), { role: 'user', content: 'Student' }, { role: 'assistant', content: 'Nice' }, { role: 'user', content: 'Canteen' }]);
    expect(c.map((m) => m.role)).toEqual(['system', 'user', 'assistant', 'user']);
    expect(c[0].content).toContain('Devanagari');
    expect(c[1].content).toBe('Student');
    expect(c[0].content).not.toContain('# System note');
  });
  it('wrap-up note appears only once the chat is long', () => {
    const msgs: ChatMessage[] = [...openers()];
    expect(wrapUpNote(msgs)).toBeNull();
    for (let i = 0; i < LIMITS.wrapUpAfter; i++) msgs.push({ role: 'user', content: `a${i}` }, { role: 'assistant', content: `q${i}` });
    expect(wrapUpNote(msgs)).toContain(END_MARKER);
  });
});
