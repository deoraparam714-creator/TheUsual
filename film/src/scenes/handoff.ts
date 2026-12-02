import { logoDotAt } from '../brand/Logo';

/**
 * Positions shared across scene boundaries, so a lime dot can travel from one scene into
 * the next. Text widths were measured in Chromium with the bundled Bricolage Grotesque 800.
 */

// S03 closing line: "India’s lunch is next" at 104 px, left 120, top 650.
// Measured: width 949 px, baseline 87 px below the top of the line box.
export const GAP_LINE = { x: 120, y: 650, size: 104, width: 949, baseline: 87 };
export const GAP_DOT = { x: GAP_LINE.x + GAP_LINE.width + 12, y: GAP_LINE.y + GAP_LINE.baseline - 12, r: 12 };

// S04 opening logo: stacked, 900 px wide, centred.
export const REVEAL_LOGO = { width: 900, x: (1920 - 900) / 2, y: 340 };
export const REVEAL_DOT = logoDotAt('stacked', REVEAL_LOGO.width, REVEAL_LOGO.x, REVEAL_LOGO.y);

// S06 timeline node positions (the S07 circle-reveal opens from the "Reorder" node).
export const TIMELINE = { y: 560, xs: [300, 630, 960, 1290, 1620] };

// S07 → S08: the circle opens from the 9.0 score. S09 → S10: from the ~30-a-day cluster.
export const SCORE_AT = { x: 850, y: 370 };
export const CLUSTER_AT = { x: 1418, y: 540 };

// S10 → S11: the circle opens from Param’s monogram.
export const MONO_AT = { x: 1092, y: 340 };

// S11 closing logo.
export const CLOSE_LOGO = { width: 760, x: (1920 - 760) / 2, y: 330 };
