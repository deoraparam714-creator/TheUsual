// Render the assembled deck page: one PNG per slide plus a 1920x1080-per-page PDF.
const { chromium } = require('playwright');
(async () => {
  const [html, pdf, pngdir] = process.argv.slice(2);
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.goto('file://' + html);
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(800);
  // As the deck viewer does: pinned children before a slide's first flow child paint underneath it.
  await p.evaluate(() => {
    for (const s of document.querySelectorAll('body > section')) {
      for (const c of s.children) {
        if (getComputedStyle(c).position !== 'absolute') break;
        c.style.zIndex = '-1';
      }
    }
  });
  const secs = await p.$$('body > section');
  for (let i = 0; i < secs.length; i++) {
    await secs[i].screenshot({ path: `${pngdir}/s${String(i + 1).padStart(2, '0')}.png` });
  }
  await p.pdf({ path: pdf, width: '1920px', height: '1080px', printBackground: true, preferCSSPageSize: true });
  const loaded = await p.evaluate(() => [...document.fonts].filter((f) => f.status === 'loaded').length);
  console.log(secs.length, 'slides;', loaded, 'font faces loaded');
  await b.close();
})();
