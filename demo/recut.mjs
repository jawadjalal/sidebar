// Re-cuts a recorded take: puts the payoff shots first, then the rest in order. Runs on the render box.
// usage: node recut.mjs <framesdir> <film.log> <outdir> <payoff shots, e.g. 7,8>
import { readFileSync, mkdirSync, symlinkSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
const [dir, log, out, pay] = process.argv.slice(2);
const total = readdirSync(dir).filter(f => f.endsWith('.jpg')).length;
const at = {}; // shot k starts at frame at[k]; the recorder logs "CUT <k> <frame>"
for (const l of readFileSync(log, 'utf8').split('\n')) { const m = l.match(/^CUT (\d+) (\d+)/); if (m) at[+m[1]] = +m[2] + (+m[1] ? 1 : 0); } // the camera moves after that frame is painted, so a shot's first frame is the next one
const ks = Object.keys(at).map(Number).sort((a, b) => a - b);
// the frame a cut is logged on mixes the next shot's DOM with the old camera, so it belongs to neither shot
const span = k => [at[k], k === ks.at(-1) ? total : at[ks[ks.indexOf(k) + 1]] - 1];
const first = pay.split(',').map(Number), order = [...first, ...ks.filter(k => !first.includes(k))];
mkdirSync(out, { recursive: true });
let n = 0;
for (const k of order) { const [a, b] = span(k); for (let f = a; f < b; f++) symlinkSync(resolve(dir, String(f).padStart(5, '0') + '.jpg'), `${out}/${String(n++).padStart(5, '0')}.jpg`); console.log('shot', k, a, b, b - a); }
console.log('frames', n, (n / 30).toFixed(2) + 's');
