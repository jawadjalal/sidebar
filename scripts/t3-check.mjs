// Drives the T3 example like a person: sends a brief, watches the swarm in the sidebar, approves the ship in Needs you,
// and waits for the Captain to say it shipped. Writes a still. Usage: node scripts/t3-check.mjs http://localhost:3000 out.png
import { chromium } from '@playwright/test';

const [url = 'http://localhost:3000', still = 't3.png'] = process.argv.slice(2);
const t0 = Date.now(), lap = s => console.log(`${((Date.now() - t0) / 1000).toFixed(1).padStart(5)}s  ${s}`);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
const errors = []; page.on('pageerror', e => errors.push(String(e)));
await page.goto(url, { timeout: 180_000 }); await page.waitForSelector('.cs', { timeout: 180_000 }); lap('page and sidebar rendered');
await page.getByLabel('Your brief for the Captain').fill('Move sign-in to passkeys. Keep the old cookie path working until the mobile app ships.');
await page.getByRole('button', { name: 'Send' }).click();
await page.locator('.cs [data-m]').first().waitFor(); lap('mission at the top of the sidebar');
await page.locator('.cs .cs-ag').first().waitFor({ timeout: 60_000 }); lap('agents in the swarm');
const approve = page.locator('.cs').getByRole('button', { name: 'Approve' });
await approve.waitFor({ timeout: 90_000 }); lap('approval waiting in Needs you');
await page.waitForTimeout(600);
await page.screenshot({ path: still.replace(/\.png$/, '-asking.png') });
await approve.click();
await page.getByRole('main').getByText('Merged into main.', { exact: false }).waitFor({ timeout: 60_000 }); lap('shipped after approval');
await page.waitForTimeout(1200);
const state = await page.locator('.cs-hero').textContent();
await page.screenshot({ path: still });
await browser.close();
if (errors.length) { console.error('page errors:', errors); process.exit(1); }
lap(`done. Captain: ${state}`);
