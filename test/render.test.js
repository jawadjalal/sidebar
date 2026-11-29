import { describe, it, expect, vi } from 'vitest';
import { createElement as h, useState } from 'react';
import { renderToString } from 'react-dom/server';
import { hydrateRoot } from 'react-dom/client';
import { render, screen, fireEvent, act, within } from '@testing-library/react';
import { CaptainSidebar, Sidebar, useSidebar, CSS, TOKENS, Helm, pose, STATES } from '../captain-sidebar.js';
import { fixture, FIXTURES } from '../fixtures.js';

const live = () => fixture('asking');

describe('server rendering', () => {
  it('renders every fixture in every layout without touching the DOM', () => {
    for (const f of FIXTURES) for (const layout of ['panel', 'rail', 'sheet']) {
      const html = renderToString(h(CaptainSidebar, { ...fixture(f), layout }));
      expect(html).toContain('class="cs');
    }
  });
  it('hydrates without a mismatch', async () => {
    const props = { ...live(), layout: 'panel', hotkeys: false };
    const el = document.createElement('div'); el.innerHTML = renderToString(h(CaptainSidebar, props)); document.body.appendChild(el);
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    await act(async () => { hydrateRoot(el, h(CaptainSidebar, props)); });
    expect(err.mock.calls.filter(c => /hydrat|did not match/i.test(String(c[0])))).toEqual([]);
    el.remove();
  });
  it('ships its CSS and the shared tokens', () => {
    expect(CSS).toContain('.cs-hero'); expect(CSS).not.toContain('${');
    expect(TOKENS).toContain('--captain-ink:'); expect(TOKENS).toContain('--captain-success: #1A7A43');
  });
});

describe('the sidebar', () => {
  it('has a named landmark, headings for each section and a live log', () => {
    const { container } = render(h(CaptainSidebar, { ...live(), layout: 'panel', hotkeys: false }));
    expect(screen.getByRole('navigation', { name: 'Captain' })).toBeTruthy();
    expect(screen.getAllByRole('heading', { level: 2 }).map(x => x.textContent)).toEqual(expect.arrayContaining([expect.stringMatching(/^Needs you/), expect.stringMatching(/^Missions/)]));
    expect(container.querySelector('[role=log][aria-live=polite]')).toBeTruthy();
    expect(screen.getByRole('button', { name: /^Captain\W+Waiting on you/ })).toBeTruthy();
  });
  it('answers what needs you', async () => {
    vi.useFakeTimers();
    const d = live(), onResolve = vi.fn();
    render(h(CaptainSidebar, { ...d, layout: 'panel', hotkeys: false, onResolve }));
    const q = d.queue[0];
    const primary = q.kind === 'approval' ? 'Approve' : q.kind === 'conflict' ? `Keep ${q.from.id}` : (q.options || ['Yes'])[0];
    fireEvent.click(screen.getByRole('button', { name: primary }));
    act(() => vi.advanceTimersByTime(400));
    expect(onResolve).toHaveBeenCalledWith(q, q.kind === 'approval' ? 'approve' : q.kind === 'conflict' ? 'a' : primary);
    vi.useRealTimers();
  });
  it('opens missions controlled from outside', () => {
    const d = live(), onOpenChange = vi.fn(), id = d.missions[0].id;
    render(h(CaptainSidebar, { ...d, layout: 'panel', hotkeys: false, open: [], onOpenChange }));
    const row = document.querySelector(`[data-m="${id}"]`);
    expect(row.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(row);
    expect(onOpenChange).toHaveBeenCalledWith([id]);
    expect(row.getAttribute('aria-expanded')).toBe('false');
  });
  it('moves with the arrow keys and folds missions with Left and Right', () => {
    const d = live(), id = d.missions[0].id;
    render(h(CaptainSidebar, { ...d, layout: 'panel', hotkeys: false, defaultOpen: [] }));
    const cap = screen.getByRole('button', { name: /^Captain\b/ }); cap.focus();
    fireEvent.keyDown(cap, { key: 'ArrowDown' });
    expect(document.activeElement).not.toBe(cap);
    const row = document.querySelector(`[data-m="${id}"]`); row.focus();
    fireEvent.keyDown(row, { key: 'ArrowRight' }); expect(row.getAttribute('aria-expanded')).toBe('true');
    fireEvent.keyDown(row, { key: 'ArrowLeft' }); expect(row.getAttribute('aria-expanded')).toBe('false');
  });
  it('opens ⌘K as a modal combobox and runs the chosen result', () => {
    const d = live(), onOpen = vi.fn();
    render(h(CaptainSidebar, { ...d, layout: 'panel', onOpen }));
    act(() => { dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true })); });
    const dialog = screen.getByRole('dialog', { name: 'Search the sidebar' });
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    const box = within(dialog).getByRole('combobox');
    expect(document.activeElement).toBe(box);
    fireEvent.change(box, { target: { value: 'open the captain' } });
    expect(box.getAttribute('aria-activedescendant')).toBe(within(dialog).getAllByRole('option')[0].id);
    fireEvent.keyDown(box, { key: 'Enter' });
    expect(onOpen).toHaveBeenCalledWith('captain', 'captain');
  });
  it('gives menus radio items and returns focus to the button', () => {
    const onAutonomyChange = vi.fn();
    render(h(CaptainSidebar, { ...live(), layout: 'panel', hotkeys: false, autonomy: 'ask', onAutonomyChange }));
    const btn = screen.getByRole('button', { name: /^Autonomy:/ }); btn.focus(); fireEvent.click(btn);
    const menu = screen.getByRole('menu', { name: 'Autonomy' });
    const items = within(menu).getAllByRole('menuitemradio');
    expect(items.map(i => i.getAttribute('aria-checked'))).toEqual(['true', 'false', 'false']);
    expect(document.activeElement).toBe(items[0]);
    fireEvent.click(items[2]);
    expect(onAutonomyChange).toHaveBeenCalledWith('full');
    expect(screen.queryByRole('menu')).toBeNull();
    expect(document.activeElement).toBe(btn);
  });
  it('collapses to a rail where every button has a name', () => {
    render(h(CaptainSidebar, { ...live(), layout: 'rail', hotkeys: false }));
    for (const b of screen.getAllByRole('button')) expect(b.getAttribute('aria-label') || b.textContent.trim()).toBeTruthy();
  });
  it('announces when something new needs you', () => {
    const d = live();
    const { container, rerender } = render(h(CaptainSidebar, { ...d, layout: 'panel', hotkeys: false }));
    rerender(h(CaptainSidebar, { ...d, queue: [{ id: 'new', kind: 'question', title: 'Keep the old cookie?', from: { id: 'tests-09', type: 'tests' } }, ...d.queue], layout: 'panel', hotkeys: false }));
    expect(container.querySelector('[role=log]').textContent).toContain('tests-09 needs you: Keep the old cookie?');
  });
});

describe('composition', () => {
  it('builds a sidebar from parts and your own components', () => {
    function Mine() { const { p } = useSidebar(); return h('p', null, `${p.missions.length} missions here`); }
    render(h(Sidebar.Root, { ...live(), layout: 'panel', hotkeys: false },
      h(Sidebar.Captain), h(Sidebar.Content, null, h(Sidebar.Missions), h(Sidebar.Section, { title: 'Pinned', count: 1 }, h(Mine)))));
    expect(screen.getByRole('heading', { name: /^Pinned/ })).toBeTruthy();
    expect(screen.getByText(/missions here$/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^Autonomy:/ })).toBeNull();
  });
  it('throws a clear error for a part outside Root', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(h(Sidebar.Footer))).toThrow(/inside <Sidebar.Root>/);
  });
});

describe('the mark', () => {
  it('poses every state with finite numbers', () => {
    for (const s of Object.keys(STATES)) for (const t of [0, 300, 5000]) expect(pose(s, t, 1234).every(Number.isFinite)).toBe(true);
  });
  it('renders at any size', () => { expect(renderToString(h(Helm, { s: 'asking', size: 48 }))).toContain('cs-helm'); });
});
