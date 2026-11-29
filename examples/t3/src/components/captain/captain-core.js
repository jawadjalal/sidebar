// @ts-nocheck -- the types are in captain-core.d.ts
'use client';
/*! captain-sidebar/core · MIT · https://github.com/jawadjalal/sidebar
   The headless core of the Captain sidebar: state, keyboard, search and announcements, with no markup and no styles.
   The styled sidebar (captain-sidebar.js) is built on it; build your own on it the same way. */
import { useState, useEffect, useRef, useCallback, useMemo, useSyncExternalStore } from 'react';

export const DOM = typeof document !== 'undefined';

export const STATES = { idle: 'Idle', thinking: 'Thinking', planning: 'Planning', delegating: 'Delegating', waiting: 'Waiting on agents', asking: 'Waiting on you', reviewing: 'Reviewing', merging: 'Merging', done: 'Done', paused: 'Paused', offline: 'Offline' };
export const AGENT_STATES = { queued: 'Queued', working: 'Working', done: 'Done', needs: 'Needs you', failed: 'Failed, retrying' };
export const AUTONOMY = { ask: 'Ask', risk: 'On risk', full: 'Full' };
export const AUTONOMY_LONG = { ask: 'Ask before acting', risk: 'Ask on risky steps', full: 'Full autonomy' };
/** Sort order for agents inside a mission: what needs you first, what is done last. */
export const AGENT_ORDER = { needs: 0, failed: 1, working: 2, queued: 3, done: 4 };

/* ---------- pure helpers ---------- */

/** Counts a mission's agents by state. */
export function count(agents) {
  const c = { n: agents.length, done: 0, working: 0, needs: 0, failed: 0, queued: 0 };
  for (const a of agents) c[a.state] = (c[a.state] || 0) + 1;
  return c;
}

/** The one line under a mission's title, as data: the styled layer decides how each kind looks. */
export function summarize(m) {
  const c = count(m.agents), st = m.paused ? 'paused' : m.state, early = st === 'thinking' || st === 'planning';
  if (st === 'done') return { kind: 'done', c, text: `Done, ${c.n} agents` };
  if (c.needs) return { kind: 'needs', c, text: `${c.needs} need${c.needs > 1 ? '' : 's'} you` };
  if (c.failed) return { kind: 'failed', c, text: `${c.done} of ${c.n} done, ${c.failed} retrying` };
  if (c.n && !early && st !== 'paused') return { kind: 'progress', c, text: `${c.done} of ${c.n} done` };
  return { kind: 'state', c, state: st, text: STATES[st] || '' };
}

/** Which mission opens first when nothing says otherwise: the first that needs you, else the first. */
export function firstOpen(missions) {
  const m = missions.find(x => count(x.agents).needs) || missions[0];
  return m ? [m.id] : [];
}

/** Searches the sidebar's data the way ⌘K does. Returns groups in display order; every item has a `ref` to what it found. */
export function search(data, query, { limits } = {}) {
  const w = String(query || '').toLowerCase().split(/\s+/).filter(Boolean), hit = s => w.every(x => s.toLowerCase().includes(x));
  const L = { queue: 4, missions: w.length ? 6 : 4, history: w.length ? 6 : 3, agents: 5, ...limits };
  const out = [];
  const add = (group, arr, lim) => { let n = 0; for (const it of arr) { if (n >= lim) break; if (hit(it.label + ' ' + (it.sub || ''))) { out.push({ ...it, group }); n++; } } };
  add('Needs you', (data.queue || []).map(x => ({ kind: 'queue', id: x.id, label: x.title, sub: x.from ? x.from.id : '', ref: x })), L.queue);
  add('Missions', (data.missions || []).map(m => ({ kind: 'mission', id: m.id, label: m.title, sub: `${m.agents.length} agents`, ref: m })), L.missions);
  add('History', (data.history || []).map(x => ({ kind: 'history', id: x.id, label: x.title, sub: x.outcome, ref: x })), L.history);
  if (w.length) {
    const ag = [];
    for (const m of data.missions || []) for (const a of m.agents) { if (ag.length >= 200) break; ag.push({ kind: 'agent', id: a.id, label: a.name || a.id, sub: `${a.type}, ${m.title}`, ref: a, mission: m }); }
    add('Agents', ag, L.agents);
  }
  return out;
}

/** What changed between two snapshots, in sentences a screen reader can say. Pure, so it is easy to test. */
export function describeChanges(prev, next) {
  if (!prev) return [];
  const out = [];
  const pc = prev.captain || {}, nc = next.captain || {};
  if (pc.state !== nc.state && nc.state && STATES[nc.state]) out.push(`${nc.name || 'Captain'}: ${STATES[nc.state].toLowerCase()}`);
  const had = new Set((prev.queue || []).map(q => q.id));
  const fresh = (next.queue || []).filter(q => !had.has(q.id));
  if (fresh.length > 2) out.push(`${fresh.length} new things need you`);
  else for (const q of fresh) out.push(`${q.from ? q.from.id : 'The Captain'} needs you: ${q.title}`);
  const seen = new Set((prev.history || []).map(x => x.id));
  for (const x of (next.history || []).filter(x => !seen.has(x.id)).slice(0, 3)) out.push(`${x.title}: ${x.outcome}`);
  const pm = new Set((prev.missions || []).map(m => m.id));
  for (const m of (next.missions || []).filter(m => !pm.has(m.id)).slice(0, 2)) out.push(`New mission: ${m.title}`);
  return out;
}

/** Index of the next focusable item for arrow keys, clamped at both ends. */
export const step = (i, n, dir) => Math.max(0, Math.min(n - 1, (i < 0 ? (dir > 0 ? -1 : n) : i) + dir));
/** Wrapping version, for menus and the palette. */
export const wrap = (i, n, dir) => (n ? (i + dir + n) % n : 0);

/* ---------- hooks ---------- */

/** A value that is controlled when `value` is given and uncontrolled otherwise. */
export function useControllable(value, defaultValue, onChange) {
  const [inner, setInner] = useState(defaultValue);
  const controlled = value !== undefined, cur = controlled ? value : inner;
  const ref = useRef(cur); ref.current = cur;
  const set = useCallback(v => {
    const nv = typeof v === 'function' ? v(ref.current) : v;
    if (Object.is(nv, ref.current)) return;
    if (!controlled) setInner(nv);
    onChange?.(nv);
  }, [controlled, onChange]);
  return [cur, set];
}

/** A media query that renders the same on the server and the first client pass, then follows the browser. */
export function useMedia(q) {
  return useSyncExternalStore(
    useCallback(f => { if (!DOM) return () => {}; const l = matchMedia(q); l.addEventListener('change', f); return () => l.removeEventListener('change', f); }, [q]),
    () => matchMedia(q).matches,
    () => false);
}
export const useReducedMotion = () => useMedia('(prefers-reduced-motion: reduce)');

/** ⌘K, ⌘J and ⌘\ (Ctrl on Windows and Linux). One sidebar per page should own them. */
export function useHotkeys(enabled, map) {
  const ref = useRef(map); ref.current = map;
  useEffect(() => {
    if (!enabled || !DOM) return;
    const k = e => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey) return;
      const f = ref.current[e.key.toLowerCase()];
      if (f) { e.preventDefault(); f(e); }
    };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  }, [enabled]);
}

/** Keeps the last few announcements for a polite live region, deduplicated and rate-limited. */
export function useAnnouncer(data, { enabled = true, max = 4 } = {}) {
  const prev = useRef(null), [log, setLog] = useState([]), seq = useRef(0);
  const snap = { captain: data.captain, queue: data.queue, history: data.history, missions: data.missions };
  useEffect(() => {
    if (!enabled) { prev.current = snap; return; }
    const lines = describeChanges(prev.current, snap);
    prev.current = snap;
    if (lines.length) setLog(l => [...l, ...lines.map(t => ({ id: ++seq.current, text: t }))].slice(-max));
  }, [data.captain?.state, data.queue, data.history, data.missions?.length, enabled]);
  const say = useCallback(text => setLog(l => [...l, { id: ++seq.current, text }].slice(-max)), [max]);
  return { log, say };
}

/**
 * The sidebar's whole state, with no markup. Every piece is controlled when you pass its value and uncontrolled otherwise:
 * open missions (`open`/`defaultOpen`/`onOpenChange`), the rail (`collapsed`/`defaultCollapsed`/`onCollapsedChange`),
 * ⌘K (`searchOpen`/`onSearchOpenChange`) and history (`historyOpen`/`defaultHistoryOpen`/`onHistoryOpenChange`).
 */
export function useCaptainSidebar(props) {
  const { missions = [], queue = [], hotkeys = true } = props;
  const reduced = useReducedMotion();
  const [open, setOpen] = useControllable(props.open, props.defaultOpen ?? firstOpen(missions), props.onOpenChange);
  const onCollapsed = useCallback(v => { props.onCollapsedChange?.(v); props.onLayoutChange?.(v ? 'rail' : 'panel'); }, [props.onCollapsedChange, props.onLayoutChange]);
  const [collapsed, setCollapsed] = useControllable(props.collapsed, props.defaultCollapsed ?? props.layout === 'rail', onCollapsed);
  const [searchOpen, setSearchOpen] = useControllable(props.searchOpen, false, props.onSearchOpenChange);
  const [historyOpen, setHistoryOpen] = useControllable(props.historyOpen, props.defaultHistoryOpen ?? false, props.onHistoryOpenChange);
  const [activeQ, setActiveQ] = useState(null), [queueAll, setQueueAll] = useState(false), [leaving, setLeaving] = useState({});
  const lastLayout = useRef(props.layout);
  useEffect(() => { if (props.layout !== lastLayout.current) { lastLayout.current = props.layout; if (props.layout === 'rail' || props.layout === 'panel') setCollapsed(props.layout === 'rail'); } }, [props.layout]);

  const openSet = useMemo(() => new Set(open || []), [open]);
  // Until you open or close a mission yourself, the one that needs you (else the first) opens as missions arrive.
  const touched = useRef(props.defaultOpen !== undefined);
  const lead = firstOpen(missions)[0];
  useEffect(() => { if (!touched.current && props.open === undefined && lead && !openSet.has(lead)) setOpen(o => [...(o || []), lead]); }, [lead]);
  const toggle = useCallback((id, v) => { touched.current = true; setOpen(o => { const s = new Set(o || []), on = v ?? !s.has(id); if (on) s.add(id); else s.delete(id); return [...s]; }); }, [setOpen]);
  const resolve = useCallback((q, a) => {
    setLeaving(o => ({ ...o, [q.id]: 1 }));
    setTimeout(() => { props.onResolve?.(q, a); setLeaving(o => { const n = { ...o }; delete n[q.id]; return n; }); }, reduced ? 0 : 300);
  }, [props.onResolve, reduced]);
  const top = queue.find(q => !leaving[q.id])?.id;
  const activeQueue = queue.some(q => q.id === activeQ) ? activeQ : top;

  const focusCaptain = useRef(null);
  useHotkeys(hotkeys, {
    k: () => setSearchOpen(v => !v),
    j: () => { focusCaptain.current?.(); props.onOpen?.('captain', 'captain'); },
    '\\': () => setCollapsed(v => !v),
  });

  return {
    open: openSet, setOpen, toggle, isOpen: id => openSet.has(id),
    collapsed, setCollapsed, searchOpen, setSearchOpen, historyOpen, setHistoryOpen,
    activeQueue, setActiveQueue: setActiveQ, queueAll, setQueueAll, leaving, resolve,
    reduced, focusCaptain,
  };
}

/**
 * Arrow-key movement over a set of items inside `root` (the styled sidebar marks them with data-k).
 * Up and Down move; Home and End jump; Left and Right close and open a mission row.
 */
export function rovingKeyDown(e, root, { selector = '[data-k]', onToggle, onMenu, onEscape } = {}) {
  const t = e.target;
  if (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.closest('[role=menu],[role=dialog][aria-modal=true]')) return;
  const shown = x => (typeof x.checkVisibility === 'function' ? x.checkVisibility() : !x.closest('[hidden],[inert]'));
  const items = () => [...root.querySelectorAll(selector)].filter(x => (x.tabIndex >= 0 || x.dataset.k === 'a') && shown(x));
  const rtl = getComputedStyle(root).direction === 'rtl';
  const k = e.key;
  if (k === 'ArrowDown' || k === 'ArrowUp' || k === 'Home' || k === 'End') {
    const l = items(), i = l.indexOf(t);
    e.preventDefault();
    const j = k === 'Home' ? 0 : k === 'End' ? l.length - 1 : step(i, l.length, k === 'ArrowDown' ? 1 : -1);
    l[j]?.focus();
  } else if (t.dataset.m && (k === 'ArrowRight' || k === 'ArrowLeft')) {
    e.preventDefault(); onToggle?.(t.dataset.m, (k === 'ArrowRight') !== rtl);
  } else if (t.dataset.m && (k === '.' || k === 'ContextMenu' || (k === 'F10' && e.shiftKey))) {
    e.preventDefault(); onMenu?.(t.dataset.m, t);
  } else if (k === 'Escape') onEscape?.(t);
}
