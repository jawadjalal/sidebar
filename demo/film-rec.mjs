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

// the smallest visible text in the frame, in screen px at 1080p: font size times every scale above it (the camera)
const SMALLEST = () => {
  const k = (window.__cam && window.__cam.s) || 1, w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let min = 1e9, what = '', n;
  while ((n = w.nextNode())) {
    const t = n.textContent.trim(), el = n.parentElement;
    if (!t || !el || el.closest('#cur') || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const r = document.createRange(); r.selectNodeContents(n); const b = r.getBoundingClientRect();
    if (b.width < 2 || b.height < 4 || b.right < 0 || b.left > 1920 || b.bottom < 0 || b.top > 1080) continue;
    const px = parseFloat(getComputedStyle(el).fontSize) * k;
    if (px < min) { min = px; what = t.slice(0, 40); }
  }
  return min.toFixed(1) + 'px "' + what + '"';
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
let f = 0, hold = -1, cuts = 0;
for (; f < N; f++) {
  await page.evaluate(ms => window.__step(ms), dt);
  await page.screenshot({ path: `${dir}/${String(f).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 94 });
  const [done, nc, k] = await page.evaluate(() => [!!window.__done, (window.__cuts || []).length, (window.__cuts || []).at(-1)]);
  if (nc > cuts) { cuts = nc; console.log('CUT', k, f); } // shot k starts on frame f
  if (hold < 0 && done) hold = 12;
  if (hold >= 0 && hold-- === 0) { f++; break; }
  if (f % 90 === 0) console.log('frame', f, '/', N);
  if (f % 60 === 0) console.log('TEXT', (f / fps).toFixed(0) + 's', await page.evaluate(SMALLEST));
}
writeFileSync(`${dir}/frames.txt`, String(f));
await browser.close();
console.log('done', f, 'frames');
