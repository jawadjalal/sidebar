// A still of any page at 1920x1080 on the render box. usage: node still.mjs <url> <out.png> [scale=1] [waitMs=1500]
import { chromium } from '/home/node/w/node_modules/playwright/index.mjs';
const [url, out, scale = '1', ms = '1500', w = '1920', hh = '1080'] = process.argv.slice(2);
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: +w, height: +hh }, deviceScaleFactor: +scale });
p.on('pageerror', e => console.log('PAGEERROR', e.message));
await p.goto(url, { waitUntil: 'networkidle' });
await p.evaluate(() => document.fonts.ready);
await p.waitForTimeout(+ms);
await p.screenshot({ path: out });
await b.close();
console.log('ok', out);
