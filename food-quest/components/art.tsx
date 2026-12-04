'use client';

/* Hand-built SVG illustrations for the lunch chat. Ink outlines, flat fills, the study palette. */
import { motion } from 'motion/react';
export type Mood = 'happy' | 'content' | 'sleepy' | 'hungry' | 'shocked' | 'queasy' | 'meh' | 'thinking' | 'excited';

const INK = '#16332a';
const PAPER = '#fffbf3';
const CORAL = '#e85d3f';
const GOLD = '#f2b544';
const CREAM = '#f6f0e4';
const SAGE = '#dfe7d6';

const stroke = { stroke: INK, strokeWidth: 3.5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

// ─────────────────────────────── The buddy ───────────────────────────────
// A lunchbox with a face. Wears the respondent's role and reacts to their answers (mirrors, never judges).

function Face({ mood }: { mood: Mood }) {
  const eye = (cx: number) => <circle cx={cx} cy={70} r={4.2} fill={INK} />;
  const arcEye = (x: number) => <path d={`M${x - 6} 71 q6 -7 12 0`} fill="none" {...stroke} strokeWidth={3} />;
  const lineEye = (x: number) => <path d={`M${x - 6} 71 h12`} fill="none" {...stroke} strokeWidth={3} />;
  const cheeks = (fill = '#fbcabb') => (
    <>
      <circle cx={46} cy={80} r={5.5} fill={fill} />
      <circle cx={94} cy={80} r={5.5} fill={fill} />
    </>
  );
  switch (mood) {
    case 'content':
      return (
        <>
          {arcEye(56)}
          {arcEye(84)}
          {cheeks()}
          <path d="M60 80 q10 10 20 0" fill="none" {...stroke} strokeWidth={3} />
        </>
      );
    case 'excited':
      return (
        <>
          {arcEye(56)}
          {arcEye(84)}
          {cheeks()}
          <path d="M59 79 q11 14 22 0 z" fill={INK} {...stroke} strokeWidth={2.5} />
          <path d="M64 84 q6 4 12 0" fill="none" stroke={CORAL} strokeWidth={2.5} strokeLinecap="round" />
        </>
      );
    case 'sleepy':
      return (
        <>
          {lineEye(56)}
          {lineEye(84)}
          {cheeks()}
          <ellipse cx={70} cy={84} rx={3.5} ry={4} fill={INK} />
          <motion.text x={104} y={44} fontSize={14} fontWeight={800} fill={INK} animate={{ opacity: [0, 1, 0], y: [44, 34, 26] }} transition={{ duration: 2, repeat: Infinity }}>
            z
          </motion.text>
          <motion.text x={114} y={34} fontSize={10} fontWeight={800} fill={INK} animate={{ opacity: [0, 1, 0], y: [34, 26, 18] }} transition={{ duration: 2, repeat: Infinity, delay: 0.7 }}>
            z
          </motion.text>
        </>
      );
    case 'hungry':
      return (
        <>
          {eye(56)}
          {eye(84)}
          <circle cx={57.5} cy={68.5} r={1.4} fill={PAPER} />
          <circle cx={85.5} cy={68.5} r={1.4} fill={PAPER} />
          {cheeks()}
          <path d="M60 79 q10 14 20 0 z" fill={INK} {...stroke} strokeWidth={2.5} />
          <path d="M66 86 q4 3 8 0" fill={CORAL} stroke="none" />
          <motion.path d="M80 84 q2 6 0 9" fill="none" stroke="#8fb3e0" strokeWidth={2.5} strokeLinecap="round" animate={{ pathLength: [0, 1, 1], opacity: [0, 1, 0] }} transition={{ duration: 1.8, repeat: Infinity }} />
        </>
      );
    case 'shocked':
      return (
        <>
          <circle cx={56} cy={70} r={6.5} fill={PAPER} {...stroke} strokeWidth={2.5} />
          <circle cx={84} cy={70} r={6.5} fill={PAPER} {...stroke} strokeWidth={2.5} />
          <circle cx={56} cy={71} r={2.4} fill={INK} />
          <circle cx={84} cy={71} r={2.4} fill={INK} />
          <path d="M50 60 l10 -2 M78 58 l10 2" {...stroke} strokeWidth={2.5} />
          <ellipse cx={70} cy={86} rx={4.5} ry={5.5} fill={INK} />
        </>
      );
    case 'queasy':
      return (
        <>
          <path d="M50 68 l12 4 M90 68 l-12 4" {...stroke} strokeWidth={3} />
          {cheeks('#bfe0a8')}
          <path d="M60 85 q5 -5 10 0 q5 5 10 0" fill="none" {...stroke} strokeWidth={3} />
        </>
      );
    case 'meh':
      return (
        <>
          {eye(56)}
          {eye(84)}
          <path d="M50 63 h11 M79 63 h11" {...stroke} strokeWidth={2.5} />
          <path d="M62 84 h16" {...stroke} strokeWidth={3} />
        </>
      );
    case 'thinking':
      return (
        <>
          {eye(56)}
          {arcEye(84)}
          {cheeks()}
          <path d="M63 84 q7 -4 14 -1" fill="none" {...stroke} strokeWidth={3} />
        </>
      );
    default:
      return (
        <>
          {eye(56)}
          {eye(84)}
          {cheeks()}
          <path d="M61 80 q9 9 18 0" fill="none" {...stroke} strokeWidth={3} />
        </>
      );
  }
}

/** Indian food mark: green dot = veg, brown triangle = non-veg, yellow dot = egg. */
export function FoodMark({ diet, x = 0, y = 0, size = 16 }: { diet: string; x?: number; y?: number; size?: number }) {
  const color = diet === 'nonveg' ? '#8b3a1e' : diet === 'egg' ? '#d99a00' : '#2f8f46';
  const s = size;
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={0} y={0} width={s} height={s} rx={2} fill={PAPER} stroke={color} strokeWidth={2.2} />
      {diet === 'nonveg' ? <path d={`M${s / 2} ${s * 0.24} L${s * 0.78} ${s * 0.74} H${s * 0.22} Z`} fill={color} /> : <circle cx={s / 2} cy={s / 2} r={s * 0.24} fill={color} />}
    </g>
  );
}

function Accessory({ role }: { role: string | null }) {
  switch (role) {
    case 'student':
      return (
        <g>
          {/* backwards cap */}
          <path d="M38 38 q2 -22 32 -22 q30 0 32 22 z" fill={INK} />
          <path d="M38 38 q-14 0 -18 6 q10 2 22 -1" fill={INK} {...stroke} strokeWidth={2.5} />
          <circle cx={70} cy={17} r={3} fill={CORAL} />
          {/* backpack straps */}
          <path d="M34 58 v40 M106 58 v40" stroke={GOLD} strokeWidth={6} strokeLinecap="round" />
        </g>
      );
    case 'office':
    case 'hybrid':
      return (
        <g>
          <path d="M92 86 v8" {...stroke} strokeWidth={2.5} />
          <rect x={82} y={93} width={20} height={17} rx={3} fill={PAPER} {...stroke} strokeWidth={2.5} />
          <rect x={86} y={97} width={6} height={6} rx={1} fill={CORAL} />
          <path d="M94 99 h4 M86 106 h12" stroke={INK} strokeWidth={1.8} strokeLinecap="round" />
          {role === 'hybrid' && (
            <g>
              {/* laptop under the arm */}
              <rect x={6} y={94} width={22} height={15} rx={2} fill="#c9d4cf" {...stroke} strokeWidth={2.5} />
              <circle cx={17} cy={101.5} r={1.8} fill={INK} />
            </g>
          )}
        </g>
      );
    case 'wfh':
      return (
        <g>
          <path d="M26 46 Q70 -2 114 46" fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" />
          <rect x={14} y={40} width={14} height={24} rx={6} fill={INK} />
          <rect x={112} y={40} width={14} height={24} rx={6} fill={INK} />
          {/* mug */}
          <rect x={112} y={96} width={16} height={16} rx={3} fill={PAPER} {...stroke} strokeWidth={2.5} />
          <path d="M128 100 q6 0 6 5 q0 5 -6 5" fill="none" {...stroke} strokeWidth={2.5} />
          <motion.path d="M118 92 q-2 -4 0 -8 M123 92 q-2 -4 0 -8" fill="none" stroke={INK} strokeWidth={1.8} strokeLinecap="round" animate={{ opacity: [0.2, 0.9, 0.2], y: [0, -2, 0] }} transition={{ duration: 2.2, repeat: Infinity }} />
        </g>
      );
    case 'other':
      return <path d="M92 92 l3 6 6.5 1 -4.8 4.5 1.2 6.5 -5.9 -3.2 -5.9 3.2 1.2 -6.5 -4.8 -4.5 6.5 -1 z" fill={GOLD} {...stroke} strokeWidth={2} />;
    default:
      return null;
  }
}

export function Buddy({
  mood = 'happy',
  role = null,
  diet = null,
  size = 120,
  bob = true,
  className,
}: {
  mood?: Mood;
  role?: string | null;
  diet?: string | null;
  size?: number;
  bob?: boolean;
  className?: string;
}) {
  const capped = role === 'student';
  return (
    <svg viewBox="0 0 140 140" width={size} height={size} className={className} aria-hidden overflow="visible">
      <ellipse cx={70} cy={130} rx={34} ry={5} fill={INK} opacity={0.12} />
      <motion.g animate={bob ? { y: [0, -4, 0] } : undefined} transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}>
        <ellipse cx={55} cy={121} rx={9} ry={5} fill={INK} />
        <ellipse cx={85} cy={121} rx={9} ry={5} fill={INK} />
        <path d="M27 86 q-13 4 -11 18" fill="none" {...stroke} />
        <path d="M113 86 q13 4 11 18" fill="none" {...stroke} />
        <rect x={26} y={48} width={88} height={72} rx={22} fill={PAPER} {...stroke} />
        <path d="M30 90 H110" stroke="#e3d8c4" strokeWidth={3} />
        {!capped && <path d="M56 37 V29 a14 14 0 0 1 28 0 V37" fill="none" {...stroke} />}
        <rect x={20} y={36} width={100} height={20} rx={10} fill={CORAL} {...stroke} />
        <motion.g key={mood} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 400, damping: 18 }} style={{ transformOrigin: '70px 76px' }}>
          <Face mood={mood} />
        </motion.g>
        <Accessory role={role} />
        {diet && <FoodMark diet={diet} x={38} y={94} />}
      </motion.g>
    </svg>
  );
}

// ─────────────────────────────── Sky & city ───────────────────────────────

export function Sun({ size = 44 }: { size?: number }) {
  return (
    <svg viewBox="0 0 60 60" width={size} height={size} aria-hidden>
      <motion.g animate={{ rotate: 360 }} transition={{ duration: 30, repeat: Infinity, ease: 'linear' }} style={{ transformOrigin: '30px 30px' }}>
        {Array.from({ length: 8 }, (_, i) => (
          <path key={i} d="M30 4 v7" stroke={GOLD} strokeWidth={3.5} strokeLinecap="round" transform={`rotate(${i * 45} 30 30)`} />
        ))}
      </motion.g>
      <circle cx={30} cy={30} r={13} fill={GOLD} stroke={INK} strokeWidth={3} />
    </svg>
  );
}

export function Moon({ size = 40 }: { size?: number }) {
  return (
    <svg viewBox="0 0 60 60" width={size} height={size} aria-hidden>
      <path d="M38 10 a20 20 0 1 0 12 30 a16 16 0 1 1 -12 -30 z" fill="#fbe9c2" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
    </svg>
  );
}

function Palm({ x, h = 46 }: { x: number; h?: number }) {
  const top = 110 - h;
  return (
    <g>
      <path d={`M${x} 110 q-4 ${-h / 2} 3 ${-h}`} fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" />
      {[-60, -25, 15, 50, 85].map((a) => (
        <path key={a} d={`M${x + 3} ${top} q14 -6 22 6`} fill="none" stroke={INK} strokeWidth={3.5} strokeLinecap="round" transform={`rotate(${a} ${x + 3} ${top})`} />
      ))}
    </g>
  );
}

/** A generic Bengaluru skyline: towers, palms, a gulmohar tree and a metro train crossing on its viaduct. */
export function Skyline({ className, train = true }: { className?: string; train?: boolean }) {
  const towers: [number, number, number][] = [
    [8, 46, 26], [38, 70, 22], [64, 38, 30], [150, 58, 24], [178, 84, 28], [210, 50, 22], [292, 64, 26], [322, 40, 30], [356, 76, 24],
  ];
  return (
    <svg viewBox="0 0 400 120" preserveAspectRatio="xMidYMax slice" className={className} aria-hidden>
      {towers.map(([x, h, w], i) => (
        <g key={i}>
          <rect x={x} y={110 - h} width={w} height={h} rx={2} fill={i % 3 === 1 ? '#2a4a40' : INK} opacity={0.9} />
          {Array.from({ length: Math.floor(h / 14) }, (_, r) => (
            <rect key={r} x={x + 5} y={110 - h + 7 + r * 14} width={w - 10} height={4} rx={1} fill={i % 2 ? GOLD : CREAM} opacity={0.55} />
          ))}
        </g>
      ))}
      <Palm x={110} h={52} />
      <Palm x={260} h={44} />
      {/* gulmohar */}
      <path d="M240 110 v-24" stroke={INK} strokeWidth={4} strokeLinecap="round" />
      <circle cx={232} cy={80} r={11} fill={CORAL} stroke={INK} strokeWidth={3} />
      <circle cx={248} cy={78} r={12} fill={CORAL} stroke={INK} strokeWidth={3} />
      {/* metro viaduct */}
      <path d="M0 88 H400" stroke={INK} strokeWidth={4} />
      {[30, 130, 230, 330].map((x) => (
        <rect key={x} x={x} y={88} width={6} height={22} fill={INK} />
      ))}
      {train && (
        <motion.g initial={{ x: -160 }} animate={{ x: 420 }} transition={{ duration: 7, repeat: Infinity, ease: 'linear', repeatDelay: 1.5 }}>
          <rect x={0} y={72} width={120} height={15} rx={6} fill="#7b4bb7" stroke={INK} strokeWidth={2.5} />
          {[10, 32, 54, 76, 98].map((x) => (
            <rect key={x} x={x} y={76} width={12} height={6} rx={1.5} fill={CREAM} />
          ))}
        </motion.g>
      )}
      <rect x={0} y={109} width={400} height={11} fill={INK} />
    </svg>
  );
}

export function Confetti({ count = 28 }: { count?: number }) {
  const colours = [CORAL, GOLD, INK, '#9cc58a', '#7b4bb7'];
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 h-0 overflow-visible" aria-hidden>
      {Array.from({ length: count }, (_, i) => {
        const x = (i / count) * 100;
        return (
          <motion.span
            key={i}
            className={i % 2 ? 'absolute block h-3 w-1.5 rounded-sm' : 'absolute block size-2.5 rounded-full'}
            style={{ left: `${x}%`, backgroundColor: colours[i % colours.length] }}
            initial={{ y: -20, opacity: 0, rotate: 0 }}
            animate={{ y: [0, 320 + (i % 5) * 60], opacity: [0, 1, 1, 0], rotate: 360 + i * 40, x: [(i % 2 ? 1 : -1) * 10, (i % 3 - 1) * 40] }}
            transition={{ duration: 2.2 + (i % 4) * 0.3, delay: (i % 7) * 0.06, ease: 'easeOut' }}
          />
        );
      })}
    </div>
  );
}
