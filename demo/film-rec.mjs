// Records film.html at 1920x1080, 30 fps, on a render box (never the Mac).
// It replaces the page clock (performance.now, Date, rAF, timers, every CSS animation) and steps it one frame at a time,
// then screenshots each frame, so every frame is exact. Adapted from composer-kit's film-rec.mjs.
// usage: node film-rec.mjs <url> <framesdir> [maxSeconds=42] [fps=30]
import { chromium } from '/home/node/w/node_modules/playwright/index.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';

const [url, dir, MAX = '42', FPS = '30'] = process.argv.slice(2);
const fps = +FPS, dt = 1000 / fps, N = Math.round(+MAX * fps);
mkdirSync(dir, { recursive: true });

const CLOCK = () => {
  let now = 0; const t0 = Date.now();
  let raf = [], rid = 1, timers = [], tid = 1;
  performance.now = () => now;
  Date.now = () => t0 + now;
  window.requestAnimationFrame = cb => { raf.push({ id: rid, cb }); return rid++; };
  window.cancelAnimationFrame = id => { raf = raf.filter(r => r.id !== id); };
  window.setTimeout = (fn, ms = 0, ...a) => { timers.push({ id: tid, at: now + Math.max(0, +ms || 0), fn, a }); return tid++; };
  window.clearTimeout = id => { timers = timers.filter(t => t.id !== id); };
  window.setInterval = (fn, ms = 0, ...a) => { const id = tid++; timers.push({ id, at: now + Math.max(1, +ms || 1), every: Math.max(1, +ms || 1), fn, a }); return id; };
  window.clearInterval = window.clearTimeout;
  const seen = new WeakMap();
  window.__step = ms => {
    const end = now + ms;
    for (;;) {
      timers.sort((a, b) => a.at - b.at);
      const t = timers[0]; if (!t || t.at > end) break;
      now = Math.max(now, t.at);
      if (t.every) t.at += t.every; else timers.shift();
      try { typeof t.fn === 'function' ? t.fn(...t.a) : 0; } catch (e) { console.error(e); }
    }
    now = end;
    const q = raf; raf = [];
    for (const r of q) { try { r.cb(now); } catch (e) { console.error(e); } }
    for (const a of document.getAnimations()) {
      if (!seen.has(a)) { seen.set(a, now); a.pause(); }
      const t = now - seen.get(a), tm = a.effect && a.effect.getComputedTiming();
      const total = tm ? tm.endTime : 0;
      if (t >= total) { try { a.finish(); } catch (e) { a.currentTime = total; } } else a.currentTime = t;
    }
  };
};

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
page.on('pageerror', e => console.log('PAGEERROR', e.message));
page.on('console', m => { if (m.type() === 'error') console.log('CONSOLE', m.text()); });
await page.addInitScript(CLOCK);
await page.goto(url, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
for (let i = 0; i < 200 && !(await page.evaluate(() => !!window.__ready)); i++) await new Promise(r => setTimeout(r, 100));
await page.evaluate(() => { for (let i = 0; i < 4; i++) window.__step(33); });
await page.evaluate(() => { window.__film().catch(e => { console.error('FILM ' + e.message + ' ' + e.stack); window.__done = true; }); });
let f = 0, hold = -1;
for (; f < N; f++) {
  await page.evaluate(ms => window.__step(ms), dt);
  await page.screenshot({ path: `${dir}/${String(f).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 94 });
  if (hold < 0 && await page.evaluate(() => !!window.__done)) hold = 12;
  if (hold >= 0 && hold-- === 0) { f++; break; }
  if (f % 90 === 0) console.log('frame', f, '/', N);
}
writeFileSync(`${dir}/frames.txt`, String(f));
await browser.close();
console.log('done', f, 'frames');
