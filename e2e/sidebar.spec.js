import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
const open = async (page, q) => { await page.goto('/e2e/page.html?' + q); await page.waitForSelector('.cs'); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(700); };
const axe = async (page) => {
  const r = await new AxeBuilder({ page }).include('.cs').withTags(TAGS).disableRules(['region']).analyze();
  return r.violations.map(v => `${v.id}: ${v.nodes.length} × ${v.nodes[0].target.join(' ')} — ${v.help}`);
};

test.describe('axe: zero violations', () => {
  for (const theme of ['light', 'dark']) for (const layout of ['panel', 'rail']) for (const fx of ['asking', 'busy queue', 'swarm of 1,000', 'empty', 'over budget'])
    test(`${theme} ${layout} ${fx}`, async ({ page }) => { await open(page, `theme=${theme}&layout=${layout}&fixture=${encodeURIComponent(fx)}`); expect(await axe(page)).toEqual([]); });
  test('phone sheet', async ({ page }) => { await page.setViewportSize({ width: 375, height: 760 }); await open(page, 'layout=sheet'); expect(await axe(page)).toEqual([]); });
  test('right to left', async ({ page }) => { await open(page, 'dir=rtl'); expect(await axe(page)).toEqual([]); });
  test('⌘K open', async ({ page }) => {
    await open(page, 'fixture=asking'); await page.keyboard.press('ControlOrMeta+k'); await page.waitForSelector('[role=dialog][aria-modal=true]');
    await page.keyboard.type('pass'); await page.waitForTimeout(400); expect(await axe(page)).toEqual([]);
  });
  test('menu open', async ({ page }) => {
    await open(page, 'fixture=asking'); await page.getByRole('button', { name: /^Autonomy:/ }).click(); await page.waitForSelector('[role=menu]'); expect(await axe(page)).toEqual([]);
  });
  test('history open, mission open', async ({ page }) => {
    await open(page, 'fixture=asking'); await page.getByRole('button', { name: /^History/ }).click(); await page.waitForTimeout(500); expect(await axe(page)).toEqual([]);
  });
});

test('docs page: zero axe violations, light and dark', async ({ page }) => {
  for (const scheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto('/docs/'); await page.waitForSelector('#demo .cs'); await page.waitForTimeout(900);
    const r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    expect(r.violations.map(v => `${scheme} ${v.id}: ${v.nodes.length} × ${v.nodes[0].target.join(' ')}`)).toEqual([]);
  }
});

test('keyboard: the whole sidebar without a mouse',, async ({ page }) => {
  await open(page, 'fixture=asking');
  await page.keyboard.press('ControlOrMeta+j');
  await expect(page.getByRole('button', { name: /^Captain\b/ })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  const first = await page.evaluate(() => document.activeElement.textContent);
  expect(first.length).toBeGreaterThan(0);
  // to the first mission, open and close it
  const row = page.locator('[data-m]').first();
  await row.focus();
  const was = await row.getAttribute('aria-expanded');
  await page.keyboard.press(was === 'true' ? 'ArrowLeft' : 'ArrowRight');
  await expect(row).toHaveAttribute('aria-expanded', was === 'true' ? 'false' : 'true');
  // its menu from the keyboard
  await page.keyboard.press('Shift+F10');
  await expect(page.getByRole('menu')).toBeVisible();
  await expect(page.getByRole('menuitem').first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect(row).toBeFocused();
  // ⌘K: type, move, open
  await page.keyboard.press('ControlOrMeta+k');
  await expect(page.getByRole('combobox')).toBeFocused();
  await page.keyboard.type('open the captain');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(await page.evaluate(() => window.__calls)).toContainEqual(['open', 'captain', 'captain']);
  // collapse and expand
  await page.keyboard.press('ControlOrMeta+Backslash');
  await expect(page.locator('.cs')).toHaveAttribute('data-layout', 'rail');
  await page.keyboard.press('ControlOrMeta+Backslash');
  await expect(page.locator('.cs')).toHaveAttribute('data-layout', 'panel');
});

test('right to left mirrors the layout', async ({ page }) => {
  await open(page, 'dir=rtl&fixture=asking');
  const box = await page.locator('.cs-hero').boundingBox(), mark = await page.locator('.cs-hero .cs-helm').boundingBox();
  expect(mark.x).toBeGreaterThan(box.x + box.width / 2);
  const row = page.locator('[data-m]').first(); await row.focus();
  const was = await row.getAttribute('aria-expanded');
  await page.keyboard.press(was === 'true' ? 'ArrowRight' : 'ArrowLeft');
  await expect(row).toHaveAttribute('aria-expanded', was === 'true' ? 'false' : 'true');
});

test('screen readers hear what needs you', async ({ page }) => {
  await open(page, 'sim=1');
  await expect.poll(() => page.locator('.cs [role=log]').textContent(), { timeout: 20_000 }).toMatch(/needs you|Captain:/);
});

test('reduced motion stops every animation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, 'sim=1');
  await page.waitForTimeout(1500);
  const running = await page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running' && a.effect?.getComputedTiming().duration > 1).length);
  expect(running).toBe(0);
});

test('hydration-safe on a slow phone width', async ({ page }) => {
  const errors = []; page.on('pageerror', e => errors.push(String(e))); page.on('console', m => m.type() === 'error' && errors.push(m.text()));
  await page.setViewportSize({ width: 360, height: 720 }); await open(page, 'layout=auto');
  await expect(page.locator('.cs')).toHaveAttribute('data-layout', 'sheet');
  expect(errors.filter(e => !/favicon/.test(e))).toEqual([]);
});
