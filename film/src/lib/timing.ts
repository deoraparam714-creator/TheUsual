import timing from '../data/timing.json';

export type SceneId = 's01' | 's02' | 's03' | 's04' | 's05' | 's06' | 's07' | 's08' | 's09' | 's10' | 's11';

export const FPS = timing.fps;
export const DURATION = timing.durationInFrames;

const f = (sec: number) => Math.round(sec * FPS);

const scenes = Object.fromEntries(timing.scenes.map((s) => [s.id, s])) as Record<SceneId, (typeof timing.scenes)[number]>;
const lines = Object.fromEntries(timing.lines.map((l) => [l.id, l])) as Record<string, (typeof timing.lines)[number]>;

export const LINES = timing.lines;

/** Absolute first frame of a scene. */
export const sceneFrom = (id: SceneId) => f(scenes[id].start);
/** Length of a scene in frames (up to the next scene's first frame). */
export const sceneLen = (id: SceneId) => f(scenes[id].end) - f(scenes[id].start);

/**
 * Scene-relative timing helpers, so every animation is keyed to the narration.
 *   const t = sceneClock('s05');
 *   t.at('s05b')        -> frame the line starts
 *   t.end('s05b')       -> frame the line ends
 *   t.word('s05c', 'Three') -> estimated frame the word is spoken (by character position)
 */
export const sceneClock = (id: SceneId) => {
  const base = sceneFrom(id);
  const line = (lid: string) => {
    const l = lines[lid];
    if (!l) throw new Error(`Unknown line ${lid}`);
    return l;
  };
  return {
    len: sceneLen(id),
    at: (lid: string, offsetSec = 0) => f(line(lid).start + offsetSec) - base,
    end: (lid: string, offsetSec = 0) => f(line(lid).end + offsetSec) - base,
    word: (lid: string, word: string, offsetSec = 0) => {
      const l = line(lid);
      const i = l.text.indexOf(word);
      if (i < 0) throw new Error(`"${word}" not in ${lid}`);
      return f(l.start + (l.end - l.start) * (i / l.text.length) + offsetSec) - base;
    },
    sec: (s: number) => f(s),
  };
};
