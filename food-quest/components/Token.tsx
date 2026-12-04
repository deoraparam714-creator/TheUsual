type Kind = 'coffee' | 'tiffin' | 'dosa';

const ART: Record<Kind, React.ReactNode> = {
  // Filter kaapi: tumbler in a davara, with steam.
  coffee: (
    <>
      <path d="M27 14c-2 2.5 2 4 0 6.5M32 12c-2 2.5 2 4 0 6.5M37 14c-2 2.5 2 4 0 6.5" strokeWidth="2.2" fill="none" />
      <path d="M23.5 24h17l-2.2 18h-12.6z" fill="#fffbf3" />
      <ellipse cx="32" cy="24" rx="8.5" ry="2.2" fill="#c98b4a" />
      <path d="M16 41h32l-4 7.5H20z" fill="#fffbf3" />
      <path d="M26 30.5h12" strokeWidth="1.6" opacity=".5" />
    </>
  ),
  // Three-tier steel tiffin with its carry handle.
  tiffin: (
    <>
      <path d="M24 17a8 7 0 0 1 16 0" fill="none" strokeWidth="2.4" />
      <rect x="20" y="18" width="24" height="9" rx="3" fill="#fffbf3" />
      <rect x="20" y="28" width="24" height="9" rx="3" fill="#fffbf3" />
      <rect x="20" y="38" width="24" height="9" rx="3" fill="#fffbf3" />
      <path d="M18 22.5v20M46 22.5v20" strokeWidth="2.4" />
    </>
  ),
  // A folded dosa cone with a little bowl of chutney.
  dosa: (
    <>
      <path d="M14 43 39 15l9 30z" fill="#f5c26b" />
      <path d="M22 37l12-13M27 40l10-11M33 42l6-7" strokeWidth="1.5" opacity=".55" />
      <path d="M14 43h34" strokeWidth="2.4" />
      <path d="M38 45a7 4 0 0 0 14 0z" fill="#9cc58a" />
    </>
  ),
};

/** A collectible food token. Locked tokens show as an embossed outline. */
export function Token({ kind, locked = false, size = 64, className = '' }: { kind: Kind; locked?: boolean; size?: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={className}
      aria-hidden
      fill="none"
      stroke={locked ? '#cdbfa6' : '#16332a'}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="32" cy="32" r="30" fill={locked ? '#f6f0e4' : '#f2b544'} stroke={locked ? '#cdbfa6' : '#16332a'} strokeWidth="2" />
      <circle cx="32" cy="32" r="25.5" strokeDasharray="2 3.2" strokeWidth="1.3" opacity={locked ? 0.8 : 0.45} />
      {locked ? (
        <g>
          <rect x="24" y="30" width="16" height="13" rx="3" fill="#fffbf3" />
          <path d="M27.5 30v-3.5a4.5 4.5 0 0 1 9 0V30" />
          <circle cx="32" cy="36.5" r="1.4" fill="#cdbfa6" stroke="none" />
        </g>
      ) : (
        <g className="token-art">{ART[kind]}</g>
      )}
    </svg>
  );
}
