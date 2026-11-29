// Prints a one-line test summary for the GitHub step summary. Usage: node scripts/ci-summary.mjs unit|e2e
import { readFileSync } from 'node:fs';

const kind = process.argv[2];
try {
  if (kind === 'unit') {
    const r = JSON.parse(readFileSync('test-results/unit.json', 'utf8'));
    console.log(`Unit tests: ${r.numPassedTests} passed, ${r.numFailedTests} failed, of ${r.numTotalTests}`);
  } else if (kind === 'e2e') {
    const s = JSON.parse(readFileSync('test-results/e2e.json', 'utf8')).stats;
    console.log(`e2e and axe: ${s.expected} passed, ${s.unexpected} failed, ${s.flaky} flaky, ${s.skipped} skipped`);
  }
} catch (e) { console.log(`${kind}: no results (${e.message})`); }
