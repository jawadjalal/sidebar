// @ts-nocheck -- the types are in captain-sidebar.d.ts
'use client';
/*! captain-sidebar 0.2.0 · MIT · https://github.com/jawadjalal/sidebar
   A sidebar for talking to one Captain: an agent that plans the work and runs swarms of agents.
   The styled layer: markup, CSS, icons and the Captain's mark, on the headless core in captain-core.js. */
import { createElement as h, createContext, useContext, useId, Fragment, memo, useState, useEffect, useLayoutEffect, useRef, useMemo, useSyncExternalStore } from 'react';
import { DOM, STATES, AGENT_STATES as WORD, AGENT_ORDER as ORD, AUTONOMY as AUTO, AUTONOMY_LONG as AUTO_L, count, summarize, search, useMedia, useCaptainSidebar, useAnnouncer, rovingKeyDown, wrap } from './captain-core.js';
export { STATES, useCaptainSidebar, useAnnouncer, search, summarize, count } from './captain-core.js';

const useLE = DOM ? useLayoutEffect : useEffect;
const still = () => DOM && matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- one clock for every motion on the page ---------- */
const subs = new Set();
let raf = 0;
function loop(t) { subs.forEach(f => f(t)); raf = subs.size ? requestAnimationFrame(loop) : 0; }
const PX = 100; // pixel motion steps on a shared 10 Hz grid, so the glass re-blurs at most 10 times a second
function onTick(f) { subs.add(f); if (!raf && DOM) raf = requestAnimationFrame(loop); return () => { subs.delete(f); }; }

/* ---------- square-pixel glyphs: '#' solid, '+' 50% dither ---------- */
const P = s => s.split('/');
const pc = new Map();
function paths(rows, ph) {
  const k = rows.join() + ph;
  if (pc.has(k)) return pc.get(k);
  let s = '', d = '';
  rows.forEach((r, y) => {
    let run = -1;
    for (let x = 0; x <= r.length; x++) {
      const c = r[x];
      if (c === '#') { if (run < 0) run = x; } else if (run >= 0) { s += `M${run} ${y}h${x - run}v1h${run - x}z`; run = -1; }
      if (c === '+' && (x + y + ph) % 2 === 0) d += `M${x} ${y}h1v1h-1z`;
    }
  });
  pc.set(k, [s, d]);
  return [s, d];
}
/* ---------- motion: two springs, shared by CSS and the Web Animations API ---------- */
export const SPRING = 'linear(0,.009 1%,.035 2.1%,.141 4.6%,.281 7.1%,.438 10%,.592 13.2%,.723 16.6%,.83 20.4%,.907 24.5%,.959 28.9%,.99 33.6%,1.006 38.7%,1.012 44.5%,1.01 51.7%,1.003 62%,1)';
export const BOUNCE = 'linear(0,.018 1.1%,.072 2.3%,.29 5.1%,.555 8.2%,.79 11.6%,.958 15.3%,1.055 19.1%,1.094 22.7%,1.093 26.3%,1.064 30.4%,1.023 35.4%,.996 40.6%,.986 45.7%,.988 51.5%,.998 61.4%,1.001 72%,1)';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, p) => a + (b - a) * p;
const eo = p => 1 - Math.pow(1 - p, 3), eio = p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
const back = p => 1 + 2.7 * Math.pow(p - 1, 3) + 1.7 * Math.pow(p - 1, 2);
const bump = p => (p <= 0 || p >= 1 ? 0 : Math.sin(Math.PI * p));
// a row that arrives opens by its own height, so what is below slides instead of jumping
function grow(el, ms = 560) {
  if (!el || still() || !el.animate) return;
  const H = el.offsetHeight; el.style.overflow = 'hidden';
  el.animate([{ height: '0px', opacity: 0, transform: 'translateY(-6px)' }, { height: H + 'px', opacity: 1, transform: 'none' }], { duration: ms, easing: SPRING }).onfinish = () => { el.style.overflow = ''; };
}
function shrink(el, ms = 300) {
  if (!el || still() || !el.animate) return;
  el.style.overflow = 'hidden';
  el.animate([{ height: el.offsetHeight + 'px', opacity: 1 }, { height: '0px', opacity: 0, transform: 'translateX(14px)' }], { duration: ms, easing: SPRING, fill: 'forwards' });
}

/* ---------- interface icons: one 24px grid, one 1.5px stroke, round ends ---------- */
const O = (x, y, r) => `M${x + r} ${y}a${r} ${r} 0 1 1-${2 * r} 0a${r} ${r} 0 1 1 ${2 * r} 0Z`;
const DOT = (x, y, r = 1.1) => O(x, y, r);
const SQ = (x, y, w, r) => `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${w - 2 * r}a${r} ${r} 0 0 1-${r} ${r}h-${w - 2 * r}a${r} ${r} 0 0 1-${r}-${r}v-${w - 2 * r}a${r} ${r} 0 0 1 ${r}-${r}Z`;
const I = {
  search: [O(10.75, 10.75, 6.25) + 'M15.4 15.4 20 20'],
  panel: ['M6.5 4.5h11a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3v-9a3 3 0 0 1 3-3ZM9.5 4.5v15'],
  updown: ['M8.5 9.5 12 6l3.5 3.5M8.5 14.5 12 18l3.5-3.5'],
  chev: ['M7.5 10 12 14.5 16.5 10'],
  more: ['', DOT(6, 12, 1.35) + DOT(12, 12, 1.35) + DOT(18, 12, 1.35)],
  plus: ['M12 5.5v13M5.5 12h13'],
  check: ['M5.5 12.75 9.75 17 18.5 7.5'],
  x: ['M7 7l10 10M17 7 7 17'],
  ask: [O(12, 12, 8.5) + 'M9.6 9.7a2.45 2.45 0 1 1 3.55 2.2c-.7.37-1.15.9-1.15 1.7v.15', DOT(12, 16.7, 1)],
  stamp: [SQ(4.5, 4.5, 15, 3.5) + 'M8.6 12.3l2.3 2.3 4.5-4.9'],
  clash: ['M5 8.5h13.5M15.5 5.5l3 3-3 3M19 15.5H5.5M8.5 12.5l-3 3 3 3'],
  pause: ['M9 6.5v11M15 6.5v11'],
  play: ['M8.5 6.6v10.8a.75.75 0 0 0 1.16.63l8.3-5.4a.75.75 0 0 0 0-1.26l-8.3-5.4a.75.75 0 0 0-1.16.63Z'],
  stop: [SQ(6.5, 6.5, 11, 2)],
  warn: ['M10.7 5.25a1.5 1.5 0 0 1 2.6 0l6.9 12a1.5 1.5 0 0 1-1.3 2.25H5.1a1.5 1.5 0 0 1-1.3-2.25ZM12 10v3.25', DOT(12, 16.4, .95)],
  clock: [O(12, 12, 8.5) + 'M12 7.5V12l3 2'],
};
export const ICONS = Object.keys(I);
/* agent marks, shared with composer-kit: the same silhouettes and colours */
const M16 = '................';
const MK = {
  eye: P(`${M16}/${M16}/${M16}/......####....../...##########.../..####....####../.####..##..####./####..####..####/####..####..####/.####..##..####./..####....####../...++++++++++.../......++++....../${M16}/${M16}/${M16}`),
  nib: P(`${M16}/.......##......./......####....../.....######...../....########..../....###..###..../...####..####.../...#####.####.../...####.#####.../....###.####..../....###.###...../.....++++++...../.....++++++...../.....++++++...../${M16}/${M16}`),
  flask: P(`${M16}/.....######...../......####....../......####....../......####....../.....######...../....###..###..../...###....###.../..###......###../..##++++++++##../.###++++++++###./.##++++++++++##./.##############./${M16}/${M16}/${M16}`),
  bolt: P(`${M16}/.........####.../........####..../.......####...../......####....../.....####......./....##########../...##########.../........####..../.......####...../......++++....../.....+++......../....++........../${M16}/${M16}/${M16}`),
  lens: P(`${M16}/....######....../...########...../..###++++###..../..##++++++##..../..##++++++##..../..##++++++##..../..###++++###..../...########...../....#######...../.........###..../..........###.../...........###../............##../${M16}/${M16}`),
  shield: P(`${M16}/..############../..##++++++####../..##++++++####../..##++++++####../..##++++++####../..###+++++####../...##+++++###.../...###++++###.../....##++++##..../.....##++##...../......####....../.......##......./${M16}/${M16}/${M16}`),
  leaf: P(`${M16}/............##../.........#####../......########../....##########../...###++######../..###++#######../..##++#######.../..##+#######..../..#.######....../.#..####......../#.............../${M16}/${M16}/${M16}/${M16}`),
  cube: P(`${M16}/${M16}/.......++......./.....++++++...../...++++++++++.../..++++++++++++../..##++++++++##../..####++++####../..######.######./..######.######./..######.######./..######.######./...#####.#####../.....###.###..../${M16}/${M16}`),
};
const NAMES = ['eye', 'nib', 'flask', 'bolt', 'lens', 'shield', 'leaf', 'cube'];
const HUES = ['#2E5BFF', '#C98A0B', '#1E8A4C', '#0E7C86', '#6B4BD6', '#A63A9C'];
export const TYPES = {
  review: ['Review', 'eye', '#2E5BFF'], tests: ['Tests', 'flask', '#1E8A4C'], build: ['Build', 'cube', '#0E7C86'],
  research: ['Research', 'lens', '#6B4BD6'], security: ['Security', 'shield', '#A63A9C'], docs: ['Docs', 'leaf', '#8A6A12'],
  design: ['Design', 'nib', '#C2410C'], ship: ['Ship', 'bolt', '#C98A0B'],
};
const hash = s => { let n = 0; for (const c of String(s)) n = (n * 31 + c.charCodeAt(0)) >>> 0; return n; };
const typeOf = t => TYPES[t] || [String(t), NAMES[hash(t) % 8], HUES[hash(t) % 6]];

export function Ic({ i, s = 16 }) {
  const [d, f] = I[i] || I.ask;
  return h('svg', { className: 'cs-i', width: s, height: s, viewBox: '0 0 24 24', 'aria-hidden': true },
    d ? h('path', { d, fill: 'none', stroke: 'currentColor', strokeWidth: s < 15 ? 1.35 : 1.5, strokeLinecap: 'round', strokeLinejoin: 'round', vectorEffect: 'non-scaling-stroke' }) : null,
    f ? h('path', { d: f }) : null);
}
const Mark = memo(function Mark({ type, work, s = 14 }) {
  const t = typeOf(type), r = MK[t[1]], [a, d0] = paths(r, 0), d1 = paths(r, 1)[1];
  return h('svg', { className: 'cs-mk' + (work ? ' work' : ''), width: s, height: s, viewBox: '0 0 16 16', shapeRendering: 'crispEdges', style: { color: t[2] }, 'aria-hidden': true },
    h('path', { d: a }), h('path', { className: 'p0', d: d0 }), h('path', { className: 'p1', d: d1 }));
});

/* ---------- the Captain's mark: one at the centre, six around it, and a motion for each state ----------
   The core is the Captain; the six around it are the agents it sends out. Every pose is a pure function of
   time, so a recording can step it frame by frame. */
const KN = 6, KR = 8.6, A0 = -Math.PI / 2;
// s: state, t: ms in this state, T: ms on the page clock. Returns [core scale, r, k, o for each knob]
export function pose(s, t, T) {
  const v = [1];
  for (let i = 0; i < KN; i++) {
    let r = KR, k = 1, o = 1;
    if (s === 'thinking') { const p = ((T / 1500 - i / KN) % 1 + 1) % 1, b = bump(p / .42); r -= 1.7 * b; k += .2 * b; }
    else if (s === 'planning') { const c = t % 2800, p = c - 120 - i * 150; k = p < 0 ? 0 : back(clamp(p / 420)); if (c > 2300) k *= 1 - eio(clamp((c - 2300) / 380)); }
    else if (s === 'delegating') { const c = t % 2200, q = clamp((c - 60 - i * 110) / 620); r = lerp(3.4, KR, back(q)); k = lerp(.45, 1, q); o = clamp(q * 4); if (c > 1800) o *= 1 - clamp((c - 1800) / 340); }
    else if (s === 'waiting') { o = .38 + .62 * (.5 + .5 * Math.sin(T / 540 + i * 2.25)); }
    else if (s === 'asking') { if (i) o = .32; else { const c = t % 2200; r += 1.5 * (bump(c / 280) + bump((c - 380) / 280)); k = 1.12; } }
    else if (s === 'reviewing') { const d = (((T / 230 - i) % KN) + KN) % KN, w = clamp(1 - d / 1.7); k = 1 + .42 * w; o = .42 + .58 * w; }
    else if (s === 'merging') { const c = t % 2000, q = eio(clamp((c - i * 55) / 820)); r = lerp(KR, 2.4, q); k = lerp(1, .5, q); o = 1 - clamp((q - .72) / .28); if (c > 1420) { r = KR; k = 1; o = eo(clamp((c - 1420) / 420)); } }
    else if (s === 'done') { k = 1 + .3 * bump(clamp((t - 60 - i * 40) / 380)); }
    else if (s === 'paused') o = .38;
    else if (s === 'offline') o = .26;
    v.push(r, k, o);
  }
  if (s === 'thinking') v[0] = 1 + .1 * Math.sin(T / 380);
  else if (s === 'delegating') v[0] = 1 - .14 * bump((t % 2200) / 320);
  else if (s === 'merging') v[0] = 1 + .3 * bump(((t % 2000) - 820) / 520);
  else if (s === 'done') v[0] = 1 + .34 * Math.exp(-t / 240) * Math.sin(Math.min(t, 1400) / 95);
  else if (s === 'asking') v[0] = 1.06;
  return v;
}
const STILL = { idle: 1, paused: 1, offline: 1 };
export const Helm = memo(function Helm({ s = 'idle', size = 18, at }) {
  const ref = useRef(null), mem = useRef(null);
  useLE(() => {
    const els = ref.current.querySelectorAll('[data-p]'), t0 = performance.now(), fixed = at != null, from = fixed ? null : mem.current, calm = still() && !fixed;
    const paint = now => {
      const tg = fixed ? pose(s, at, at) : pose(s, calm ? 1e4 : now - t0, calm ? 0 : now), b = from && !calm ? eo(clamp((now - t0) / 320)) : 1;
      const v = b < 1 ? tg.map((x, i) => lerp(from[i], x, b)) : tg;
      mem.current = v;
      els[0].setAttribute('r', (3.7 * v[0]).toFixed(2));
      for (let i = 0; i < KN; i++) {
        const r = v[1 + i * 3], k = v[2 + i * 3], o = v[3 + i * 3], a = A0 + i * Math.PI / 3, kn = els[1 + i];
        kn.setAttribute('cx', (12 + Math.cos(a) * r).toFixed(2)); kn.setAttribute('cy', (12 + Math.sin(a) * r).toFixed(2)); kn.setAttribute('r', (2.05 * k).toFixed(2)); kn.setAttribute('opacity', o.toFixed(2));
      }
    };
    paint(t0);
    if (fixed || calm || (STILL[s] && !from)) return;
    const off = onTick(now => { paint(now); if ((STILL[s] && now - t0 > 340) || (s === 'done' && now - t0 > 1500)) off(); });
    return off;
  }, [s, at]);
  const kids = [h('circle', { key: 'c', 'data-p': 1, className: 'c', cx: 12, cy: 12, r: 3.7 })];
  for (let i = 0; i < KN; i++) { const a = A0 + i * Math.PI / 3; kids.push(h('circle', { key: 'k' + i, 'data-p': 1, className: i ? 'k' : 'k k0', cx: 12 + Math.cos(a) * KR, cy: 12 + Math.sin(a) * KR, r: 2.05 })); }
  return h('svg', { ref, className: 'cs-helm', 'data-s': s, width: size, height: size, viewBox: '0 0 24 24', 'aria-hidden': true }, kids);
});

/* ---------- a mission's progress: a ring that fills as agents finish ---------- */
const RC = 2 * Math.PI * 6;
function Ring({ m, c, s = 14 }) {
  const st = m.paused ? 'paused' : m.state, plan = !c.n || st === 'thinking' || st === 'planning';
  const k = st === 'done' || st === 'merging' ? 'done' : c.needs ? 'needs' : st === 'paused' ? 'paused' : c.failed ? 'failed' : plan ? 'plan' : 'run';
  const p = k === 'done' ? 1 : c.n ? c.done / c.n : 0;
  return h('svg', { className: 'cs-rg', 'data-k': k, width: s, height: s, viewBox: '0 0 16 16', 'aria-hidden': true },
    h('circle', { className: 'tr', cx: 8, cy: 8, r: 6 }),
    plan ? null : h('circle', { className: 'pr', cx: 8, cy: 8, r: 6, transform: 'rotate(-90 8 8)', strokeDasharray: RC, style: { strokeDashoffset: RC * (1 - p) } }),
    k === 'needs' || k === 'failed' ? h('circle', { key: k, className: 'dot', cx: 8, cy: 8, r: 2.2 })
      : k === 'paused' ? h('path', { className: 'pz', d: 'M6.6 6.1v3.8M9.4 6.1v3.8' })
      : k === 'done' ? h('path', { key: 'ck', className: 'ck', d: 'M5.5 8.2 7.2 9.9 10.5 6.3', pathLength: 1 }) : null);
}
// a number that rolls in when it changes
const num = (v, k = '') => h('span', { key: k + 'n' + v, className: 'cs-num' }, v);

/* ---------- helpers ---------- */
const money = v => '$' + (v || 0).toFixed(2);
const ago = at => { const s = (Date.now() - at) / 1e3; return s < 45 ? 'now' : s < 3600 ? Math.round(s / 60) + 'm' : s < 86400 ? Math.round(s / 3600) + 'h' : Math.round(s / 86400) + 'd'; };
const dur = ms => { const s = Math.max(0, Math.floor(ms / 1e3)), m = Math.floor(s / 60); return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}:${String(s % 60).padStart(2, '0')}`; };
const SO = { done: 0, working: 1, needs: 2, failed: 3, queued: 4 };
const SIG = new WeakMap();
function sig(m) { let v = SIG.get(m); if (v == null) { v = m.title + m.state + !!m.paused; for (const a of m.agents) v += a.state[0] + a.type[0]; SIG.set(m, v); } return v; }
function useLatch(on, ms) {
  const [v, set] = useState(on);
  useEffect(() => { if (on) set(true); else { const t = setTimeout(() => set(false), ms); return () => clearTimeout(t); } }, [on]);
  return on || v;
}
const PAL = { light: ['#8E8E8E', '#D9D9D6', '#D1432F'], dark: ['#7A7A78', '#3A3A3B', '#F0604B'] };

/* ---------- the swarm: a square of cells, one per agent up to 36, then each cell is a share of the swarm ----------
   It sits where an avatar would. A cell that changes state pops, so you see agents finish without reading a number. */
const tok = (el, n) => getComputedStyle(el).getPropertyValue(n).trim();
const Swarm = memo(function Swarm({ agents, c, dark, accent, size = 32 }) {
  const ref = useRef(null), mem = useRef({ prev: null, pop: {}, was: 0 }), n = agents.length;
  const k = Math.min(n, 36), cols = Math.max(3, Math.ceil(Math.sqrt(k))), rows = Math.ceil(k / cols), pitch = Math.floor(size / cols), cell = Math.max(3, Math.round(pitch * .72));
  const ox = Math.round((size - (cols * pitch - (pitch - cell))) / 2), oy = Math.round((size - (rows * pitch - (pitch - cell))) / 2);
  const key = useMemo(() => { let v = ''; for (const a of agents) v += a.state[0] + a.type; return v; }, [agents]);
  const list = useMemo(() => {
    const s = agents.slice().sort((a, b) => SO[a.state] - SO[b.state]);
    return Array.from({ length: k }, (_, i) => s[Math.floor((i + .5) * n / k)]);
  }, [key]);
  useLE(() => {
    const cv = ref.current; if (!cv) return;
    const g = mem.current, t0 = performance.now(), calm = still();
    if (g.prev && g.prev.length === list.length && !calm) list.forEach((a, i) => { if (g.prev[i] !== a.state) g.pop[i] = t0; });
    g.prev = list.map(a => a.state);
    const r = Math.min(2, window.devicePixelRatio || 1), x = cv.getContext('2d');
    const col = { done: tok(cv, '--captain-ink-3') || '#6B7079', queued: tok(cv, '--captain-rim-strong') || 'rgba(17,18,20,.18)', needs: tok(cv, '--captain-accent') || accent, failed: tok(cv, '--captain-danger') || '#C4321F' };
    cv.width = size * r; cv.height = size * r; x.setTransform(r, 0, 0, r, 0, 0);
    let ph = -1;
    const live = t => { let l = 0; for (const i in g.pop) { if (t - g.pop[i] < 380) l = 1; else delete g.pop[i]; } return l; };
    const draw = t => {
      const p = calm ? 0 : Math.floor(t / (PX * 2)) % 2, l = live(t);
      if (p === ph && !l && !g.was) return; ph = p; g.was = l;
      x.clearRect(0, 0, size, size);
      list.forEach((a, i) => {
        const cx = ox + (i % cols) * pitch + cell / 2, cy = oy + Math.floor(i / cols) * pitch + cell / 2, st = a.state, q = g.pop[i] != null ? 1 - eo(clamp((t - g.pop[i]) / 380)) : 0, z = cell * (1 + .45 * q);
        x.globalAlpha = st === 'working' && (i + p) % 2 && !q ? .5 : st === 'done' ? .55 : 1;
        x.fillStyle = st === 'working' ? typeOf(a.type)[2] : col[st] || col.queued;
        x.beginPath(); if (x.roundRect) x.roundRect(cx - z / 2, cy - z / 2, z, z, Math.min(2, z / 4)); else x.rect(cx - z / 2, cy - z / 2, z, z); x.fill();
      });
    };
    draw(t0);
    if (!c.working && !live(t0)) return;
    const off = onTick(t => { draw(t); if (!c.working && !live(t) && !g.was) off(); });
    return off;
  }, [list, dark, accent, size]);
  return h('span', { className: 'cs-slot' }, n ? h('canvas', { ref, className: 'cs-sw', style: { width: size, height: size }, 'aria-hidden': true }) : h(Ring, { m: { state: 'planning' }, c, s: 20 }));
});

/* ---------- rows ---------- */
const AgentRow = memo(function AgentRow({ a, y, api, i, fresh }) {
  const ref = useRef(null), was = useRef(a.state);
  useEffect(() => {
    if (was.current !== a.state && a.state === 'done' && !still()) { const el = ref.current; el.classList.remove('fin'); void el.offsetWidth; el.classList.add('fin'); }
    was.current = a.state;
  }, [a.state]);
  return h('button', { ref, className: 'cs-ag', 'data-k': 'a', 'data-s': a.state, 'data-in': fresh ? '' : undefined, style: { transform: `translateY(${y}px)`, '--i': i }, tabIndex: -1, onClick: () => api.p.onSelect?.('agent', a.id) },
    h(Mark, { type: a.type, work: a.state === 'working', s: 12 }), h('span', { className: 'n' }, a.name || a.id),
    h('span', { className: 'w' }, a.state === 'working' || a.state === 'needs' ? a.step || WORD[a.state] : WORD[a.state]), h('span', { className: 'd' }, a.ms != null ? dur(a.ms) : ''));
});
const noSub = () => () => {};
function AgentList({ agents, api, label }) {
  const [top, setTop] = useState(0), born = useRef(0), rh = api.rh, n = agents.length, win = n > 30;
  if (!born.current) born.current = DOM ? performance.now() : 1;
  // false while hydrating, so the server's HTML (no data-in) matches; a list opened later still staggers in
  const hydrated = useSyncExternalStore(noSub, () => true, () => false);
  const fresh = hydrated && performance.now() - born.current < 450;
  const s = win ? Math.max(0, Math.floor(top / rh) - 4) : 0, e = win ? Math.min(n, s + 16) : n;
  return h('div', { className: 'cs-al', role: 'group', 'aria-label': label, style: { height: Math.min(n, 8) * rh }, onScroll: win ? ev => setTop(ev.currentTarget.scrollTop) : undefined },
    h('div', { style: { height: n * rh } }, agents.slice(s, e).map((a, i) => h(AgentRow, { key: a.id, a, y: (s + i) * rh, api, i: Math.min(i, 10), fresh }))));
}
// Which mission actions the app supports: missionActions, else all of them when onMissionAction is set, else none.
const actionsOf = p => { const l = p.missionActions ?? (p.onMissionAction ? ['pause', 'add', 'stop'] : []); return { pause: l.includes('pause'), add: l.includes('add'), stop: l.includes('stop'), any: l.length > 0 }; };
function MissionBody({ m, api }) {
  const sorted = useMemo(() => m.agents.slice().sort((a, b) => ORD[a.state] - ORD[b.state]), [m.agents]);
  const act = a => api.p.onMissionAction?.(m.id, a), can = actionsOf(api.p);
  const ctl = [can.pause && h('button', { key: 'p', className: 'cs-t', 'data-k': 1, onClick: () => act(m.paused ? 'resume' : 'pause') }, h(Ic, { i: m.paused ? 'play' : 'pause', s: 14 }), m.paused ? 'Resume' : 'Pause'),
    can.stop && h('button', { key: 's', className: 'cs-t', 'data-k': 1, onClick: () => act('stop') }, h(Ic, { i: 'stop', s: 14 }), 'Stop'),
    m.cost != null && h('span', { key: 'c', className: 'cs-cost' }, money(m.cost))].filter(Boolean);
  return h(Fragment, null, sorted.length ? h(AgentList, { agents: sorted, api, label: `Agents on ${m.title}` }) : h('div', { className: 'cs-empty' }, 'The Captain is still planning this one.'),
    ctl.length ? h('div', { className: 'cs-mc' }, ctl) : h('div', { className: 'cs-mc0' }));
}
const MissionRow = memo(function MissionRow({ m, open, sel, api, dark, accent }) {
  const c = useMemo(() => count(m.agents), [m.agents]), shown = useLatch(open, 520), ref = useRef(null);
  useLE(() => { if (api.late()) grow(ref.current, 620); }, []);
  const sm = summarize(m);
  const meta = sm.kind === 'done' ? h(Fragment, { key: 'done' }, 'Done, ', num(c.n, 't'), ' agents') : sm.kind === 'needs' ? h('em', null, num(c.needs), ` need${c.needs > 1 ? '' : 's'} you`)
    : sm.kind === 'failed' ? h(Fragment, null, num(c.done, 'd'), ' of ', num(c.n, 't'), ' done, ', h('i', null, num(c.failed, 'f'), ' retrying')) : sm.kind === 'progress' ? h(Fragment, null, num(c.done, 'd'), ' of ', num(c.n, 't'), ' done') : h('span', { key: sm.state, className: 'cs-in' }, sm.text);
  return h('div', { ref, className: 'cs-m', 'data-open': open ? '' : undefined },
    h('button', { className: 'cs-r cs-mr', 'data-k': 1, 'data-m': m.id, 'aria-expanded': open, 'aria-current': sel || undefined, onClick: () => api.toggle(m.id), onContextMenu: e => { e.preventDefault(); api.menu(m, e.clientX, e.clientY); } },
      h(Swarm, { agents: m.agents, c, dark, accent }),
      h('span', { className: 'cs-mt' }, h('span', { className: 't' }, m.title), h('span', { className: 's' }, meta)),
      c.needs ? h('span', { className: 'cs-pill' }, num(c.needs)) : null),
    h('div', { className: 'cs-x' }, h('div', null, shown ? h(MissionBody, { m, api }) : null)));
}, (a, b) => a.open === b.open && a.sel === b.sel && a.dark === b.dark && a.accent === b.accent && (a.m === b.m || (!b.open && sig(a.m) === sig(b.m))));
const QK = { question: 'ask', approval: 'stamp', conflict: 'clash' };
function QueueItem({ q, on, api, out }) {
  const ref = useRef(null), fresh = useRef(api.late()).current;
  useLE(() => { if (fresh) grow(ref.current, 600); }, []);
  useLE(() => { if (out) shrink(ref.current, 300); }, [out]);
  const p = api.p, done = a => api.resolve(q, a), mission = (p.missions || []).find(m => m.id === q.mission);
  let acts;
  if (q.kind === 'approval') acts = [['Approve', 'approve', 1], ['Deny', 'deny']];
  else if (q.kind === 'conflict') acts = [[`Keep ${q.from ? q.from.id : 'first'}`, 'a', 1], [`Keep ${q.vs ? q.vs.id : 'second'}`, 'b']];
  else acts = (q.options || ['Yes', 'No']).slice(0, 2).map((o, i) => [o, o, !i]);
  return h('div', { ref, className: 'cs-q', 'data-on': on ? '' : undefined, 'data-new': fresh ? '' : undefined },
    h('button', { className: 'cs-r cs-qr', 'data-k': 1, onClick: () => on ? p.onOpen?.('queue', q.id) : api.setQ(q.id) },
      h('span', { className: 'cs-slot' }, q.from ? h(Mark, { type: q.from.type, s: 32 }) : h(Helm, { s: 'asking', size: 32 })),
      h('span', { className: 'cs-mt' }, h('span', { className: 't' }, q.title),
        h('span', { className: 's' }, q.from ? q.from.id : 'Captain', q.vs ? ` and ${q.vs.id}` : '', mission ? `, ${mission.title}` : '')),
      q.at ? h('span', { className: 'cs-ago' }, ago(q.at)) : null),
    h('div', { className: 'cs-x' }, h('div', null, h('div', { className: 'cs-qa' },
      acts.map(([l, a, pr]) => h('button', { key: a, className: pr ? 'cs-b pr' : 'cs-b', 'data-k': 1, tabIndex: on ? 0 : -1, onClick: () => done(a) }, l))))));
}
const OUT = { merged: 'check', shipped: 'check', stopped: 'stop', failed: 'warn' };
function Hist({ x, api, sel }) {
  return h('button', { className: 'cs-r cs-hr', 'data-k': 1, 'aria-current': sel || undefined, onClick: () => api.p.onSelect?.('history', x.id) },
    h('span', { className: 'cs-slot cs-ho', 'data-o': x.outcome }, h(Ic, { i: OUT[x.outcome] || 'check', s: 16 })),
    h('span', { className: 'cs-mt' }, h('span', { className: 't' }, x.title), h('span', { className: 's' }, [x.detail || x.outcome[0].toUpperCase() + x.outcome.slice(1), x.agents ? x.agents + ' agents' : '', x.cost != null ? money(x.cost) : ''].filter(Boolean).join(', '))),
    h('span', { className: 'cs-ago' }, ago(x.at)));
}
function Elapsed({ since }) {
  const ref = useRef(null);
  useEffect(() => { if (!since) return; let last = ''; return onTick(() => { const s = dur(Date.now() - since); if (s !== last) ref.current.textContent = last = s; }); }, [since]);
  return since ? h('span', { ref, className: 'cs-el' }) : null;
}
const BUSY = { thinking: 1, planning: 1, delegating: 1, reviewing: 1, merging: 1 };

/* ---------- context and parts ---------- */
const Ctx = createContext(null);
/** The sidebar's context: its props, the headless state, the layout mode and the theme. For parts and for your own components inside Sidebar.Root. */
export function useSidebar() { const c = useContext(Ctx); if (!c) throw new Error('captain-sidebar: parts must be inside <Sidebar.Root>.'); return c; }

/** The Captain at the top: its mark at 48 px, its name, its live state and the one line of what it is doing. */
export function SidebarCaptain() {
  const { p, api, mode } = useSidebar();
  if (mode === 'sheet') return null;
  const c = p.captain || {}, s = c.state || 'idle', sel = p.selected === 'captain';
  return h('div', { className: 'cs-cap', 'data-s': s },
    h('button', { className: 'cs-r cs-hero', 'data-k': 1, 'data-cap': 1, 'aria-current': sel || undefined, onClick: () => p.onOpen?.('captain', 'captain') },
      h(Helm, { s, size: 48 }),
      h('span', { className: 'cs-hn' }, h('span', { className: 'n' }, c.name || 'Captain', h('span', { className: 'cs-sr' }, ', ')), h('span', { className: 'st' }, h('span', { key: s, className: 'cs-in' }, STATES[s] || s))),
      h(Elapsed, { since: BUSY[s] || s === 'waiting' || s === 'asking' ? c.since : 0 })),
    c.line && s !== 'asking' ? h('div', { className: 'cs-cl', 'aria-hidden': true },
      h('span', { key: s + c.line.replace(/[\d$.,]+/g, '#'), className: 'cs-line', style: { '--n': Math.min(c.line.length, 64) } }, c.line)) : null);
}

/* ---------- menus, popovers and the ⌘K palette ---------- */
function Menu({ m, close }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current, back = document.activeElement, b = () => [...el.querySelectorAll('[role^=menuitem]')];
    b()[0]?.focus();
    const key = e => {
      const l = b(), i = l.indexOf(document.activeElement);
      if (e.key === 'Escape' || e.key === 'Tab') { if (e.key === 'Escape') e.preventDefault(); e.stopPropagation(); close(); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); l[wrap(i, l.length, e.key === 'ArrowDown' ? 1 : -1)]?.focus(); }
      else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); l[e.key === 'Home' ? 0 : l.length - 1]?.focus(); }
    };
    const out = e => { if (!el.contains(e.target)) close(); };
    el.addEventListener('keydown', key); document.addEventListener('pointerdown', out, true);
    return () => {
      el.removeEventListener('keydown', key); document.removeEventListener('pointerdown', out, true);
      if (back && back.focus && (el.contains(document.activeElement) || document.activeElement === document.body)) back.focus();
    };
  }, []);
  return h('div', { ref, className: 'cs-mn', role: 'menu', 'aria-label': m.label || 'Menu', style: { left: m.x, top: m.y, bottom: m.b } },
    m.items.map((it, i) => it ? h('button', {
      key: i, role: it.on === undefined ? 'menuitem' : it.multi ? 'menuitemcheckbox' : 'menuitemradio', 'aria-checked': it.on === undefined ? undefined : !!it.on, tabIndex: -1,
      className: 'cs-mi' + (it.on ? ' on' : ''), onClick: () => { it.run(); if (!it.keep) close(); } },
      it.icon || null, h('span', null, it.label), it.sub != null ? h('span', { className: 'k' }, it.sub) : null, it.on ? h(Ic, { i: 'check', s: 14 }) : null)
      : h('hr', { key: i })));
}
const KIND_ICON = { queue: x => h(Ic, { i: QK[x.ref.kind], s: 14 }), mission: x => h(Ring, { m: x.ref, c: count(x.ref.agents) }), history: x => h(Ic, { i: OUT[x.ref.outcome] || 'check', s: 14 }), agent: x => h(Mark, { type: x.ref.type, s: 12 }) };
function Palette({ api, close, out }) {
  const [q, setQ] = useState(''), [ix, setIx] = useState(0), p = api.p, list = useRef(null), id = useId();
  const items = useMemo(() => {
    const w = q.trim();
    const found = search(p, q).map(x => ({ ...x, icon: KIND_ICON[x.kind](x),
      run: x.kind === 'queue' ? () => { api.setQ(x.id); p.onOpen?.('queue', x.id); } : x.kind === 'mission' ? () => { api.toggle(x.id, true); p.onSelect?.('mission', x.id); }
        : x.kind === 'history' ? () => p.onSelect?.('history', x.id) : () => p.onSelect?.('agent', x.id) }));
    const acts = [
      { label: 'Open the Captain', sub: '⌘J', icon: h(Helm, { size: 16 }), run: () => p.onOpen?.('captain', 'captain') },
      { label: 'Pause every swarm', icon: h(Ic, { i: 'pause', s: 14 }), run: () => p.onMissionAction?.('*', 'pause') },
      { label: 'Resume every swarm', icon: h(Ic, { i: 'play', s: 14 }), run: () => p.onMissionAction?.('*', 'resume') },
      ...['ask', 'risk', 'full'].map(a => ({ label: 'Autonomy: ' + AUTO_L[a], icon: h(Ic, { i: 'stamp', s: 14 }), run: () => p.onAutonomyChange?.(a) })),
      { label: 'Collapse the sidebar', sub: '⌘\\', icon: h(Ic, { i: 'panel', s: 14 }), run: () => api.setRail(true) },
    ];
    const wl = w.toLowerCase().split(/\s+/).filter(Boolean);
    return [...found, ...acts.filter(a => wl.every(x => a.label.toLowerCase().includes(x))).slice(0, wl.length ? 4 : 3).map(a => ({ ...a, group: 'Actions' }))];
  }, [q, p.queue, p.missions, p.history]);
  useEffect(() => setIx(0), [q]);
  useEffect(() => { list.current?.querySelector('[data-a]')?.scrollIntoView({ block: 'nearest' }); }, [ix]);
  useEffect(() => { const back = document.activeElement; return () => { if (back && back.focus && back.isConnected) back.focus(); }; }, []);
  const key = e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setIx(i => wrap(i, items.length, e.key === 'ArrowDown' ? 1 : -1)); }
    else if (e.key === 'Home' && e.ctrlKey) { e.preventDefault(); setIx(0); }
    else if (e.key === 'Enter' && items[ix]) { e.preventDefault(); items[ix].run(); close(); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
    else if (e.key === 'Tab') e.preventDefault();
  };
  const groups = []; items.forEach((it, i) => { const g = groups[groups.length - 1]; if (g && g.name === it.group) g.items.push([it, i]); else groups.push({ name: it.group, items: [[it, i]] }); });
  const lid = id + 'l', oid = i => `${id}o${i}`;
  return h('div', { className: 'cs-pal' + (out ? ' out' : ''), onPointerDown: e => { if (e.target === e.currentTarget) close(); } },
    h('div', { className: 'cs-pb', role: 'dialog', 'aria-modal': true, 'aria-label': 'Search the sidebar' },
      h('label', { className: 'cs-well cs-ps' }, h(Ic, { i: 'search', s: 18 }), h('input', {
        autoFocus: true, value: q, onChange: e => setQ(e.target.value), onKeyDown: key, placeholder: 'Search missions, agents and history',
        role: 'combobox', 'aria-label': 'Search', 'aria-expanded': true, 'aria-controls': lid, 'aria-autocomplete': 'list', 'aria-activedescendant': items[ix] ? oid(ix) : undefined, autoComplete: 'off', spellCheck: false })),
      h('div', { className: 'cs-pl', ref: list, id: lid, role: 'listbox', 'aria-label': 'Results' }, items.length ? groups.map(g => h('div', { key: g.name, role: 'group', 'aria-label': g.name },
        h('div', { className: 'cs-pg', 'aria-hidden': true }, g.name),
        g.items.map(([it, i]) => h('div', { key: i, id: oid(i), className: 'cs-pi', style: { '--i': Math.min(i, 14) }, role: 'option', 'aria-selected': i === ix, 'data-a': i === ix ? '' : undefined, onPointerMove: () => setIx(i), onClick: () => { it.run(); close(); } },
          h('span', { className: 'ic', 'aria-hidden': true }, it.icon), h('span', { className: 'l' }, it.label), it.sub ? h('span', { className: 'k' }, it.sub) : null))))
        : h('div', { className: 'cs-empty', role: 'presentation' }, `Nothing matches “${q}”.`)),
      h('div', { className: 'cs-pf', 'aria-hidden': true }, h('span', null, h('kbd', null, '↑↓'), ' move'), h('span', null, h('kbd', null, '⏎'), ' open'), h('span', null, h('kbd', null, 'esc'), ' close'))));
}

/* ---------- footer: budget and autonomy; the roster with showRoster ---------- */
/** The footer: what the swarms have spent against the cap, and how much the Captain may do without you. */
export function SidebarFooter() {
  const { p, api } = useSidebar();
  const b = p.budget || { spent: 0, cap: 0 }, pct = b.cap ? b.spent / b.cap : 0, on = p.roster || Object.keys(TYPES), au = p.autonomy || 'ask';
  const per = useMemo(() => { const o = {}; for (const m of p.missions || []) for (const a of m.agents) if (a.state !== 'done') o[a.type] = (o[a.type] || 0) + 1; return o; }, [p.missions]);
  const showBudget = !!p.budget, showAuto = p.autonomy !== undefined || !!p.onAutonomyChange;
  if (!showBudget && !showAuto && !p.showRoster && !p.simulated) return null;
  const pop = (e, label, items) => { const r = e.currentTarget.getBoundingClientRect(), R = api.root.current.getBoundingClientRect(); api.setMenu({ label, x: Math.max(8, Math.min(r.left - R.left, R.width - 228)), b: R.bottom - r.top + 6, items }); };
  return h('div', { className: 'cs-f' },
    p.showRoster ? h('div', { className: 'cs-ro' }, Object.keys(TYPES).map(t => h('button', { key: t, className: 'cs-rt' + (on.includes(t) ? '' : ' off'), 'data-tip': TYPES[t][0], 'aria-label': `${TYPES[t][0]}: ${per[t] || 0} working`, 'aria-haspopup': 'menu', 'data-k': 1,
      onClick: e => pop(e, 'Roster', Object.keys(TYPES).map(k => ({ label: TYPES[k][0], icon: h(Mark, { type: k, s: 12 }), sub: per[k] || 0, on: on.includes(k), multi: 1, keep: 0, run: () => p.onRosterChange?.(on.includes(k) ? on.filter(x => x !== k) : [...on, k]) }))) },
      h(Mark, { type: t, work: per[t] > 0, s: 16 }), h('span', { 'aria-hidden': true }, per[t] || '')))) : null,
    showBudget || showAuto ? h('div', { className: 'cs-fr' },
      showBudget ? h('button', { className: 'cs-bu', 'data-k': 1, 'aria-haspopup': 'menu', 'data-w': pct >= 1 ? 2 : pct >= .8 ? 1 : 0,
        onClick: e => pop(e, 'Budget', [10, 25, 50, 100, 250].map(v => ({ label: `Stop at $${v}`, on: b.cap === v, run: () => p.onBudgetChange?.(v) }))) },
        h('span', { className: 'cs-bt' }, h('span', { className: 'cs-sr' }, 'Spent '), h('b', null, money(b.spent)), h('span', null, b.cap ? ` of $${b.cap}` : ''), h('span', { className: 'cs-bw' }, pct >= 1 ? 'Swarms paused at the cap' : pct >= .8 ? `${Math.round(pct * 100)}%` : '')),
        h('span', { className: 'cs-tr', 'aria-hidden': true }, h('i', { style: { transform: `scaleX(${Math.min(1, pct)})` } }))) : h('span', { style: { flex: 1 } }),
      showAuto ? h('button', { className: 'cs-ab', 'data-k': 1, 'aria-haspopup': 'menu', 'aria-label': `Autonomy: ${AUTO_L[au]}`, onClick: e => pop(e, 'Autonomy', ['ask', 'risk', 'full'].map(a => ({ label: AUTO_L[a], on: au === a, run: () => p.onAutonomyChange?.(a) }))) }, AUTO[au], h(Ic, { i: 'chev', s: 12 })) : null) : null,
    p.simulated ? h('div', { className: 'cs-sim' }, 'Simulated, no agents are running') : null);
}

/** The top bar: the workspace switcher, search and collapse. */
export function SidebarHeader() {
  const { p, api, mode } = useSidebar();
  if (mode === 'sheet') return null;
  const ws = p.workspace;
  return h('div', { className: 'cs-hd' },
    h('button', { className: 'cs-ws', 'data-k': 1, 'aria-haspopup': p.workspaces ? 'menu' : undefined, 'aria-label': `Workspace: ${ws?.name || 'Workspace'}`, onClick: e => { if (!p.workspaces) return; const r = e.currentTarget.getBoundingClientRect(), R = api.root.current.getBoundingClientRect(); api.setMenu({ label: 'Workspaces', x: r.left - R.left, y: r.bottom - R.top + 4, items: p.workspaces.map(w => ({ label: w.name, on: w.name === ws?.name, run: () => p.onWorkspace?.(w) })) }); } },
      h('span', { className: 'cs-wm', style: { background: ws?.color || '#C7F33A' } }), h('span', { className: 'n' }, ws?.name || 'Workspace'), p.workspaces ? h(Ic, { i: 'updown', s: 14 }) : null),
    h('button', { className: 'cs-ib', 'data-tip': 'Search ⌘K', 'aria-label': 'Search', 'aria-keyshortcuts': 'Meta+K', onClick: api.openPal }, h(Ic, { i: 'search' })),
    h('button', { className: 'cs-ib', 'data-tip': 'Collapse ⌘\\', 'aria-label': 'Collapse the sidebar', 'aria-keyshortcuts': 'Meta+\\', onClick: () => api.setRail(true) }, h(Ic, { i: 'panel' })));
}

/** The scrolling middle. Put Queue, Missions and History (or your own sections) inside. */
export function SidebarContent({ children }) {
  return h('div', { className: 'cs-sc' }, children ?? h(Fragment, null, h(SidebarQueue), h(SidebarMissions), h(SidebarHistory)));
}
/** A titled section, for your own content in the sidebar's rhythm. */
export function SidebarSection({ title, count: n, children }) {
  const id = useId();
  return h('section', { className: 'cs-sec', 'aria-labelledby': id }, h('h2', { className: 'cs-h', id }, title, n ? h('b', null, num(n)) : null), children);
}
/** What needs you: questions, approvals and conflicts, newest first, with their answers inline. */
export function SidebarQueue({ limit = 4 }) {
  const { p, api, st } = useSidebar(), queue = p.queue || [];
  if (!queue.length) return null;
  return h(SidebarSection, { title: 'Needs you', count: queue.length },
    (st.queueAll ? queue : queue.slice(0, limit)).map(q => h(QueueItem, { key: q.id, q, on: q.id === st.activeQueue, api, out: st.leaving[q.id] })),
    queue.length > limit ? h('button', { className: 'cs-r cs-more', 'data-k': 1, 'aria-expanded': st.queueAll, onClick: () => st.setQueueAll(v => !v) }, st.queueAll ? 'Show fewer' : `Show ${queue.length - limit} more`) : null);
}
/** The missions, each with its swarm; open one to see its agents. */
export function SidebarMissions() {
  const { p, api, st, dark, accent } = useSidebar(), missions = p.missions || [];
  return h(SidebarSection, { title: 'Missions', count: missions.length },
    missions.length ? missions.map(m => h(MissionRow, { key: m.id, m, open: st.open.has(m.id), sel: p.selected === m.id, api, dark, accent })) : h('div', { className: 'cs-empty' }, p.emptyText || 'No missions yet. Tell the Captain what you need.'));
}
/** Finished missions, folded by default. */
export function SidebarHistory({ limit = 6 }) {
  const { p, api, st } = useSidebar(), history = p.history || [], id = useId();
  if (!history.length) return null;
  return h('section', { className: 'cs-sec', 'aria-labelledby': id },
    h('h2', { className: 'cs-hh', id }, h('button', { className: 'cs-h cs-hb', 'data-k': 1, 'aria-expanded': st.historyOpen, onClick: () => st.setHistoryOpen(v => !v) }, 'History', h('b', null, num(history.length)), h(Ic, { i: 'chev', s: 14 }))),
    st.historyOpen ? h(Fragment, null, history.slice(0, limit).map(x => h(Hist, { key: x.id, x, api, sel: p.selected === x.id })),
      history.length > limit ? h('button', { className: 'cs-r cs-more', 'data-k': 1, onClick: api.openPal }, `Search all ${history.length}`, h('kbd', null, '⌘K')) : null) : null);
}
/** The collapsed rail: the Captain and every mission in 64 px. */
export function SidebarRail() {
  const { p, api } = useSidebar(), missions = p.missions || [], captain = p.captain || {}, ws = p.workspace, needs = (p.queue || []).length, shown = missions.slice(0, 9);
  const said = (STATES[captain.state] || 'Idle').toLowerCase();
  return h('div', { className: 'cs-rail' },
    h('span', { className: 'cs-wm', style: { background: ws?.color || '#C7F33A', margin: '4px 0 8px' }, title: ws?.name, 'aria-hidden': true }),
    h('button', { className: 'cs-ib', 'data-tip': 'Expand ⌘\\', 'aria-label': 'Expand the sidebar', 'aria-keyshortcuts': 'Meta+\\', onClick: () => api.setRail(false) }, h(Ic, { i: 'panel' })),
    h('button', { className: 'cs-ib cs-rc', 'data-k': 1, 'data-cap': 1, 'data-tip': `Captain, ${said}`, 'aria-label': `${captain.name || 'Captain'}, ${said}`, onClick: () => p.onOpen?.('captain', 'captain') }, h(Helm, { s: captain.state || 'idle', size: 32 })),
    needs ? h('button', { className: 'cs-ib cs-rq', 'data-k': 1, 'data-tip': `${needs} need${needs > 1 ? '' : 's'} you`, 'aria-label': `${needs} need${needs > 1 ? '' : 's'} you`, onClick: () => api.setRail(false) }, h(Ic, { i: 'ask', s: 18 }), h('b', { 'aria-hidden': true }, num(needs))) : null,
    h('span', { className: 'cs-rs' }),
    shown.map(m => h('button', { key: m.id, className: 'cs-ib', 'data-k': 1, 'data-tip': m.title, 'aria-label': `${m.title}, ${summarize(m).text}`, onClick: () => { api.setRail(false); api.toggle(m.id, true); } }, h(Ring, { m, c: count(m.agents), s: 18 }))),
    missions.length > 9 ? h('span', { className: 'cs-rn' }, '+' + (missions.length - 9)) : null,
    h('span', { style: { flex: 1 } }),
    h('button', { className: 'cs-ib', 'data-tip': 'Search ⌘K', 'aria-label': 'Search', onClick: api.openPal }, h(Ic, { i: 'search' })),
    p.budget ? h('span', { className: 'cs-rb', 'data-w': p.budget.spent >= p.budget.cap * .8 ? 1 : 0, 'aria-label': `Spent ${money(p.budget.spent)}` }, '$' + Math.round(p.budget.spent)) : null);
}

/**
 * The root. With no children it renders the whole sidebar; give it children (the Sidebar parts, or your own) to compose it.
 * Collapsed, it always renders the rail; on phones it wraps the children in a bottom sheet.
 */
export function SidebarRoot(props) {
  const { missions = [], theme = 'light', layout = 'auto', density = 'regular', accent = '#2F5BFF', glass = .6, width = 296, contained, injectStyles = true } = props;
  const root = useRef(null), api = useRef({}).current, born = useRef(0);
  const st = useCaptainSidebar(props);
  const sys = useMedia('(prefers-color-scheme: dark)'), phone = useMedia('(max-width: 640px)');
  const dark = theme === 'dark' || (theme === 'auto' && sys);
  const [menu, setMenu] = useState(null), [pal, setPal] = useState(0);
  useEffect(() => { if (st.searchOpen) setPal(1); else setPal(v => (v ? 2 : 0)); }, [st.searchOpen]);
  useEffect(() => { if (pal !== 2) return; const t = setTimeout(() => setPal(v => (v === 2 ? 0 : v)), st.reduced ? 0 : 170); return () => clearTimeout(t); }, [pal]);
  useEffect(() => { born.current = performance.now(); }, []);
  const mode = layout === 'sheet' || (layout === 'auto' && phone && !contained) ? 'sheet' : st.collapsed ? 'rail' : 'panel';
  const { log } = useAnnouncer(props, { enabled: props.announce !== false });
  st.focusCaptain.current = () => root.current?.querySelector('[data-cap]')?.focus();
  Object.assign(api, {
    p: props, st, root, setQ: st.setActiveQueue, setMenu, late: () => born.current > 0 && performance.now() - born.current > 500, rh: { compact: 24, regular: 28, comfy: 32 }[density] || 28,
    setRail: st.setCollapsed, toggle: st.toggle, resolve: st.resolve, openPal: () => st.setSearchOpen(true), closePal: () => st.setSearchOpen(false),
    menu: (m, x, y) => {
      const R = root.current.getBoundingClientRect(), act = a => props.onMissionAction?.(m.id, a), can = actionsOf(props);
      setMenu({ label: m.title, x: Math.min(x - R.left, R.width - 220), y: Math.min(y - R.top, R.height - 200), items: [
        { label: 'Open', icon: h(Ic, { i: 'chev', s: 14 }), run: () => props.onOpen?.('mission', m.id) },
        can.pause && { label: m.paused ? 'Resume the swarm' : 'Pause the swarm', icon: h(Ic, { i: m.paused ? 'play' : 'pause', s: 14 }), run: () => act(m.paused ? 'resume' : 'pause') },
        can.add && { label: 'Add agents', icon: h(Ic, { i: 'plus', s: 14 }), sub: m.agents.length, run: () => act('add') },
        can.stop && null, can.stop && { label: 'Stop the mission', icon: h(Ic, { i: 'stop', s: 14 }), run: () => act('stop') }].filter(x => x !== false) });
    },
  });
  useLE(() => { if (injectStyles) ensureStyles(); }, [injectStyles]);
  const nav = e => rovingKeyDown(e, root.current, {
    onToggle: (id, v) => st.toggle(id, v),
    onMenu: (id, t) => { const r = t.getBoundingClientRect(), m = missions.find(x => x.id === id); if (m) api.menu(m, r.left + 40, r.bottom); },
    onEscape: t => { setMenu(null); t.blur(); },
  });
  const ctx = { p: props, api, st, mode, dark, accent };
  const kids = props.children ?? h(Fragment, null, h(SidebarHeader), h(SidebarCaptain), h(SidebarContent), h(SidebarFooter));
  const inner = mode === 'rail' ? h(SidebarRail) : mode === 'sheet' ? h(Sheet, { captain: props.captain || {}, needs: (props.queue || []).length, budget: props.budget, api, search: api.openPal }, kids) : kids;
  return h(Ctx.Provider, { value: ctx }, h('div', {
    ref: root, className: 'cs' + (props.className ? ' ' + props.className : ''), dir: props.dir, 'data-theme': theme === 'inherit' ? undefined : dark ? 'dark' : 'light', 'data-density': density, 'data-layout': mode, 'data-contained': contained ? '' : undefined, 'data-glass': glass > 0 ? '' : undefined,
    style: { '--captain-accent': accent, '--captain-glass': glass, '--captain-sidebar-width': width + 'px', ...props.style }, onKeyDown: nav,
  },
    mode === 'sheet' ? inner : h('nav', { className: 'cs-p', 'aria-label': props.label || 'Captain', 'data-rail': mode === 'rail' ? '' : undefined }, h('div', { key: mode, className: 'cs-in cs-fill' }, inner)),
    h('div', { className: 'cs-sr', role: 'log', 'aria-live': 'polite', 'aria-relevant': 'additions' }, log.map(x => h('p', { key: x.id }, x.text))),
    menu ? h(Menu, { m: menu, close: () => setMenu(null) }) : null,
    pal ? h(Palette, { api, close: api.closePal, out: pal === 2 }) : null));
}
/** The whole sidebar in one component: Sidebar.Root with the default parts. */
export function CaptainSidebar(props) { return h(SidebarRoot, props); }
/** The parts, to compose your own sidebar: <Sidebar.Root><Sidebar.Captain /><Sidebar.Content>…</Sidebar.Content><Sidebar.Footer /></Sidebar.Root>. */
export const Sidebar = { Root: SidebarRoot, Header: SidebarHeader, Captain: SidebarCaptain, Content: SidebarContent, Section: SidebarSection, Queue: SidebarQueue, Missions: SidebarMissions, History: SidebarHistory, Footer: SidebarFooter, Rail: SidebarRail };
/** Puts the tokens (only if the app has not loaded them) and the sidebar's CSS in <head>, once. Root calls it unless injectStyles is false. */
export function ensureStyles(doc = DOM ? document : null) {
  if (!doc || doc.getElementById('cs-css')) return;
  if (!getComputedStyle(doc.documentElement).getPropertyValue('--captain-ink').trim()) { const t = doc.createElement('style'); t.id = 'captain-tokens'; t.textContent = TOKENS; doc.head.prepend(t); }
  const s = doc.createElement('style'); s.id = 'cs-css'; s.textContent = CSS; doc.head.appendChild(s);
}

/* ---------- phones: a bottom sheet that follows the finger ---------- */
function Sheet({ captain, needs, budget, api, search, children }) {
  const el = useRef(null), d = useRef(null), first = useRef(true), [snap, setSnap] = useState(0), PEEK = 70;
  const pos = s => { const H = el.current.offsetHeight; return [H - PEEK, H * .42, 0][s]; };
  const put = (y, anim) => { const s = el.current; s.classList.toggle('cs-drag', !anim); s.style.transform = `translateY(${y}px)`; };
  useLE(() => { put(pos(snap), !first.current); first.current = false; const ro = new ResizeObserver(() => put(pos(snap), false)); ro.observe(el.current); return () => ro.disconnect(); }, [snap]);
  const down = e => { if (e.button) return; d.current = { y: e.clientY, t: pos(snap), v: 0, ly: e.clientY, lt: e.timeStamp, moved: 0 }; e.currentTarget.setPointerCapture(e.pointerId); };
  const move = e => {
    const g = d.current; if (!g) return;
    const dy = e.clientY - g.y, max = pos(0); let y = g.t + dy;
    if (y < 0) y = y / 3; if (y > max) y = max + (y - max) / 3;
    g.v = (e.clientY - g.ly) / Math.max(1, e.timeStamp - g.lt); g.ly = e.clientY; g.lt = e.timeStamp; g.moved = Math.max(g.moved, Math.abs(dy));
    if (g.moved > 3) put(y, false);
  };
  const up = e => {
    const g = d.current; d.current = null; if (!g) return;
    if (g.moved <= 3) return setSnap(s => (s ? 0 : 1));
    const y = g.t + (e.clientY - g.y) + g.v * 220, pts = [0, 1, 2].map(pos);
    const best = pts.reduce((b, p, i) => (Math.abs(p - y) < Math.abs(pts[b] - y) ? i : b), 0);
    put(pos(best), true); setSnap(best);
  };
  const b = budget || {};
  return h(Fragment, null,
    h('div', { className: 'cs-dim', 'data-on': snap ? '' : undefined, onClick: () => setSnap(0) }),
    h('div', { ref: el, className: 'cs-sh', role: 'dialog', 'aria-label': 'Captain' },
      h('div', { className: 'cs-peek', onPointerDown: down, onPointerMove: move, onPointerUp: up, onPointerCancel: up },
        h('span', { className: 'cs-grab' }),
        h('div', { className: 'cs-pr' }, h(Helm, { s: captain.state || 'idle', size: 32 }),
          h('span', { className: 'cs-mt' }, h('span', { className: 't' }, h('span', { key: captain.state, className: 'cs-in' }, STATES[captain.state] || 'Idle')), h('span', { className: 's' }, captain.line || '')),
          needs ? h('span', { className: 'cs-pn' }, h(Ic, { i: 'ask', s: 14 }), num(needs)) : null, h('span', { className: 'cs-pc' }, money(b.spent)),
          h('button', { className: 'cs-ib', 'aria-label': 'Search', onPointerDown: e => e.stopPropagation(), onClick: search }, h(Ic, { i: 'search' })))),
      h('div', { className: 'cs-sb' }, children)));
}

/* ---------- styles ---------- */
const GRAIN = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;
// The shared Captain tokens (github.com/jawadjalal/composer, TOKENS.md 1.0), injected only when the app has not loaded them
export const TOKENS = `/* Captain tokens 1.0, MIT. One set of CSS variables for the composer, the Captain sidebar and the transcript.
   The spec is TOKENS.md. Light is the default; dark applies under .dark or [data-theme="dark"] on any ancestor,
   and [data-theme="system"] follows the OS. Every selector is wrapped in :where(), so any app rule overrides it. */

@property --captain-glass { syntax: "<number>"; inherits: true; initial-value: .6; }
@property --captain-depth { syntax: "<number>"; inherits: true; initial-value: .6; }

:where(:root, .light, [data-theme="light"]) {
  /* colour: grounds and ink */
  --captain-ground: #F6F7F9;
  --captain-surface: #FFFFFF;
  --captain-band: #F3F4F6;
  --captain-ink: #111214;
  --captain-ink-2: #4F535B;
  --captain-ink-3: #6B7079;
  --captain-rim: rgba(17, 18, 20, .10);
  --captain-rim-strong: rgba(17, 18, 20, .18);
  --captain-rim-soft: rgba(17, 18, 20, .06);
  --captain-hover: rgba(17, 18, 20, .05);
  --captain-press: rgba(17, 18, 20, .085);
  --captain-scrim: rgba(17, 18, 20, .32);

  /* colour: actions and state */
  --captain-accent: #2E5BFF;
  --captain-accent-ink: color-mix(in srgb, var(--captain-accent) 84%, #000);
  --captain-accent-tint: color-mix(in srgb, var(--captain-accent) 12%, transparent);
  --captain-primary: #111214;
  --captain-primary-ink: #FFFFFF;
  --captain-danger: #C4321F;
  --captain-success: #1A7A43;
  --captain-warning: #985800;

  /* colour: agent types (marks, lanes, cells) */
  --captain-type-captain: #111214;
  --captain-type-build: #0E7C86;
  --captain-type-design: #C2410C;
  --captain-type-tests: #1E8A4C;
  --captain-type-review: #2E5BFF;
  --captain-type-research: #6B4BD6;
  --captain-type-security: #A63A9C;
  --captain-type-docs: #8A6A12;
  --captain-type-ship: #C98A0B;

  /* material: glass and depth are 0..1 dials; the rest derive from them */
  --captain-glass: .6;
  --captain-depth: .6;
  --captain-sink: rgba(17, 18, 20, calc(.018 + .03 * var(--captain-depth)));
  --captain-sink-shadow: inset 0 1px 2px rgba(17, 18, 20, calc(.11 * var(--captain-depth))), 0 1px 0 rgba(255, 255, 255, calc(.95 * var(--captain-depth)));
  --captain-raise: 0 1px 2px rgba(17, 18, 20, .08), 0 0 0 1px rgba(17, 18, 20, .06);
  --captain-highlight: rgba(255, 255, 255, .95);
  --captain-shadow: 0 1px 1.5px rgba(17, 18, 20, .07), 0 16px 36px rgba(17, 18, 20, .11);
  --captain-shadow-menu: 0 1px 2px rgba(17, 18, 20, .07), 0 14px 36px rgba(17, 18, 20, .14);
  --captain-blur: calc(var(--captain-glass) * 24px);

  color-scheme: light;
}

:where(.dark, [data-theme="dark"]) {
  --captain-ground: #0E0F11;
  --captain-surface: #24252B;
  --captain-band: #1B1C20;
  --captain-ink: #ECEDEF;
  --captain-ink-2: #B0B4BC;
  --captain-ink-3: #8F939C;
  --captain-rim: rgba(255, 255, 255, .13);
  --captain-rim-strong: rgba(255, 255, 255, .2);
  --captain-rim-soft: rgba(255, 255, 255, .055);
  --captain-hover: rgba(255, 255, 255, .06);
  --captain-press: rgba(255, 255, 255, .10);
  --captain-scrim: rgba(0, 0, 0, .55);
  --captain-accent-ink: color-mix(in srgb, var(--captain-accent) 42%, #fff);
  --captain-accent-tint: color-mix(in srgb, var(--captain-accent) 24%, transparent);
  --captain-primary: #ECEDEF;
  --captain-primary-ink: #111214;
  --captain-danger: #FF8A75;
  --captain-success: #3DBB6E;
  --captain-warning: #E0A040;
  --captain-type-captain: #ECEDEF;
  --captain-sink: rgba(0, 0, 0, calc(.10 + .22 * var(--captain-depth)));
  --captain-sink-shadow: inset 0 1px 2px rgba(0, 0, 0, calc(.55 * var(--captain-depth))), 0 1px 0 rgba(255, 255, 255, calc(.07 * var(--captain-depth)));
  --captain-raise: 0 1px 2px rgba(0, 0, 0, .4), inset 0 1px 0 rgba(255, 255, 255, .06), 0 0 0 1px rgba(255, 255, 255, .06);
  --captain-highlight: rgba(255, 255, 255, .16);
  --captain-shadow: 0 1px 1px rgba(0, 0, 0, .45), 0 14px 34px rgba(0, 0, 0, .5);
  --captain-shadow-menu: 0 1px 2px rgba(0, 0, 0, .45), 0 16px 40px rgba(0, 0, 0, .55);
  color-scheme: dark;
}

@media (prefers-color-scheme: dark) {
  :where([data-theme="system"]) {
    --captain-ground: #0E0F11;
    --captain-surface: #24252B;
    --captain-band: #1B1C20;
    --captain-ink: #ECEDEF;
    --captain-ink-2: #B0B4BC;
    --captain-ink-3: #8F939C;
    --captain-rim: rgba(255, 255, 255, .13);
    --captain-rim-strong: rgba(255, 255, 255, .2);
    --captain-rim-soft: rgba(255, 255, 255, .055);
    --captain-hover: rgba(255, 255, 255, .06);
    --captain-press: rgba(255, 255, 255, .10);
    --captain-scrim: rgba(0, 0, 0, .55);
    --captain-accent-ink: color-mix(in srgb, var(--captain-accent) 42%, #fff);
    --captain-accent-tint: color-mix(in srgb, var(--captain-accent) 24%, transparent);
    --captain-primary: #ECEDEF;
    --captain-primary-ink: #111214;
    --captain-danger: #FF8A75;
    --captain-success: #3DBB6E;
    --captain-warning: #E0A040;
    --captain-type-captain: #ECEDEF;
    --captain-sink: rgba(0, 0, 0, calc(.10 + .22 * var(--captain-depth)));
    --captain-sink-shadow: inset 0 1px 2px rgba(0, 0, 0, calc(.55 * var(--captain-depth))), 0 1px 0 rgba(255, 255, 255, calc(.07 * var(--captain-depth)));
    --captain-raise: 0 1px 2px rgba(0, 0, 0, .4), inset 0 1px 0 rgba(255, 255, 255, .06), 0 0 0 1px rgba(255, 255, 255, .06);
    --captain-highlight: rgba(255, 255, 255, .16);
    --captain-shadow: 0 1px 1px rgba(0, 0, 0, .45), 0 14px 34px rgba(0, 0, 0, .5);
    --captain-shadow-menu: 0 1px 2px rgba(0, 0, 0, .45), 0 16px 40px rgba(0, 0, 0, .55);
    color-scheme: dark;
  }
}

/* theme-independent: type, space, radius, size, motion, layers */
:where(:root) {
  --captain-font: "Instrument Sans", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
  --captain-font-mono: ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, monospace;
  --captain-text-xs: 12px;
  --captain-text-sm: 13px;
  --captain-text-md: 14px;
  --captain-text-lg: 15px;
  --captain-text-xl: 17px;
  --captain-leading: 1.45;
  --captain-leading-tight: 1.25;
  --captain-weight: 400;
  --captain-weight-strong: 500;
  --captain-tracking: .003em;

  --captain-space-1: 4px;
  --captain-space-2: 8px;
  --captain-space-3: 12px;
  --captain-space-4: 16px;
  --captain-space-5: 24px;
  --captain-space-6: 32px;

  --captain-radius: 12px;
  --captain-radius-inner: max(3px, calc(var(--captain-radius) - 4px));
  --captain-radius-chip: max(2px, calc(var(--captain-radius) - 7px));
  --captain-radius-menu: max(4px, calc(var(--captain-radius) - 1px));

  --captain-control: 30px;
  --captain-control-touch: 44px;

  --captain-ease: cubic-bezier(.2, .7, .2, 1);
  --captain-ease-spring: cubic-bezier(.3, 1.4, .5, 1);
  --captain-spring: linear(0, .009 1%, .035 2.1%, .141 4.6%, .281 7.1%, .438 10%, .592 13.2%, .723 16.6%, .83 20.4%, .907 24.5%, .959 28.9%, .99 33.6%, 1.006 38.7%, 1.012 44.5%, 1.01 51.7%, 1.003 62%, 1);
  --captain-duration-fast: 120ms;
  --captain-duration: 200ms;
  --captain-duration-slow: 320ms;

  --captain-z-menu: 1000;
  --captain-z-sheet: 1100;
}

@media (prefers-reduced-motion: reduce) {
  :where(:root) {
    --captain-duration-fast: 0ms;
    --captain-duration: 0ms;
    --captain-duration-slow: 0ms;
    --captain-spring: linear(0, 1);
    --captain-ease-spring: linear;
  }
}
`;
// colour tokens are registered, so a theme change crossfades instead of cutting
const TV = ['ground', 'surface', 'band', 'ink', 'ink-2', 'ink-3', 'rim', 'rim-strong', 'rim-soft', 'hover', 'press', 'primary', 'primary-ink', 'success', 'warning', 'danger'].map(v => '--captain-' + v);
/* Type: three sizes (17 the Captain, 14 names and body, 12 meta) and two weights (400, 500). Space: a 4 px grid. */
export const CSS = `
${TV.map(v => `@property ${v}{syntax:'<color>';inherits:true;initial-value:transparent}`).join('')}
:where(.cs){--captain-blur:calc(var(--captain-glass) * 24px);--captain-radius-inner:max(3px,calc(var(--captain-radius) - 4px));--captain-radius-chip:max(2px,calc(var(--captain-radius) - 7px));--captain-radius-menu:max(4px,calc(var(--captain-radius) - 1px));
--captain-sink:rgba(17,18,20,calc(.018 + .03 * var(--captain-depth)));--captain-sink-shadow:inset 0 1px 2px rgba(17,18,20,calc(.11 * var(--captain-depth))),0 1px 0 rgba(255,255,255,calc(.95 * var(--captain-depth)));
--captain-accent-ink:color-mix(in srgb,var(--captain-accent) 84%,#000);--captain-accent-tint:color-mix(in srgb,var(--captain-accent) 12%,transparent)}
:where(.cs[data-theme=dark],.dark .cs:not([data-theme]),[data-theme=dark] .cs:not([data-theme])){--captain-sink:rgba(0,0,0,calc(.10 + .22 * var(--captain-depth)));--captain-sink-shadow:inset 0 1px 2px rgba(0,0,0,calc(.55 * var(--captain-depth))),0 1px 0 rgba(255,255,255,calc(.07 * var(--captain-depth)));--captain-accent-ink:color-mix(in srgb,var(--captain-accent) 42%,#fff);--captain-accent-tint:color-mix(in srgb,var(--captain-accent) 24%,transparent)}
.cs{--rh:48px;--slot:32px;--pad:12px;--spr:${SPRING};--bnc:${BOUNCE};
font:var(--captain-weight) var(--captain-text-md)/20px var(--captain-font);letter-spacing:-.003em;color:var(--captain-ink);-webkit-font-smoothing:antialiased;font-variant-numeric:tabular-nums;position:relative;height:100%;box-sizing:border-box;
transition:${TV.map(v => v + ' .55s cubic-bezier(.3,.8,.2,1)').join(',')}}
.cs[data-density=compact]{--rh:40px;--slot:28px}.cs[data-density=comfy]{--rh:56px}
:where(.cs) *,:where(.cs) *::before,:where(.cs) *::after{box-sizing:border-box}
:where(.cs) :where(button,input){font:inherit;color:inherit;letter-spacing:inherit;background:none;border:0;padding:0;margin:0;outline:none;text-align:left;cursor:pointer;-webkit-tap-highlight-color:transparent}
:where(.cs) svg{flex:none;fill:currentColor}
.cs kbd{font:inherit;font-size:var(--captain-text-xs);color:var(--captain-ink-3)}
/* the panel */
.cs-p{position:relative;height:100%;width:var(--captain-sidebar-width,296px);border-radius:var(--captain-radius);overflow:hidden;background:color-mix(in srgb,var(--captain-band) calc(100% - var(--captain-glass) * 38%),transparent);box-shadow:var(--captain-shadow),inset 0 1px 0 var(--captain-highlight);transition:width .56s var(--spr)}
.cs[data-glass] :is(.cs-p,.cs-sh){-webkit-backdrop-filter:blur(var(--captain-blur)) saturate(1.6);backdrop-filter:blur(var(--captain-blur)) saturate(1.6)}
@media (prefers-reduced-transparency:reduce){.cs[data-glass] :is(.cs-p,.cs-sh){-webkit-backdrop-filter:none;backdrop-filter:none;background:var(--captain-band)}}
.cs-p::before,.cs-sh::before{content:'';position:absolute;inset:0;pointer-events:none;background:${GRAIN};opacity:calc(.03 + var(--captain-glass) * .05);mix-blend-mode:overlay;border-radius:inherit}
.cs-p[data-rail]{width:64px;overflow:visible}
.cs-fill{position:relative;height:100%;width:var(--captain-sidebar-width,296px);min-width:var(--captain-sidebar-width,296px);display:flex;flex-direction:column}
.cs-p[data-rail] .cs-fill{width:64px;min-width:0}
.cs-in{animation:cs-in .42s var(--spr) backwards}
@keyframes cs-in{from{opacity:0;transform:translateY(3px)}}
/* header: the workspace, search, collapse */
.cs-hd{display:flex;align-items:center;gap:4px;height:56px;padding:12px 12px 0}
.cs-ws{display:flex;align-items:center;gap:8px;flex:1;min-width:0;height:32px;padding:0 8px;border-radius:var(--captain-radius-chip);transition:background var(--captain-duration-fast)}
.cs-ws:hover,.cs-ws:focus-visible{background:var(--captain-hover)}
.cs-ws .n{font-weight:var(--captain-weight-strong);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cs-ws .cs-i{color:var(--captain-ink-3)}
.cs-wm{width:20px;height:20px;border-radius:6px;flex:none;box-shadow:inset 0 0 0 1px rgba(0,0,0,.1),inset 0 1px 0 rgba(255,255,255,.35)}
.cs-ib{position:relative;display:grid;place-items:center;width:32px;height:32px;border-radius:var(--captain-radius-chip);color:var(--captain-ink-2);transition:background var(--captain-duration-fast),color var(--captain-duration-fast),transform .5s var(--bnc)}
.cs-ib:hover,.cs-ib:focus-visible{background:var(--captain-hover);color:var(--captain-ink)}
:is(.cs-ib,.cs-b,.cs-t,.cs-rt,.cs-mi,.cs-pi):active{transform:scale(.94);transition-duration:.12s,.12s,.07s}.cs-r:active{transform:scale(.985);transition-duration:.12s,.07s}
[data-tip]:hover::after{content:attr(data-tip);position:absolute;z-index:var(--captain-z-menu);pointer-events:none;white-space:nowrap;padding:4px 8px;border-radius:var(--captain-radius-chip);background:var(--captain-primary);color:var(--captain-primary-ink);font-size:var(--captain-text-xs);line-height:16px;font-weight:var(--captain-weight-strong);animation:cs-tip .32s .28s var(--spr) both}
.cs-hd [data-tip]:hover::after{top:calc(100% + 4px);inset-inline-end:0}
.cs-rail [data-tip]:hover::after{inset-inline-start:calc(100% + 8px);top:50%;transform:translateY(-50%);animation-name:cs-tipx}
.cs-ro [data-tip]:hover::after{left:50%;bottom:calc(100% + 4px);transform:translateX(-50%)}
@keyframes cs-tip{from{opacity:0;translate:0 3px}}@keyframes cs-tipx{from{opacity:0;translate:-4px 0}}@keyframes cs-fade{from{opacity:0}}
/* rows: one height, one left edge, a 32 px slot first */
.cs-r{position:relative;display:flex;align-items:center;gap:12px;width:100%;min-height:var(--rh);padding:6px 8px;border-radius:var(--captain-radius-inner);transition:background var(--captain-duration-fast),transform .45s var(--bnc)}
.cs-r:hover,.cs-r:focus-visible,.cs-r[aria-current]{background:var(--captain-hover)}
.cs-slot{display:grid;place-items:center;width:var(--slot);height:var(--slot);flex:none}
.cs-mt{display:flex;flex-direction:column;flex:1;min-width:0}
.cs-mt>*,.cs-line,.cs-ag .w{white-space:nowrap;overflow:hidden;text-overflow:clip;-webkit-mask-image:linear-gradient(var(--cs-fade,90deg),#000 calc(100% - 24px),transparent);mask-image:linear-gradient(var(--cs-fade,90deg),#000 calc(100% - 24px),transparent)}.cs:dir(rtl){--cs-fade:270deg;--cs-x:-1}.cs-qr .t{-webkit-mask-image:none;mask-image:none}
.cs-mt .t{font-weight:var(--captain-weight-strong)}
.cs-mt .s{font-size:var(--captain-text-xs);line-height:16px;color:var(--captain-ink-3)}
.cs-mt .s em{font-style:normal;color:var(--captain-accent-ink);font-weight:var(--captain-weight-strong)}.cs-mt .s i{font-style:normal;color:var(--captain-danger)}
.cs-ago{align-self:flex-start;font-size:var(--captain-text-xs);color:var(--captain-ink-3);line-height:20px}
.cs-pill{min-width:20px;height:20px;padding:0 6px;border-radius:10px;background:var(--captain-accent);color:#fff;font-size:var(--captain-text-xs);line-height:20px;font-weight:var(--captain-weight-strong);text-align:center}
/* the Captain: the hero of the sidebar */
.cs-cap{padding:8px 12px 4px}
.cs-hero{gap:12px;padding:8px;min-height:64px}.cs-hero[aria-current]:not(:hover):not(:focus-visible){background:none}.cs-qr{align-items:flex-start}.cs-qr .cs-slot{margin-top:2px}
.cs-hero .cs-helm{flex:none}
.cs-hn{display:flex;flex-direction:column;flex:1;min-width:0}
.cs-hn .n{font-size:var(--captain-text-xl);line-height:24px;font-weight:var(--captain-weight-strong);letter-spacing:-.012em}
.cs-hn .st{color:var(--captain-ink-2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cs-cap[data-s=asking] .cs-hn .st{color:var(--captain-accent-ink)}
.cs-el{align-self:flex-start;margin-top:4px;font-size:var(--captain-text-xs);color:var(--captain-ink-3)}
.cs-cl{padding-block:0 4px;padding-inline:68px 8px;color:var(--captain-ink-3);font-size:var(--captain-text-xs);line-height:16px}.cs-well{display:block;margin:4px 0 0;padding:8px 12px;border-radius:var(--captain-radius-inner);background:var(--captain-sink);box-shadow:var(--captain-sink-shadow);color:var(--captain-ink-2);cursor:pointer}
.cs-line{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;animation:cs-type calc(var(--n) * 20ms) steps(var(--n)) both}
@keyframes cs-type{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}
.cs-helm{display:block;flex:none;overflow:visible}.cs .cs-helm{color:var(--captain-type-captain,var(--captain-ink))}.cs-helm .c,.cs-helm .k{fill:currentColor;transition:fill .35s}
.cs-helm[data-s=asking] :is(.c,.k0){fill:var(--captain-accent,#2E5BFF)}.cs-helm[data-s=done] .c{fill:var(--captain-success,#1A7A43)}.cs-helm[data-s=offline] .c{fill:none;stroke:currentColor;stroke-width:1.5;opacity:.5}.cs-helm[data-s=paused] .c{opacity:.6}
/* the list */
.cs-sc{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;padding:0 12px 12px;scrollbar-width:none}
.cs-sc::-webkit-scrollbar{display:none}
.cs-sec{margin-top:16px;animation:cs-in .5s var(--spr) backwards}.cs-sec:nth-child(2){animation-delay:50ms}.cs-sec:nth-child(3){animation-delay:100ms}
.cs-h{display:flex;align-items:center;gap:6px;width:100%;height:32px;padding:0 8px;color:var(--captain-ink-2);font-size:var(--captain-text-md);font-weight:var(--captain-weight-strong)}.cs-h>b{font-weight:var(--captain-weight);color:var(--captain-ink-3)}
.cs-h b{font-weight:var(--captain-weight);color:var(--captain-ink-3)}
.cs-hb{border-radius:var(--captain-radius-chip);transition:background var(--captain-duration-fast)}.cs-hb:hover,.cs-hb:focus-visible{background:var(--captain-hover)}
.cs-hb .cs-i{color:var(--captain-ink-3);transition:transform .3s var(--spr)}.cs-hb[aria-expanded=false] .cs-i{transform:rotate(-90deg)}
.cs-sw{display:block}
.cs-rg{display:block;flex:none;fill:none;stroke-width:1.6;stroke-linecap:round;overflow:visible}.cs-rg .tr{stroke:var(--captain-rim-strong)}
.cs-rg .pr{stroke:var(--captain-ink);transition:stroke-dashoffset .8s var(--spr),stroke .3s}
.cs-rg[data-k=plan] .tr{stroke:var(--captain-ink-3);stroke-dasharray:2.4 2.31;animation:cs-dash 1.4s linear infinite}@keyframes cs-dash{to{stroke-dashoffset:-9.42}}
.cs-rg .dot{fill:var(--captain-accent);stroke:none;transform-box:fill-box;transform-origin:center;animation:cs-dot .5s var(--bnc) backwards}.cs-rg[data-k=failed] .dot{fill:var(--captain-danger)}@keyframes cs-dot{from{transform:scale(0)}}
.cs-rg .pz{stroke:var(--captain-ink-2);stroke-width:1.5}.cs-rg[data-k=done] :is(.pr,.ck){stroke:var(--captain-success)}.cs-rg .ck{stroke-width:1.5;stroke-linejoin:round;stroke-dasharray:1;animation:cs-draw .45s .15s var(--spr) backwards}@keyframes cs-draw{from{stroke-dashoffset:1}}
.cs-num{display:inline-block;animation:cs-num .42s var(--spr) backwards}@keyframes cs-num{from{opacity:0;transform:translateY(.5em)}}
.cs-m+.cs-m,.cs-q+.cs-q,.cs-hr+.cs-hr{margin-top:4px}
.cs-x{display:grid;grid-template-rows:0fr;transition:grid-template-rows .5s var(--spr)}
.cs-x>div{min-height:0;overflow:hidden}
.cs-m[data-open]>.cs-x,.cs-q[data-on]>.cs-x{grid-template-rows:1fr}
/* agents inside a mission: on the text column */
.cs-al{position:relative;overflow:auto;margin-block:4px 0;margin-inline:44px 0;scrollbar-width:none;mask-image:linear-gradient(#000 calc(100% - 12px),transparent)}
.cs-al::-webkit-scrollbar{display:none}
.cs-al>div{position:relative}
.cs-ag{position:absolute;inset-inline:0;top:0;display:flex;align-items:center;gap:8px;height:28px;padding:0 8px;border-radius:var(--captain-radius-chip);font-size:var(--captain-text-xs);line-height:16px;transition:transform .6s var(--spr),background var(--captain-duration-fast),opacity .5s .3s}
.cs[data-density=compact] .cs-ag{height:24px}.cs[data-density=comfy] .cs-ag{height:32px}
.cs-ag[data-in]{animation:cs-row .42s var(--spr) backwards;animation-delay:calc(var(--i) * 24ms + 60ms)}@keyframes cs-row{from{opacity:0;translate:0 -5px}}
.cs-ag.fin{animation:cs-fin 1s ease-out}@keyframes cs-fin{from{background:color-mix(in oklab,var(--captain-success) 20%,transparent)}}
.cs-ag:hover{background:var(--captain-hover)}
.cs-ag .n{flex:none;font-weight:var(--captain-weight-strong)}.cs-ag .w{flex:1;min-width:0;color:var(--captain-ink-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cs-ag .d{color:var(--captain-ink-3)}
.cs-ag[data-s=done]{opacity:.6}.cs-ag[data-s=needs] .w{color:var(--captain-accent-ink)}.cs-ag[data-s=failed] .w{color:var(--captain-danger)}
.cs-mc0{height:8px}.cs-mc{display:flex;align-items:center;gap:4px;margin-block:4px 8px;margin-inline:44px 0}
.cs-t{display:inline-flex;align-items:center;gap:4px;height:28px;padding:0 8px;border-radius:var(--captain-radius-chip);color:var(--captain-ink-2);font-size:var(--captain-text-xs);font-weight:var(--captain-weight-strong);transition:background var(--captain-duration-fast),color var(--captain-duration-fast),transform .5s var(--bnc)}
.cs-t:hover,.cs-t:focus-visible{background:var(--captain-hover);color:var(--captain-ink)}
.cs-cost{margin-inline-start:auto;padding-inline-end:8px;color:var(--captain-ink-3);font-size:var(--captain-text-xs)}
/* needs you */
.cs-q[data-new]>.cs-qr{animation:cs-wash 1.8s ease-out}@keyframes cs-wash{from{background:var(--captain-accent-tint)}}
.cs-q[data-new] .cs-qr .cs-slot>*{animation:cs-ring .7s .1s var(--bnc) backwards}@keyframes cs-ring{from{transform:scale(.4);opacity:0}}
.cs-qr .t{white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.cs-qa{display:flex;align-items:center;gap:8px;padding-block:0 8px;padding-inline:52px 8px}
.cs-b{height:28px;padding:0 12px;border-radius:var(--captain-radius-chip);font-size:var(--captain-text-xs);font-weight:var(--captain-weight-strong);background:var(--captain-sink);box-shadow:var(--captain-sink-shadow);transition:filter var(--captain-duration-fast),transform .5s var(--bnc);white-space:nowrap;min-width:0;overflow:hidden;text-overflow:ellipsis}
.cs-b.pr{background:var(--captain-primary);color:var(--captain-primary-ink);box-shadow:inset 0 1px 0 rgba(255,255,255,.14)}
.cs-b:hover,.cs-b:focus-visible{filter:brightness(1.12)}
.cs[data-theme=light] .cs-b:not(.pr):hover,.cs[data-theme=light] .cs-b:not(.pr):focus-visible{filter:brightness(.96)}
/* history */
.cs-hr .t{font-weight:var(--captain-weight)}
.cs-ho{color:var(--captain-ink-3)}.cs-ho[data-o=failed]{color:var(--captain-danger)}.cs-ho[data-o=merged],.cs-ho[data-o=shipped]{color:var(--captain-success)}
.cs-more{min-height:32px;padding:0 8px;color:var(--captain-ink-2);font-size:var(--captain-text-xs);justify-content:space-between}
.cs-empty{padding:8px;color:var(--captain-ink-3);font-size:var(--captain-text-xs)}
/* footer: roster, budget, autonomy */
.cs-f{position:relative;padding:12px 16px 16px;display:flex;flex-direction:column;gap:8px}.cs-fr{display:flex;align-items:center;gap:16px}.cs-fr .cs-bu{flex:1;min-width:0}.cs-ab{display:inline-flex;align-items:center;gap:4px;height:28px;padding:0 8px;margin-inline-end:-8px;border-radius:var(--captain-radius-chip);font-size:var(--captain-text-xs);font-weight:var(--captain-weight-strong);color:var(--captain-ink-2);transition:background var(--captain-duration-fast)}.cs-ab:hover,.cs-ab:focus-visible{background:var(--captain-hover);color:var(--captain-ink)}
.cs-ro{display:flex;justify-content:space-between;margin:0 -4px}
.cs-rt{position:relative;display:flex;flex-direction:column;align-items:center;gap:4px;min-width:28px;padding:4px 2px;border-radius:var(--captain-radius-chip);font-size:var(--captain-text-xs);line-height:16px;color:var(--captain-ink-3);transition:background var(--captain-duration-fast),opacity .25s,transform .5s var(--bnc)}
.cs-rt:hover,.cs-rt:focus-visible{background:var(--captain-hover)}.cs-rt span{min-height:16px}.cs-rt.off{opacity:.3}
.cs-bu{display:flex;flex-direction:column;gap:8px}
.cs-bt{display:flex;align-items:baseline;gap:4px;width:100%;color:var(--captain-ink-3);font-size:var(--captain-text-xs)}
.cs-bt b{font-weight:var(--captain-weight-strong);color:var(--captain-ink);font-size:var(--captain-text-md)}
.cs-bw{margin-inline-start:auto;color:var(--captain-warning)}.cs-bu[data-w='2'] .cs-bw,.cs-bu[data-w='2'] b{color:var(--captain-danger)}
.cs-tr{display:block;width:100%;height:4px;border-radius:2px;background:var(--captain-sink);box-shadow:var(--captain-sink-shadow);overflow:hidden}
.cs-tr i{display:block;height:100%;background:var(--captain-ink);opacity:.75;transform-origin:0;transition:transform .7s var(--spr),background .3s}
.cs-bu[data-w='1'] .cs-tr i{background:var(--captain-warning);opacity:1}.cs-bu[data-w='2'] .cs-tr i{background:var(--captain-danger);opacity:1}




.cs-sim{color:var(--captain-ink-3);font-size:var(--captain-text-xs)}
.cs-sr{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0}
h2.cs-h,.cs-hh{margin:0;font:inherit}h2.cs-h{font-size:var(--captain-text-md);font-weight:var(--captain-weight-strong)}.cs-hh>.cs-h{font-size:var(--captain-text-md)}
/* the rail */
.cs-rail{display:flex;flex-direction:column;align-items:center;gap:4px;height:100%;padding:12px 0 16px}
.cs-rail .cs-ib{width:44px;height:44px;border-radius:var(--captain-radius-inner)}
.cs-rc{width:48px!important;height:48px!important;margin:4px 0}
.cs-rail>*{animation:cs-rin .46s var(--spr) backwards}${Array.from({ length: 16 }, (_, i) => `.cs-rail>:nth-child(${i + 1}){animation-delay:${i * 24}ms}`).join('')}@keyframes cs-rin{from{opacity:0;transform:translateX(calc(-8px * var(--cs-x,1)))}}
.cs-rq{color:var(--captain-accent-ink)}.cs-rq b{position:absolute;inset-inline-end:4px;top:4px;font-size:var(--captain-text-xs);line-height:16px;font-weight:var(--captain-weight-strong)}
.cs-rs{width:24px;height:1px;margin:4px 0;background:var(--captain-rim-soft)}
.cs-rn,.cs-rb{color:var(--captain-ink-3);font-size:var(--captain-text-xs);padding:4px 0}.cs-rb[data-w='1']{color:var(--captain-warning)}
/* pixel agent marks */
.cs-mk .p1{display:none}.cs-mk.work .p1{display:inline}
.cs-mk.work .p0,.cs-mk.work .p1{animation:cs-ph .4s steps(1) infinite}.cs-mk.work .p1{animation-delay:-.2s}
@keyframes cs-ph{50%{opacity:0}}
/* menus */
.cs-mn{position:absolute;z-index:var(--captain-z-menu);min-width:216px;padding:4px;border-radius:var(--captain-radius-menu);background:var(--captain-surface);box-shadow:var(--captain-shadow-menu),0 0 0 1px var(--captain-rim-soft);animation:cs-pop .34s var(--spr) backwards;transform-origin:top left}
@keyframes cs-pop{from{opacity:0;transform:scale(.96) translateY(-3px)}}
.cs-mi{display:flex;align-items:center;gap:8px;width:100%;height:32px;padding:0 8px;border-radius:var(--captain-radius-chip);transition:background var(--captain-duration-fast),transform .45s var(--bnc)}
.cs-mi:hover,.cs-mi:focus-visible{background:var(--captain-hover)}.cs-mi>span:first-of-type{flex:1}.cs-mi .k{color:var(--captain-ink-3);font-size:var(--captain-text-xs)}.cs-mi>.cs-i{color:var(--captain-ink-2)}
.cs-mn hr{border:0;height:1px;background:var(--captain-rim-soft);margin:4px 8px}
/* ⌘K */
.cs-pal{position:fixed;inset:0;z-index:var(--captain-z-sheet);display:flex;justify-content:center;align-items:flex-start;padding:12vh 12px 12px;background:var(--captain-scrim);animation:cs-fade .2s backwards}
.cs-pal.out{opacity:0;transition:opacity .16s}.cs-pal.out .cs-pb{transform:scale(.97) translateY(-4px);transition:transform .16s}
.cs[data-contained][data-layout=sheet] .cs-pal,.cs[data-contained] .cs-dim{position:absolute}
.cs-pb{width:min(560px,100%);max-height:min(520px,76vh);display:flex;flex-direction:column;border-radius:var(--captain-radius);background:var(--captain-surface);box-shadow:var(--captain-shadow-menu),0 0 0 1px var(--captain-rim-soft);overflow:hidden;animation:cs-pbin .44s var(--bnc) backwards}@keyframes cs-pbin{from{opacity:0;transform:translateY(-10px) scale(.965)}}
.cs-ps{display:flex;align-items:center;gap:12px;margin:8px;padding:0 12px;height:44px;cursor:text;color:var(--captain-ink-3);border-radius:var(--captain-radius-inner);background:var(--captain-sink);box-shadow:var(--captain-sink-shadow)}
.cs-ps input{flex:1;min-width:0;height:100%;color:var(--captain-ink);cursor:text}.cs-ps input::placeholder{color:var(--captain-ink-3)}
.cs-pl{overflow:auto;padding:0 8px 8px;scrollbar-width:thin}
.cs-pg{padding:12px 8px 4px;color:var(--captain-ink-3);font-size:var(--captain-text-xs);font-weight:var(--captain-weight-strong)}
.cs-pi{cursor:default;display:flex;align-items:center;gap:12px;width:100%;height:36px;padding:0 8px;border-radius:var(--captain-radius-chip);animation:cs-row .36s var(--spr) backwards;animation-delay:calc(var(--i) * 16ms + 70ms);transition:background .1s,transform .45s var(--bnc)}
.cs-pi[aria-selected=true]{background:var(--captain-hover)}
.cs-pi .ic{display:grid;place-items:center;width:16px;flex:none;color:var(--captain-ink-2)}.cs-pi .l,.cs-pi .k{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cs-pi .l{flex:0 1 auto;min-width:0}.cs-pi[data-a] .k{color:var(--captain-ink-2)!important}.cs-pi .k{flex:1 1 0;min-width:0;text-align:end;color:var(--captain-ink-3);font-size:var(--captain-text-xs)}
.cs-pf{display:flex;gap:16px;padding:8px 16px;color:var(--captain-ink-3);font-size:var(--captain-text-xs);box-shadow:0 -1px 0 var(--captain-rim-soft)}
/* phones: the sheet */
.cs[data-layout=sheet]{position:fixed;inset:0;z-index:var(--captain-z-sheet);pointer-events:none}
.cs[data-layout=sheet][data-contained]{position:absolute}
.cs-dim{position:fixed;inset:0;background:var(--captain-scrim);opacity:0;transition:opacity .3s;pointer-events:none}
.cs-dim[data-on]{opacity:1;pointer-events:auto}
.cs-sh{position:absolute;inset-inline:0;bottom:0;height:92%;display:flex;flex-direction:column;pointer-events:auto;border-radius:20px 20px 0 0;background:color-mix(in srgb,var(--captain-band) calc(100% - var(--captain-glass) * 30%),transparent);box-shadow:var(--captain-shadow-menu);transition:transform .6s var(--spr);will-change:transform}
.cs-sh.cs-drag{transition:none}
.cs-peek{flex:none;height:72px;padding:0 16px;touch-action:none;cursor:grab;user-select:none}
.cs-grab{display:block;width:36px;height:4px;margin:8px auto 8px;border-radius:2px;background:var(--captain-ink-3);opacity:.5}
.cs-pr{display:flex;align-items:center;gap:12px}
.cs-pr .t{display:flex;align-items:center;gap:8px;font-weight:var(--captain-weight-strong)}
.cs-pn{display:inline-flex;align-items:center;gap:4px;color:var(--captain-accent-ink);font-weight:var(--captain-weight-strong)}
.cs-pc{color:var(--captain-ink-2);font-size:var(--captain-text-xs)}
.cs-sb{flex:1;min-height:0;display:flex;flex-direction:column}
.cs[data-layout=sheet] :is(.cs-r,.cs-b,.cs-t,.cs-ib,.cs-au button){min-height:var(--captain-control-touch)}
.cs[data-layout=sheet] .cs-rt{min-width:36px;min-height:var(--captain-control-touch)}
@media (pointer:coarse){.cs :is(.cs-b,.cs-t,.cs-ib){min-height:var(--captain-control-touch)}}
@media (prefers-reduced-motion:reduce){.cs,.cs *{animation:none!important;transition:none!important}}
`;
export default CaptainSidebar;
