import { logoDotAt } from '../brand/Logo';

/**
 * Positions shared across scene boundaries, so a lime dot can travel from one scene into
 * the next. Text widths were measured in Chromium with the bundled Bricolage Grotesque 800.
 */

// S02 closing line: "The gap is the everyday meal" at 104 px, left 120, top 610.
// Measured: width 1407 px, baseline 87 px below the top of the line box.
export const GAP_LINE = { x: 120, y: 610, size: 104, width: 1407, baseline: 87 };
export const GAP_DOT = { x: GAP_LINE.x + GAP_LINE.width + 12, y: GAP_LINE.y + GAP_LINE.baseline - 12, r: 12 };

// S03 opening logo: stacked, 900 px wide, centred.
export const REVEAL_LOGO = { width: 900, x: (1920 - 900) / 2, y: 340 };
export const REVEAL_DOT = logoDotAt('stacked', REVEAL_LOGO.width, REVEAL_LOGO.x, REVEAL_LOGO.y);

// S04 timeline node positions (also the S05 circle-reveal origin: the "Repeat" node).
export const TIMELINE = { y: 600, xs: [300, 630, 960, 1290, 1620] };

// S10 closing logo.
export const CLOSE_LOGO = { width: 760, x: (1920 - 760) / 2, y: 330 };
