// Measures the playground under load in headless Chromium on a render box (2 vCPU, no GPU), real clock.
// usage: node perf.mjs <baseUrl>
import { chromium } from '/home/node/w/node_modules/playwright/index.mjs';
const base = process.argv[2];
const extra = process.argv[3] || '';
const runs = (process.argv[4] ? process.argv[4].split('|') : ['__blank', '__empty', 'Live demo', '1,000 agents in 50 missions', 'One swarm of 1,000']).map(p => [p, p === 'One swarm of 1,000' ? 1 : 0]);
const browser = await chromium.launch();
for (const [preset, scroll] of runs) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', e => console.log('PAGEERROR', e.message));
  const url = preset === '__blank' ? 'data:text/html,<body style=margin:0><div class=stats></div><div class=win><div class=cs></div></div>' : preset === '__empty' ? `${base}/?state=empty` : `${base}/?preset=${encodeURIComponent(preset)}${extra}`;
  await page.goto(url, { waitUntil: 'networkidle' });
  if (process.argv[5]) await page.addStyleTag({ content: process.argv[5] });
  await page.waitForTimeout(2500);
  const r = await page.evaluate(async scroll => {
    const host = document.querySelector('.win .cs');
    if (scroll) { const m = host.querySelector('.cs-mr'); if (m.getAttribute('aria-expanded') !== 'true') m.click(); await new Promise(r => setTimeout(r, 400)); }
    const al = host.querySelector('.cs-al');
    const lt = []; new PerformanceObserver(l => l.getEntries().forEach(e => lt.push(e.duration))).observe({ type: 'longtask', buffered: false });
    const d = []; let last = performance.now(), dir = 1;
    await new Promise(res => { const t0 = last; const f = now => { d.push(now - last); last = now; if (scroll && al) { al.scrollTop += 37 * dir; if (al.scrollTop + al.clientHeight >= al.scrollHeight - 2 || al.scrollTop <= 0) dir = -dir; } if (now - t0 < 10000) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); });
    d.sort((a, b) => a - b);
    const q = p => d[Math.min(d.length - 1, Math.floor(d.length * p))];
    const stats = document.querySelector('.stats')?.textContent;
    return { frames: d.length, fps: +(d.length / 10).toFixed(1), p50: +q(.5).toFixed(1), p95: +q(.95).toFixed(1), p99: +q(.99).toFixed(1), over20: d.filter(x => x > 20).length, longtasks: lt.length, longMs: Math.round(lt.reduce((a, b) => a + b, 0)), nodes: host.querySelectorAll('*').length, agentRowsInDom: host.querySelectorAll('.cs-ag').length, stats };
  }, scroll);
  console.log(JSON.stringify({ preset, ...r }));
  await page.close();
}
await browser.close();
