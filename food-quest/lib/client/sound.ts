'use client';

// Tiny synthesised sounds: no audio files to load. Off by default; the respondent turns them on.
type Cue = 'tap' | 'select' | 'level' | 'done' | 'error' | 'stamp' | 'send' | 'receive';

let ctx: AudioContext | null = null;

function tone(ac: AudioContext, freq: number, at: number, dur: number, gain = 0.06, type: OscillatorType = 'sine') {
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(gain, at + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(at);
  osc.stop(at + dur + 0.02);
}

const HAPTIC: Partial<Record<Cue, number | number[]>> = { select: 8, stamp: 14, send: 8, receive: 6, done: [12, 60, 18], error: [30, 40, 30] };

export function play(cue: Cue, enabled: boolean) {
  if (typeof window === 'undefined') return;
  // A light tap on phones that support it (Android). Silent everywhere else.
  try {
    const h = HAPTIC[cue];
    if (h && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) navigator.vibrate?.(h);
  } catch {
    /* no vibration */
  }
  if (!enabled) return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    const t = ctx.currentTime;
    switch (cue) {
      case 'tap':
        tone(ctx, 520, t, 0.07, 0.035, 'triangle');
        break;
      case 'select':
        tone(ctx, 660, t, 0.09, 0.05, 'triangle');
        tone(ctx, 880, t + 0.05, 0.12, 0.04, 'triangle');
        break;
      case 'level':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(ctx!, f, t + i * 0.09, 0.28, 0.05, 'triangle'));
        break;
      case 'done':
        [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(ctx!, f, t + i * 0.08, 0.4, 0.045, 'sine'));
        break;
      case 'stamp':
        tone(ctx, 180, t, 0.08, 0.08, 'square');
        tone(ctx, 900, t + 0.02, 0.06, 0.03, 'triangle');
        break;
      case 'send':
        tone(ctx, 740, t, 0.08, 0.035, 'sine');
        break;
      case 'receive':
        tone(ctx, 587.33, t, 0.12, 0.035, 'sine');
        tone(ctx, 880, t + 0.07, 0.16, 0.03, 'sine');
        break;
      case 'error':
        tone(ctx, 220, t, 0.18, 0.05, 'sawtooth');
        break;
    }
  } catch {
    /* audio unavailable: stay silent */
  }
}
