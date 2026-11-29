import { describe, it, expect, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { count, summarize, firstOpen, search, describeChanges, step, wrap, useControllable, useCaptainSidebar, STATES } from '../captain-core.js';

const ag = (id, state, type = 'build') => ({ id, state, type });
const mission = (id, agents, extra = {}) => ({ id, title: `Mission ${id}`, state: 'delegating', agents, ...extra });

describe('count and summarize', () => {
  it('counts agents by state', () => {
    expect(count([ag('a', 'done'), ag('b', 'working'), ag('c', 'needs'), ag('d', 'done')])).toEqual({ n: 4, done: 2, working: 1, needs: 1, failed: 0, queued: 0 });
  });
  it('puts what needs you before progress', () => {
    expect(summarize(mission('m', [ag('a', 'needs'), ag('b', 'done')])).text).toBe('1 needs you');
    expect(summarize(mission('m', [ag('a', 'needs'), ag('b', 'needs')])).text).toBe('2 need you');
  });
  it('says retrying when agents failed', () => {
    expect(summarize(mission('m', [ag('a', 'failed'), ag('b', 'done'), ag('c', 'working')])).text).toBe('1 of 3 done, 1 retrying');
  });
  it('shows progress, the state while planning, and done', () => {
    expect(summarize(mission('m', [ag('a', 'done'), ag('b', 'working')]))).toMatchObject({ kind: 'progress', text: '1 of 2 done' });
    expect(summarize(mission('m', [], { state: 'planning' }))).toMatchObject({ kind: 'state', text: 'Planning' });
    expect(summarize(mission('m', [ag('a', 'working')], { paused: true }))).toMatchObject({ kind: 'state', state: 'paused' });
    expect(summarize(mission('m', [ag('a', 'done')], { state: 'done' })).text).toBe('Done, 1 agents');
  });
  it('opens the first mission that needs you, else the first', () => {
    expect(firstOpen([mission('a', [ag('x', 'working')]), mission('b', [ag('y', 'needs')])])).toEqual(['b']);
    expect(firstOpen([mission('a', []), mission('b', [])])).toEqual(['a']);
    expect(firstOpen([])).toEqual([]);
  });
});

describe('search', () => {
  const data = {
    queue: [{ id: 'q1', kind: 'approval', title: 'Ship the passkeys flag?', from: { id: 'ship-01', type: 'ship' } }],
    missions: [mission('m1', [ag('tests-01', 'working', 'tests')], { title: 'Move sign-in to passkeys' }), mission('m2', [], { title: 'Fix checkout' })],
    history: [{ id: 'h1', title: 'Passkeys spike', outcome: 'merged', at: 0 }],
  };
  it('matches every word, across groups, in order', () => {
    const r = search(data, 'passkeys');
    expect(r.map(x => x.group)).toEqual(['Needs you', 'Missions', 'History', 'Agents']);
    expect(r.map(x => x.id)).toEqual(['q1', 'm1', 'h1', 'tests-01']);
  });
  it('lists agents only when there is a query', () => {
    expect(search(data, '').some(x => x.kind === 'agent')).toBe(false);
    expect(search(data, 'tests-01 sign-in')).toEqual([expect.objectContaining({ kind: 'agent', id: 'tests-01' })]);
  });
  it('honours limits', () => {
    expect(search(data, '', { limits: { missions: 1 } }).filter(x => x.kind === 'mission')).toHaveLength(1);
  });
});

describe('describeChanges', () => {
  const a = { captain: { state: 'thinking' }, queue: [], history: [], missions: [] };
  it('says nothing on the first snapshot', () => expect(describeChanges(null, a)).toEqual([]));
  it('announces state, new questions, finished and new missions', () => {
    const b = { captain: { state: 'asking' }, queue: [{ id: 'q', title: 'Keep the cookie?', from: { id: 'tests-02' } }], history: [{ id: 'h', title: 'Pricing page', outcome: 'merged' }], missions: [mission('m', [])] };
    expect(describeChanges(a, b)).toEqual(['Captain: waiting on you', 'tests-02 needs you: Keep the cookie?', 'Pricing page: merged', 'New mission: Mission m']);
  });
  it('rolls many new questions into one sentence', () => {
    const q = id => ({ id, title: id });
    expect(describeChanges(a, { ...a, queue: [q('1'), q('2'), q('3')] })).toEqual(['3 new things need you']);
  });
  it('has a label for every state', () => { for (const s of Object.keys(STATES)) expect(STATES[s]).toBeTruthy(); });
});

describe('keyboard math', () => {
  it('clamps', () => { expect(step(0, 3, -1)).toBe(0); expect(step(2, 3, 1)).toBe(2); expect(step(-1, 3, 1)).toBe(0); expect(step(-1, 3, -1)).toBe(2); });
  it('wraps', () => { expect(wrap(2, 3, 1)).toBe(0); expect(wrap(0, 3, -1)).toBe(2); expect(wrap(0, 0, 1)).toBe(0); });
});

describe('useControllable', () => {
  it('keeps its own state when uncontrolled and still reports changes', () => {
    const on = vi.fn();
    const { result } = renderHook(() => useControllable(undefined, 1, on));
    act(() => result.current[1](v => v + 1));
    expect(result.current[0]).toBe(2); expect(on).toHaveBeenCalledWith(2);
  });
  it('follows the prop when controlled', () => {
    const on = vi.fn();
    const { result, rerender } = renderHook(({ v }) => useControllable(v, 0, on), { initialProps: { v: 5 } });
    act(() => result.current[1](9));
    expect(result.current[0]).toBe(5); expect(on).toHaveBeenCalledWith(9);
    rerender({ v: 9 }); expect(result.current[0]).toBe(9);
  });
});

describe('useCaptainSidebar', () => {
  const missions = [mission('a', [ag('x', 'working')]), mission('b', [ag('y', 'needs')])];
  it('opens the mission that needs you and toggles', () => {
    const { result } = renderHook(() => useCaptainSidebar({ missions, hotkeys: false }));
    expect([...result.current.open]).toEqual(['b']);
    act(() => result.current.toggle('a'));
    expect(result.current.isOpen('a')).toBe(true);
    act(() => result.current.toggle('b', false));
    expect(result.current.isOpen('b')).toBe(false);
  });
  it('opens the first mission that arrives until you fold one yourself', () => {
    const { result, rerender } = renderHook(({ m }) => useCaptainSidebar({ missions: m, hotkeys: false }), { initialProps: { m: [] } });
    expect(result.current.open.size).toBe(0);
    rerender({ m: [mission('n', [ag('x', 'working')])] });
    expect(result.current.isOpen('n')).toBe(true);
    act(() => result.current.toggle('n', false));
    rerender({ m: [mission('o', [ag('y', 'needs')]), mission('n', [ag('x', 'working')])] });
    expect(result.current.isOpen('o')).toBe(false);
  });
  it('is controlled through open and onOpenChange', () => {
    const onOpenChange = vi.fn();
    const { result } = renderHook(() => useCaptainSidebar({ missions, open: [], onOpenChange, hotkeys: false }));
    act(() => result.current.toggle('a'));
    expect(onOpenChange).toHaveBeenCalledWith(['a']); expect(result.current.open.size).toBe(0);
  });
  it('reports collapse through onCollapsedChange and the old onLayoutChange', () => {
    const onCollapsedChange = vi.fn(), onLayoutChange = vi.fn();
    const { result } = renderHook(() => useCaptainSidebar({ missions, onCollapsedChange, onLayoutChange, hotkeys: false }));
    act(() => result.current.setCollapsed(true));
    expect(onCollapsedChange).toHaveBeenCalledWith(true); expect(onLayoutChange).toHaveBeenCalledWith('rail');
  });
  it('answers a queue item after it folds away', () => {
    vi.useFakeTimers();
    const onResolve = vi.fn(), q = { id: 'q', kind: 'approval', title: 't' };
    const { result } = renderHook(() => useCaptainSidebar({ missions, queue: [q], onResolve, hotkeys: false }));
    expect(result.current.activeQueue).toBe('q');
    act(() => result.current.resolve(q, 'approve'));
    expect(result.current.leaving.q).toBe(1); expect(onResolve).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(400));
    expect(onResolve).toHaveBeenCalledWith(q, 'approve');
    vi.useRealTimers();
  });
  it('binds ⌘K and ⌘\\', () => {
    const { result } = renderHook(() => useCaptainSidebar({ missions }));
    act(() => { dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true })); });
    expect(result.current.searchOpen).toBe(true);
    act(() => { dispatchEvent(new KeyboardEvent('keydown', { key: '\\', ctrlKey: true })); });
    expect(result.current.collapsed).toBe(true);
  });
});
