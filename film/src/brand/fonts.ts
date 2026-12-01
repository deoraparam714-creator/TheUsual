import { loadFont } from '@remotion/fonts';
import { staticFile } from 'remotion';

// Brand Guidelines 1.0 type system, bundled locally (SIL Open Font License).
const faces: { family: string; file: string; weight: string; style?: string }[] = [
  { family: 'Bricolage Grotesque', file: 'Bricolage-500.ttf', weight: '500' },
  { family: 'Bricolage Grotesque', file: 'Bricolage-700.ttf', weight: '700' },
  { family: 'Bricolage Grotesque', file: 'Bricolage-800.ttf', weight: '800' },
  { family: 'Instrument Serif', file: 'InstrumentSerif-Regular.ttf', weight: '400' },
  { family: 'Instrument Serif', file: 'InstrumentSerif-Italic.ttf', weight: '400', style: 'italic' },
  { family: 'Inter', file: 'Inter-400.ttf', weight: '400' },
  { family: 'Inter', file: 'Inter-500.ttf', weight: '500' },
  { family: 'Inter', file: 'Inter-600.ttf', weight: '600' },
  { family: 'Inter', file: 'Inter-700.ttf', weight: '700' },
  { family: 'Caveat', file: 'Caveat-600.ttf', weight: '600' },
];

export const fontsReady = Promise.all(
  faces.map((f) =>
    loadFont({ family: f.family, url: staticFile(`fonts/${f.file}`), weight: f.weight, style: f.style ?? 'normal' }),
  ),
);
