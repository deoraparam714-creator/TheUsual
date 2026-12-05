// Render review stills at given frames:  node scripts/stills.mjs 30 200 400 ...
// Writes out/stills/f<frame>.jpg. Set REMOTION_BROWSER to a Chrome headless shell if needed.
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import path from 'node:path';
import { mkdirSync } from 'node:fs';

const frames = process.argv.slice(2).map(Number);
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const outDir = path.join(root, 'out/stills');
mkdirSync(outDir, { recursive: true });

const serveUrl = await bundle({ entryPoint: path.join(root, 'src/index.ts'), publicDir: path.join(root, 'public') });
const browserExecutable = process.env.REMOTION_BROWSER || null;
const composition = await selectComposition({ serveUrl, id: process.env.COMP || 'PitchFilm', browserExecutable });
for (const frame of frames) {
  const output = path.join(outDir, `f${String(frame).padStart(4, '0')}.jpg`);
  await renderStill({ composition, serveUrl, frame, output, imageFormat: 'jpeg', jpegQuality: 88, browserExecutable });
  console.log(output);
}
