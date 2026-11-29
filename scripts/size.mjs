// The bundle budget. Minifies each entry with esbuild (react left external), gzips it, and fails over budget.
import { build } from 'esbuild';
import { gzipSync, brotliCompressSync } from 'node:zlib';

const BUDGET = { // gzipped bytes
  'captain-core.js': 3_400,
  'captain-sidebar.js (with core)': 23_500,
  'adapters/ai-sdk.js': 3_000,
};
const ENTRIES = { 'captain-core.js': 'captain-core.js', 'captain-sidebar.js (with core)': 'captain-sidebar.js', 'adapters/ai-sdk.js': 'adapters/ai-sdk.js' };
let over = 0;
const rows = [];
for (const [name, entry] of Object.entries(ENTRIES)) {
  const r = await build({ entryPoints: [entry], bundle: true, minify: true, format: 'esm', write: false, external: ['react', 'react-dom'], logLevel: 'silent' });
  const code = r.outputFiles[0].contents, gz = gzipSync(code, { level: 9 }).length, br = brotliCompressSync(code).length;
  const ok = gz <= BUDGET[name]; if (!ok) over++;
  rows.push(`${ok ? 'ok  ' : 'OVER'} ${name.padEnd(32)} ${(code.length / 1024).toFixed(1).padStart(6)} KB min ${(gz / 1024).toFixed(1).padStart(6)} KB gzip ${(br / 1024).toFixed(1).padStart(6)} KB brotli  (budget ${(BUDGET[name] / 1024).toFixed(1)} KB gzip)`);
}
console.log(rows.join('\n'));
if (over) { console.error(`${over} over budget`); process.exit(1); }
