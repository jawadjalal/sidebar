/*! captain-sidebar 0.1.0 · MIT · https://github.com/jawadjalal/sidebar
   A sidebar for talking to one Captain: an agent that plans the work and runs swarms of agents.
   One file, React only. The CSS, the icons and the Captain's mark are inside. */
import { createElement as h, Fragment, memo, useState, useEffect, useLayoutEffect, useRef, useMemo } from 'react';

const DOM = typeof document !== 'undefined';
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
export const STATES = { idle: 'Idle', thinking: 'Thinking', planning: 'Planning', delegating: 'Delegating', waiting: 'Waiting on agents', asking: 'Waiting on you', reviewing: 'Reviewing', merging: 'Merging', done: 'Done', paused: 'Paused', offline: 'Offline' };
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
const num = v => h('span', { key: 'n' + v, className: 'cs-num' }, v);

/* ---------- helpers ---------- */
const money = v => '$' + (v || 0).toFixed(2);
const ago = at => { const s = (Date.now() - at) / 1e3; return s < 45 ? 'now' : s < 3600 ? Math.round(s / 60) + 'm' : s < 86400 ? Math.round(s / 3600) + 'h' : Math.round(s / 86400) + 'd'; };
const dur = ms => { const s = Math.max(0, Math.floor(ms / 1e3)), m = Math.floor(s / 60); return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}:${String(s % 60).padStart(2, '0')}`; };
const SO = { done: 0, working: 1, needs: 2, failed: 3, queued: 4 };
const ORD = { needs: 0, failed: 1, working: 2, queued: 3, done: 4 };
const WORD = { queued: 'Queued', working: 'Working', done: 'Done', needs: 'Needs you', failed: 'Failed, retrying' };
const SIG = new WeakMap();
function sig(m) { let v = SIG.get(m); if (v == null) { v = m.title + m.state + !!m.paused; for (const a of m.agents) v += a.state[0] + a.type[0]; SIG.set(m, v); } return v; }
function count(agents) {
  const c = { n: agents.length, done: 0, working: 0, needs: 0, failed: 0, queued: 0 };
  for (const a of agents) c[a.state] = (c[a.state] || 0) + 1;
  return c;
}
function useMedia(q) {
  const [m, set] = useState(() => DOM && matchMedia(q).matches);
  useEffect(() => { const l = matchMedia(q), f = () => set(l.matches); f(); l.addEventListener('change', f); return () => l.removeEventListener('change', f); }, [q]);
  return m;
}
function useLatch(on, ms) {
  const [v, set] = useState(on);
  useEffect(() => { if (on) set(true); else { const t = setTimeout(() => set(false), ms); return () => clearTimeout(t); } }, [on]);
  return on || v;
}
const PAL = { light: ['#8E8E8E', '#D9D9D6', '#D1432F'], dark: ['#7A7A78', '#3A3A3B', '#F0604B'] };

/* ---------- the swarm: one cell per agent, up to 36, then each cell is a share of the swarm ----------
   A cell that changes state pops, so you see agents finish without reading a number. */
const Swarm = memo(function Swarm({ agents, c, dark, accent }) {
  const ref = useRef(null), mem = useRef({ prev: null, pop: {}, was: 0 }), n = agents.length;
  const k = Math.min(n, 36), rows = n > 8 ? 3 : n > 3 ? 2 : 1, cols = Math.ceil(k / rows), W = cols * 6, H = rows * 6;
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
    const r = Math.min(2, window.devicePixelRatio || 1), x = cv.getContext('2d'), [done, idle, red] = PAL[dark ? 'dark' : 'light'];
    cv.width = W * r; cv.height = H * r; x.setTransform(r, 0, 0, r, 0, 0);
    let ph = -1;
    const live = t => { let l = 0; for (const i in g.pop) { if (t - g.pop[i] < 380) l = 1; else delete g.pop[i]; } return l; };
    const draw = t => {
      const p = calm ? 0 : Math.floor(t / (PX * 2)) % 2, l = live(t);
      if (p === ph && !l && !g.was) return; ph = p; g.was = l;
      x.clearRect(0, 0, W, H);
      list.forEach((a, i) => {
        const col = Math.floor(i / rows), row = i % rows, st = a.state, q = g.pop[i] != null ? 1 - eo(clamp((t - g.pop[i]) / 380)) : 0, z = 4 + 2.4 * q;
        x.globalAlpha = st === 'working' && (i + p) % 2 && !q ? .45 : 1;
        x.fillStyle = st === 'done' ? done : st === 'needs' ? accent : st === 'failed' ? red : st === 'working' ? typeOf(a.type)[2] : idle;
        x.fillRect(col * 6 + 3 - z / 2, row * 6 + 3 - z / 2, z, z);
      });
    };
    draw(t0);
    if (!c.working && !live(t0)) return;
    const off = onTick(t => { draw(t); if (!c.working && !live(t) && !g.was) off(); });
    return off;
  }, [list, dark, accent, W, H]);
  return n ? h('canvas', { ref, className: 'cs-sw', style: { width: W, height: H }, 'aria-hidden': true }) : null;
});

/* ---------- rows ---------- */
const AgentRow = memo(function AgentRow({ a, y, api, i, fresh }) {
  const ref = useRef(null), was = useRef(a.state);
  useEffect(() => {
    if (was.current !== a.state && a.state === 'done' && !still()) { const el = ref.current; el.classList.remove('fin'); void el.offsetWidth; el.classList.add('fin'); }
    was.current = a.state;
  }, [a.state]);
  return h('button', { ref, className: 'cs-ag', 'data-s': a.state, 'data-in': fresh ? '' : undefined, style: { transform: `translateY(${y}px)`, '--i': i }, tabIndex: -1, onClick: () => api.p.onSelect?.('agent', a.id) },
    h(Mark, { type: a.type, work: a.state === 'working', s: 12 }), h('span', { className: 'n' }, a.name || a.id),
    h('span', { className: 'w' }, a.state === 'working' || a.state === 'needs' ? a.step || WORD[a.state] : WORD[a.state]), h('span', { className: 'd' }, a.ms != null ? dur(a.ms) : ''));
});
function AgentList({ agents, api }) {
  const [top, setTop] = useState(0), born = useRef(0), rh = api.rh, n = agents.length, win = n > 30;
  if (!born.current) born.current = DOM ? performance.now() : 1;
  const fresh = DOM && performance.now() - born.current < 450;
  const s = win ? Math.max(0, Math.floor(top / rh) - 4) : 0, e = win ? Math.min(n, s + 16) : n;
  return h('div', { className: 'cs-al', style: { height: Math.min(n, 8) * rh }, onScroll: win ? ev => setTop(ev.currentTarget.scrollTop) : undefined },
    h('div', { style: { height: n * rh } }, agents.slice(s, e).map((a, i) => h(AgentRow, { key: a.id, a, y: (s + i) * rh, api, i: Math.min(i, 10), fresh }))));
}
function MissionBody({ m, api }) {
  const sorted = useMemo(() => m.agents.slice().sort((a, b) => ORD[a.state] - ORD[b.state]), [m.agents]);
  const act = a => api.p.onMissionAction?.(m.id, a);
  return h(Fragment, null, sorted.length ? h(AgentList, { agents: sorted, api }) : h('div', { className: 'cs-empty' }, 'The Captain is still planning this one.'),
    h('div', { className: 'cs-mc' },
      h('button', { className: 'cs-t', 'data-k': 1, onClick: () => act(m.paused ? 'resume' : 'pause') }, h(Ic, { i: m.paused ? 'play' : 'pause', s: 14 }), m.paused ? 'Resume' : 'Pause'),
      h('button', { className: 'cs-t', 'data-k': 1, onClick: () => act('add') }, h(Ic, { i: 'plus', s: 14 }), 'Agents'),
      h('button', { className: 'cs-t', 'data-k': 1, onClick: () => act('stop') }, h(Ic, { i: 'stop', s: 14 }), 'Stop'),
      h('span', { className: 'cs-cost' }, money(m.cost))));
}
const MissionRow = memo(function MissionRow({ m, open, sel, api, dark, accent }) {
  const c = useMemo(() => count(m.agents), [m.agents]), shown = useLatch(open, 520), ref = useRef(null);
  useLE(() => { if (api.late()) grow(ref.current, 620); }, []);
  const st = m.paused ? 'paused' : m.state;
  return h('div', { ref, className: 'cs-m', 'data-open': open ? '' : undefined },
    h('button', { className: 'cs-r cs-mr', 'data-k': 1, 'data-m': m.id, 'aria-expanded': open, 'aria-current': sel || undefined, onClick: () => api.toggle(m.id), onContextMenu: e => { e.preventDefault(); api.menu(m, e.clientX, e.clientY); } },
      h(Ring, { m, c }),
      h('span', { className: 'cs-mt' }, h('span', { className: 't' }, m.title),
        h('span', { className: 's' }, st === 'done' ? h(Fragment, null, 'Done, ', num(c.n), ' agents') : c.n && st !== 'thinking' && st !== 'planning' ? h(Fragment, null, num(c.n), ' agents, ', num(c.done), ' done') : h('span', { key: st, className: 'cs-in' }, STATES[st] || ''),
          c.needs ? h('em', null, ', ', num(c.needs), ` need${c.needs > 1 ? '' : 's'} you`) : null, c.failed ? h('i', null, ', ', num(c.failed), ' retrying') : null)),
      h(Swarm, { agents: m.agents, c, dark, accent })),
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
      h(Ic, { i: QK[q.kind] || 'ask', s: 16 }),
      h('span', { className: 'cs-mt' }, h('span', { className: 't' }, q.title),
        h('span', { className: 's' }, q.from ? h(Mark, { type: q.from.type, s: 10 }) : null, q.from ? q.from.id : 'Captain', q.vs ? h(Fragment, null, ' and ', h(Mark, { type: q.vs.type, s: 10 }), q.vs.id) : null, mission ? `, ${mission.title}` : '')),
      q.at ? h('span', { className: 'cs-ago' }, ago(q.at)) : null),
    h('div', { className: 'cs-x' }, h('div', null, h('div', { className: 'cs-qa' },
      acts.map(([l, a, pr]) => h('button', { key: a, className: pr ? 'cs-b pr' : 'cs-b', 'data-k': 1, tabIndex: on ? 0 : -1, onClick: () => done(a) }, l))))));
}
const OUT = { merged: 'check', shipped: 'check', stopped: 'stop', failed: 'warn' };
function Hist({ x, api, sel }) {
  return h('button', { className: 'cs-r cs-hr', 'data-k': 1, 'aria-current': sel || undefined, onClick: () => api.p.onSelect?.('history', x.id) },
    h('span', { className: 'cs-ho', 'data-o': x.outcome }, h(Ic, { i: OUT[x.outcome] || 'check', s: 14 })),
    h('span', { className: 'cs-mt' }, h('span', { className: 't' }, x.title), h('span', { className: 's' }, [x.detail || x.outcome[0].toUpperCase() + x.outcome.slice(1), x.agents ? x.agents + ' agents' : '', x.cost != null ? money(x.cost) : ''].filter(Boolean).join(', '))),
    h('span', { className: 'cs-ago' }, ago(x.at)));
}
function Elapsed({ since }) {
  const ref = useRef(null);
  useEffect(() => { if (!since) return; let last = ''; return onTick(() => { const s = dur(Date.now() - since); if (s !== last) ref.current.textContent = last = s; }); }, [since]);
  return since ? h('span', { ref, className: 'cs-el' }) : null;
}
const BUSY = { thinking: 1, planning: 1, delegating: 1, reviewing: 1, merging: 1 };
function Captain({ c, api, sel }) {
  const s = c.state || 'idle';
  return h('div', { className: 'cs-cap', 'data-s': s },
    h('button', { className: 'cs-r cs-cr', 'data-k': 1, 'data-cap': 1, 'aria-current': sel || undefined, onClick: () => api.p.onOpen?.('captain', 'captain') },
      h(Helm, { s, size: 20 }), h('span', { className: 'cs-cn' }, c.name || 'Captain'),
      h('span', { className: 'cs-st' }, h('span', { key: s, className: 'cs-in' }, STATES[s] || s)),
      h(Elapsed, { since: BUSY[s] || s === 'waiting' || s === 'asking' ? c.since : 0 })),
    c.line ? h('div', { className: 'cs-well', onClick: () => api.p.onOpen?.('captain', 'captain') },
      h('span', { key: s + c.line.replace(/[\d$.,]+/g, '#'), className: 'cs-line', style: { '--n': Math.min(c.line.length, 64) } }, c.line)) : null);
}

/* ---------- menus, popovers and the ⌘K palette ---------- */
function Menu({ m, close }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current, b = () => [...el.querySelectorAll('button')];
    b()[0]?.focus();
    const key = e => {
      const l = b(), i = l.indexOf(document.activeElement);
      if (e.key === 'Escape') { e.stopPropagation(); close(); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); l[(i + (e.key === 'ArrowDown' ? 1 : l.length - 1)) % l.length]?.focus(); }
    };
    const out = e => { if (!el.contains(e.target)) close(); };
    el.addEventListener('keydown', key); document.addEventListener('pointerdown', out, true);
    return () => { el.removeEventListener('keydown', key); document.removeEventListener('pointerdown', out, true); };
  }, []);
  return h('div', { ref, className: 'cs-mn', role: 'menu', style: { left: m.x, top: m.y, bottom: m.b } },
    m.items.map((it, i) => it ? h('button', { key: i, role: 'menuitem', className: 'cs-mi' + (it.on ? ' on' : ''), onClick: () => { it.run(); if (!it.keep) close(); } },
      it.icon || null, h('span', null, it.label), it.sub != null ? h('span', { className: 'k' }, it.sub) : null, it.on ? h(Ic, { i: 'check', s: 14 }) : null)
      : h('hr', { key: i })));
}
function Palette({ api, close, out }) {
  const [q, setQ] = useState(''), [ix, setIx] = useState(0), p = api.p, list = useRef(null);
  const items = useMemo(() => {
    const w = q.toLowerCase().split(/\s+/).filter(Boolean), hit = s => w.every(x => s.toLowerCase().includes(x)), out = [];
    const add = (g, arr, lim) => { let n = 0; for (const it of arr) { if (n >= lim) break; if (hit(it.label + ' ' + (it.sub || ''))) { out.push({ ...it, g }); n++; } } };
    add('Needs you', (p.queue || []).map(x => ({ label: x.title, sub: x.from ? x.from.id : '', icon: h(Ic, { i: QK[x.kind], s: 14 }), run: () => { api.setQ(x.id); p.onOpen?.('queue', x.id); } })), 4);
    add('Missions', (p.missions || []).map(m => ({ label: m.title, sub: `${m.agents.length} agents`, icon: h(Ring, { m, c: count(m.agents) }), run: () => { api.toggle(m.id, true); p.onSelect?.('mission', m.id); } })), w.length ? 6 : 4);
    add('History', (p.history || []).map(x => ({ label: x.title, sub: x.outcome, icon: h(Ic, { i: OUT[x.outcome] || 'check', s: 14 }), run: () => p.onSelect?.('history', x.id) })), w.length ? 6 : 3);
    if (w.length) { const ag = []; for (const m of p.missions || []) for (const a of m.agents) if (ag.length < 40) ag.push({ label: a.name || a.id, sub: `${typeOf(a.type)[0]}, ${m.title}`, icon: h(Mark, { type: a.type, s: 12 }), run: () => p.onSelect?.('agent', a.id) }); add('Agents', ag, 5); }
    add('Actions', [
      { label: 'Open the Captain', sub: '⌘J', icon: h(Helm, { size: 16 }), run: () => p.onOpen?.('captain', 'captain') },
      { label: 'Pause every swarm', icon: h(Ic, { i: 'pause', s: 14 }), run: () => p.onMissionAction?.('*', 'pause') },
      { label: 'Resume every swarm', icon: h(Ic, { i: 'play', s: 14 }), run: () => p.onMissionAction?.('*', 'resume') },
      ...['ask', 'risk', 'full'].map(a => ({ label: 'Autonomy: ' + AUTO[a], icon: h(Ic, { i: 'stamp', s: 14 }), run: () => p.onAutonomyChange?.(a) })),
      { label: 'Collapse the sidebar', sub: '⌘\\', icon: h(Ic, { i: 'panel', s: 14 }), run: () => api.setRail(true) },
    ], w.length ? 4 : 3);
    return out;
  }, [q, p.queue, p.missions, p.history]);
  useEffect(() => setIx(0), [q]);
  useEffect(() => { list.current?.querySelector('[data-a]')?.scrollIntoView({ block: 'nearest' }); }, [ix]);
  const key = e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setIx(i => (i + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % Math.max(1, items.length)); }
    else if (e.key === 'Enter' && items[ix]) { items[ix].run(); close(); }
    else if (e.key === 'Escape') { e.stopPropagation(); close(); }
  };
  let g = '';
  return h('div', { className: 'cs-pal' + (out ? ' out' : ''), onPointerDown: e => { if (e.target === e.currentTarget) close(); } },
    h('div', { className: 'cs-pb', role: 'dialog', 'aria-label': 'Search' },
      h('label', { className: 'cs-well cs-ps' }, h(Ic, { i: 'search', s: 18 }), h('input', { autoFocus: true, value: q, onChange: e => setQ(e.target.value), onKeyDown: key, placeholder: 'Search missions, agents and history', 'aria-label': 'Search' })),
      h('div', { className: 'cs-pl', ref: list, role: 'listbox' }, items.length ? items.map((it, i) => {
        const head = it.g !== g ? (g = it.g, h('div', { key: 'g' + i, className: 'cs-pg' }, it.g)) : null;
        return h(Fragment, { key: i }, head, h('button', { className: 'cs-pi', style: { '--i': Math.min(i, 14) }, role: 'option', 'aria-selected': i === ix, 'data-a': i === ix ? '' : undefined, onPointerMove: () => setIx(i), onClick: () => { it.run(); close(); } },
          h('span', { className: 'ic' }, it.icon), h('span', { className: 'l' }, it.label), it.sub ? h('span', { className: 'k' }, it.sub) : null));
      }) : h('div', { className: 'cs-empty' }, `Nothing matches “${q}”.`)),
      h('div', { className: 'cs-pf' }, h('span', null, h('kbd', null, '↑↓'), ' move'), h('span', null, h('kbd', null, '⏎'), ' open'), h('span', null, h('kbd', null, 'esc'), ' close'))));
}

/* ---------- footer: roster, budget, autonomy ---------- */
const AUTO = { ask: 'Ask', risk: 'On risk', full: 'Full' };
function Footer({ api, dark }) {
  const p = api.p, b = p.budget || { spent: 0, cap: 0 }, pct = b.cap ? b.spent / b.cap : 0, on = p.roster || Object.keys(TYPES);
  const per = useMemo(() => { const o = {}; for (const m of p.missions || []) for (const a of m.agents) if (a.state !== 'done') o[a.type] = (o[a.type] || 0) + 1; return o; }, [p.missions]);
  const pop = (e, items) => { const r = e.currentTarget.getBoundingClientRect(), R = api.root.current.getBoundingClientRect(); api.setMenu({ x: Math.max(8, Math.min(r.left - R.left, R.width - 228)), b: R.bottom - r.top + 6, items }); };
  return h('div', { className: 'cs-f' },
    h('div', { className: 'cs-ro' }, Object.keys(TYPES).map(t => h('button', { key: t, className: 'cs-rt' + (on.includes(t) ? '' : ' off'), 'data-tip': TYPES[t][0], 'data-k': 1, onClick: e => pop(e, Object.keys(TYPES).map(k => ({ label: TYPES[k][0], icon: h(Mark, { type: k, s: 12 }), sub: per[k] || 0, on: on.includes(k), keep: 0, run: () => p.onRosterChange?.(on.includes(k) ? on.filter(x => x !== k) : [...on, k]) }))) },
      h(Mark, { type: t, work: per[t] > 0, s: 14 }), h('span', null, per[t] || '')))),
    h('button', { className: 'cs-bu', 'data-k': 1, 'data-w': pct >= 1 ? 2 : pct >= .8 ? 1 : 0, onClick: e => pop(e, [10, 25, 50, 100, 250].map(v => ({ label: `Stop at $${v}`, on: b.cap === v, run: () => p.onBudgetChange?.(v) }))) },
      h('span', { className: 'cs-bt' }, h('b', null, money(b.spent)), h('span', null, b.cap ? ` of $${b.cap}` : ''), h('span', { className: 'cs-bw' }, pct >= 1 ? 'Swarms paused at the cap' : pct >= .8 ? `${Math.round(pct * 100)}%` : '')),
      h('span', { className: 'cs-tr' }, h('i', { style: { transform: `scaleX(${Math.min(1, pct)})` } }))),
    h('div', { className: 'cs-au', role: 'radiogroup', 'aria-label': 'Autonomy' }, ['ask', 'risk', 'full'].map(a => h('button', { key: a, role: 'radio', 'aria-checked': p.autonomy === a, 'data-k': 1, onClick: () => p.onAutonomyChange?.(a) }, AUTO[a])),
      h('i', { style: { transform: `translateX(${['ask', 'risk', 'full'].indexOf(p.autonomy || 'ask') * 100}%)` } })),
    p.simulated ? h('div', { className: 'cs-sim' }, 'Simulated data, no agents are running') : null);
}

/* ---------- the sidebar ---------- */
export function CaptainSidebar(props) {
  const { captain = {}, missions = [], queue = [], history = [], theme = 'light', layout = 'auto', density = 'regular', accent = '#2F5BFF', glass = .6, width = 296, contained, selected, hotkeys = true, workspace } = props;
  const root = useRef(null), api = useRef({}).current;
  const sys = useMedia('(prefers-color-scheme: dark)'), phone = useMedia('(max-width: 640px)');
  const dark = theme === 'dark' || (theme === 'auto' && sys);
  const [rail, setRail] = useState(layout === 'rail');
  const [open, setOpen] = useState(() => Object.fromEntries((props.defaultOpen || [missions.find(m => count(m.agents).needs)?.id || missions[0]?.id]).map(id => [id, true])));
  const [qa, setQ] = useState(null), [qAll, setQAll] = useState(false), [out, setOut] = useState({}), [menu, setMenu] = useState(null), [pal, setPal] = useState(0), [hist, setHist] = useState(false), born = useRef(0);
  useEffect(() => { born.current = performance.now(); }, []);
  const openPal = () => setPal(1), closePal = () => { setPal(v => (v ? 2 : 0)); setTimeout(() => setPal(v => (v === 2 ? 0 : v)), still() ? 0 : 170); };
  useEffect(() => setRail(layout === 'rail'), [layout]);
  const mode = layout === 'sheet' || (layout === 'auto' && phone && !contained) ? 'sheet' : rail ? 'rail' : 'panel';
  Object.assign(api, {
    p: props, root, setQ, setMenu, late: () => born.current > 0 && performance.now() - born.current > 500, rh: { compact: 24, regular: 26, comfy: 30 }[density] || 26,
    setRail: v => { setRail(v); props.onLayoutChange?.(v ? 'rail' : 'panel'); },
    toggle: (id, v) => setOpen(o => ({ ...o, [id]: v ?? !o[id] })),
    resolve: (q, a) => { setOut(o => ({ ...o, [q.id]: 1 })); setTimeout(() => { props.onResolve?.(q, a); setOut(o => { const n = { ...o }; delete n[q.id]; return n; }); }, still() ? 0 : 300); },
    menu: (m, x, y) => {
      const R = root.current.getBoundingClientRect(), act = a => props.onMissionAction?.(m.id, a);
      setMenu({ x: Math.min(x - R.left, R.width - 220), y: Math.min(y - R.top, R.height - 200), items: [
        { label: 'Open', icon: h(Ic, { i: 'chev', s: 14 }), run: () => props.onOpen?.('mission', m.id) },
        { label: m.paused ? 'Resume the swarm' : 'Pause the swarm', icon: h(Ic, { i: m.paused ? 'play' : 'pause', s: 14 }), run: () => act(m.paused ? 'resume' : 'pause') },
        { label: 'Add agents', icon: h(Ic, { i: 'plus', s: 14 }), sub: m.agents.length, run: () => act('add') }, null,
        { label: 'Stop the mission', icon: h(Ic, { i: 'stop', s: 14 }), run: () => act('stop') }] });
    },
  });
  useLE(() => {
    if (DOM && !document.getElementById('cs-css')) { const s = document.createElement('style'); s.id = 'cs-css'; s.textContent = CSS; document.head.appendChild(s); }
  }, []);
  useEffect(() => {
    if (!hotkeys) return;
    const k = e => {
      if (!(e.metaKey || e.ctrlKey)) return;
      const c = e.key.toLowerCase();
      if (c === 'k') { e.preventDefault(); if (palR.current) closePal(); else openPal(); }
      else if (c === 'j') { e.preventDefault(); root.current.querySelector('[data-cap]')?.focus(); api.p.onOpen?.('captain', 'captain'); }
      else if (c === '\\') { e.preventDefault(); api.setRail(mode !== 'rail'); }
    };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  }, [hotkeys, mode]);
  const palR = useRef(0); palR.current = pal === 1;
  const nav = e => {
    const t = e.target;
    if (t.tagName === 'INPUT' || t.closest('.cs-mn,.cs-pal')) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      const l = [...root.current.querySelectorAll('[data-k]')].filter(x => x.offsetParent && x.tabIndex >= 0), i = l.indexOf(t);
      e.preventDefault(); l[Math.max(0, Math.min(l.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))]?.focus();
    } else if (t.dataset.m && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); api.toggle(t.dataset.m, e.key === 'ArrowRight'); }
    else if (t.dataset.m && (e.key === '.' || e.key === 'ContextMenu')) { e.preventDefault(); const r = t.getBoundingClientRect(), m = missions.find(x => x.id === t.dataset.m); if (m) api.menu(m, r.left + 40, r.bottom); }
    else if (e.key === 'Escape') { setMenu(null); t.blur(); }
  };
  const top = queue[0] && !out[queue[0].id] ? queue[0].id : queue.find(q => !out[q.id])?.id;
  const activeQ = queue.some(q => q.id === qa) ? qa : top;
  const needs = queue.length;
  const body = h(Fragment, null,
    queue.length ? h('section', { className: 'cs-sec' }, h('div', { className: 'cs-h' }, 'Needs you', h('b', null, num(needs))),
      (qAll ? queue : queue.slice(0, 4)).map(q => h(QueueItem, { key: q.id, q, on: q.id === activeQ, api, out: out[q.id] })),
      queue.length > 4 ? h('button', { className: 'cs-r cs-more', 'data-k': 1, onClick: () => setQAll(v => !v) }, qAll ? 'Show fewer' : `Show ${queue.length - 4} more`) : null) : null,
    h('section', { className: 'cs-sec' }, h('div', { className: 'cs-h' }, 'Missions', h('b', null, missions.length ? num(missions.length) : '')),
      missions.length ? missions.map(m => h(MissionRow, { key: m.id, m, open: !!open[m.id], sel: selected === m.id, api, dark, accent })) : h('div', { className: 'cs-empty' }, 'No missions yet. Tell the Captain what you need.')),
    history.length ? h('section', { className: 'cs-sec' },
      h('button', { className: 'cs-h cs-hb', 'data-k': 1, 'aria-expanded': hist, onClick: () => setHist(v => !v) }, 'History', h('b', null, num(history.length)), h(Ic, { i: 'chev', s: 14 })),
      hist ? h(Fragment, null, history.slice(0, 6).map(x => h(Hist, { key: x.id, x, api, sel: selected === x.id })),
        history.length > 6 ? h('button', { className: 'cs-r cs-more', 'data-k': 1, onClick: openPal }, `Search all ${history.length}`, h('kbd', null, '⌘K')) : null) : null) : null);
  const head = h('div', { className: 'cs-hd' },
    h('button', { className: 'cs-ws', 'data-k': 1, onClick: e => { if (!props.workspaces) return; const r = e.currentTarget.getBoundingClientRect(), R = root.current.getBoundingClientRect(); setMenu({ x: r.left - R.left, y: r.bottom - R.top + 4, items: props.workspaces.map(w => ({ label: w.name, on: w.name === workspace?.name, run: () => props.onWorkspace?.(w) })) }); } },
      h('span', { className: 'cs-wm', style: { background: workspace?.color || '#C7F33A' } }), h('span', { className: 'n' }, workspace?.name || 'Workspace'), props.workspaces ? h(Ic, { i: 'updown', s: 14 }) : null),
    h('button', { className: 'cs-ib', 'data-tip': 'Search ⌘K', 'aria-label': 'Search', onClick: openPal }, h(Ic, { i: 'search' })),
    mode === 'sheet' ? null : h('button', { className: 'cs-ib', 'data-tip': 'Collapse ⌘\\', 'aria-label': 'Collapse the sidebar', onClick: () => api.setRail(true) }, h(Ic, { i: 'panel' })));
  const cap = h(Captain, { c: captain, api, sel: selected === 'captain' });
  let inner;
  if (mode === 'rail') {
    const shown = missions.slice(0, 9);
    inner = h('div', { className: 'cs-rail' },
      h('span', { className: 'cs-wm', style: { background: workspace?.color || '#C7F33A', margin: '4px 0 8px' }, title: workspace?.name }),
      h('button', { className: 'cs-ib', 'data-tip': 'Expand ⌘\\', 'aria-label': 'Expand the sidebar', onClick: () => api.setRail(false) }, h(Ic, { i: 'panel' })),
      h('button', { className: 'cs-ib cs-rc', 'data-k': 1, 'data-cap': 1, 'data-tip': `Captain, ${(STATES[captain.state] || 'idle').toLowerCase()}`, onClick: () => props.onOpen?.('captain', 'captain') }, h(Helm, { s: captain.state || 'idle', size: 22 })),
      needs ? h('button', { className: 'cs-ib cs-rq', 'data-k': 1, 'data-tip': `${needs} need${needs > 1 ? '' : 's'} you`, onClick: () => api.setRail(false) }, h(Ic, { i: 'ask', s: 18 }), h('b', null, num(needs))) : null,
      h('span', { className: 'cs-rs' }),
      shown.map(m => h('button', { key: m.id, className: 'cs-ib', 'data-k': 1, 'data-tip': m.title, onClick: () => { api.setRail(false); api.toggle(m.id, true); } }, h(Ring, { m, c: count(m.agents), s: 16 }))),
      missions.length > 9 ? h('span', { className: 'cs-rn' }, '+' + (missions.length - 9)) : null,
      h('span', { style: { flex: 1 } }),
      h('button', { className: 'cs-ib', 'data-tip': 'Search ⌘K', 'aria-label': 'Search', onClick: openPal }, h(Ic, { i: 'search' })),
      h('span', { className: 'cs-rb', 'data-w': props.budget && props.budget.spent >= props.budget.cap * .8 ? 1 : 0 }, '$' + Math.round(props.budget?.spent || 0)));
  } else if (mode === 'sheet') inner = h(Sheet, { captain, needs, budget: props.budget, api, search: openPal }, h('div', { className: 'cs-sc' }, body), h(Footer, { api, dark }));
  else inner = h(Fragment, null, head, cap, h('div', { className: 'cs-sc' }, body), h(Footer, { api, dark }));
  return h('div', {
    ref: root, className: 'cs', 'data-theme': dark ? 'dark' : 'light', 'data-density': density, 'data-layout': mode, 'data-contained': contained ? '' : undefined, 'data-glass': glass > 0 ? '' : undefined,
    style: { '--a': accent, '--g': glass, '--w': width + 'px', ...props.style }, onKeyDown: nav,
  },
    mode === 'sheet' ? inner : h('nav', { className: 'cs-p', 'aria-label': 'Captain', 'data-rail': mode === 'rail' ? '' : undefined }, h('div', { key: mode, className: 'cs-in cs-fill' }, inner)),
    menu ? h(Menu, { m: menu, close: () => setMenu(null) }) : null,
    pal ? h(Palette, { api, close: closePal, out: pal === 2 }) : null);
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
        h('div', { className: 'cs-pr' }, h(Helm, { s: captain.state || 'idle', size: 22 }),
          h('span', { className: 'cs-mt' }, h('span', { className: 't' }, h('span', { key: captain.state, className: 'cs-in' }, STATES[captain.state] || 'Idle')), h('span', { className: 's' }, captain.line || '')),
          needs ? h('span', { className: 'cs-pn' }, h(Ic, { i: 'ask', s: 14 }), num(needs)) : null, h('span', { className: 'cs-pc' }, money(b.spent)),
          h('button', { className: 'cs-ib', 'aria-label': 'Search', onPointerDown: e => e.stopPropagation(), onClick: search }, h(Ic, { i: 'search' })))),
      h('div', { className: 'cs-sb' }, children)));
}

/* ---------- styles ---------- */
const GRAIN = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;
// colour tokens are registered, so a theme change crossfades instead of cutting
const TV = ['--cs-ink', '--cs-i2', '--cs-i3', '--cs-ln', '--cs-hv', '--cs-wl', '--cs-w1', '--cs-w2', '--cs-bg', '--cs-s1', '--cs-s2', '--cs-s3', '--cs-pop', '--cs-tk'];
export const CSS = `
${TV.map(v => `@property ${v}{syntax:'<color>';inherits:true;initial-value:transparent}`).join('')}
.cs{--cs-ink:#171717;--cs-i2:#6F6F6D;--cs-i3:#A2A2A0;--cs-ln:rgba(0,0,0,.07);--cs-hv:rgba(0,0,0,.05);--cs-wl:rgba(0,0,0,.045);--cs-w1:rgba(0,0,0,.1);--cs-w2:rgba(0,0,0,.07);--cs-bg:#F7F7F6;--cs-s1:rgba(255,255,255,.75);--cs-s2:rgba(0,0,0,.1);--cs-s3:rgba(0,0,0,.22);--cs-pop:#fff;--cs-tk:rgba(0,0,0,.12);--ws:inset 0 1px 2px var(--cs-w1),inset 0 0 0 .5px var(--cs-w2);--sh:inset 0 1px 0 var(--cs-s1),0 0 0 .5px var(--cs-s2),0 18px 54px -16px var(--cs-s3);--tip:#141414;--inv:#fff;--red:#D1432F;--amb:#A86200;--grn:#1E8A4C;--rh:32px;--spr:${SPRING};--bnc:${BOUNCE};
font:400 13px/1.35 var(--cs-font,Inter,ui-sans-serif,system-ui,-apple-system,'Segoe UI',sans-serif);color:var(--cs-ink);letter-spacing:-.006em;-webkit-font-smoothing:antialiased;font-feature-settings:'cv11','ss01','tnum';position:relative;height:100%;box-sizing:border-box;transition:${TV.map(v => v + ' .55s cubic-bezier(.3,.8,.2,1)').join(',')}}
.cs{--at:var(--a)}.cs[data-theme=dark]{--at:color-mix(in oklab,var(--a) 70%,#fff);--cs-ink:#EDEDEB;--cs-i2:#9D9D9A;--cs-i3:#62625F;--cs-ln:rgba(255,255,255,.07);--cs-hv:rgba(255,255,255,.055);--cs-wl:rgba(0,0,0,.3);--cs-w1:rgba(0,0,0,.55);--cs-w2:rgba(255,255,255,.06);--cs-bg:#171718;--cs-s1:rgba(255,255,255,.08);--cs-s2:rgba(255,255,255,.09);--cs-s3:rgba(0,0,0,.7);--cs-pop:#1F1F20;--cs-tk:rgba(255,255,255,.14);--tip:#000;--inv:#111;--red:#F0604B;--amb:#E0A040;--grn:#3DBB6E}
.cs[data-density=compact]{--rh:28px;font-size:12.5px}.cs[data-density=comfy]{--rh:36px;font-size:13.5px}
:where(.cs) *,:where(.cs) *::before,:where(.cs) *::after{box-sizing:border-box}
:where(.cs) :where(button,input){font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;outline:none;text-align:left;cursor:pointer;-webkit-tap-highlight-color:transparent}
:where(.cs) svg{flex:none;fill:currentColor}
.cs kbd{font:inherit;font-size:11px;color:var(--cs-i3);letter-spacing:.02em}
.cs-p{position:relative;height:100%;width:var(--w);border-radius:14px;overflow:hidden;background:color-mix(in srgb,var(--cs-bg) calc(100% - var(--g)*38%),transparent);box-shadow:var(--sh);transition:width .56s var(--spr)}
.cs[data-glass] :is(.cs-p,.cs-sh){-webkit-backdrop-filter:blur(calc(var(--g)*28px)) saturate(1.6);backdrop-filter:blur(calc(var(--g)*28px)) saturate(1.6)}
@media (prefers-reduced-transparency:reduce){.cs[data-glass] :is(.cs-p,.cs-sh){-webkit-backdrop-filter:none;backdrop-filter:none;background:var(--cs-bg)}}
.cs-p::before,.cs-sh::before{content:'';position:absolute;inset:0;pointer-events:none;background:${GRAIN};opacity:calc(.03 + var(--g)*.05);mix-blend-mode:overlay;border-radius:inherit}
.cs-p[data-rail]{width:60px;overflow:visible}
.cs-fill{position:relative;height:100%;width:var(--w);min-width:var(--w);display:flex;flex-direction:column}
.cs-p[data-rail] .cs-fill{width:60px;min-width:0}
.cs-in{animation:cs-in .42s var(--spr) backwards}
@keyframes cs-in{from{opacity:0;transform:translateY(3px)}}
.cs-hd{display:flex;align-items:center;gap:2px;padding:10px 8px 4px 10px}
.cs-ws{display:flex;align-items:center;gap:9px;flex:1;min-width:0;height:32px;padding:0 6px;border-radius:7px;transition:background .15s}
.cs-ws:hover,.cs-ws:focus-visible{background:var(--cs-hv)}
.cs-ws .n{font-weight:550;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cs-ws .cs-i{color:var(--cs-i3)}
.cs-wm{width:18px;height:18px;border-radius:5px;flex:none;box-shadow:inset 0 0 0 .5px rgba(0,0,0,.12),inset 0 1px 0 rgba(255,255,255,.35)}
.cs-ib{position:relative;display:grid;place-items:center;width:32px;height:32px;border-radius:8px;color:var(--cs-i2);transition:background .15s,color .15s,transform .5s var(--bnc)}
.cs-ib:hover,.cs-ib:focus-visible{background:var(--cs-hv);color:var(--cs-ink)}:is(.cs-ib,.cs-b,.cs-t,.cs-rt,.cs-mi,.cs-pi):active{transform:scale(.94);transition-duration:.15s,.15s,.07s}.cs-r:active{transform:scale(.985);transition-duration:.15s,.07s}
[data-tip]:hover::after{content:attr(data-tip);position:absolute;z-index:40;pointer-events:none;white-space:nowrap;padding:5px 9px;border-radius:7px;background:var(--tip);color:#fff;font-size:12px;font-weight:450;letter-spacing:0;animation:cs-tip .32s .28s var(--spr) both}
.cs-hd [data-tip]:hover::after{top:calc(100% + 6px);right:0}
.cs-rail [data-tip]:hover::after{left:calc(100% + 8px);top:50%;transform:translateY(-50%)}
.cs-ro [data-tip]:hover::after{left:50%;top:auto;bottom:calc(100% + 6px);transform:translateX(-50%)}
@keyframes cs-tip{from{opacity:0;translate:0 3px}}@keyframes cs-tipx{from{opacity:0;translate:-4px 0}}@keyframes cs-fade{from{opacity:0}}
.cs-rail [data-tip]:hover::after{animation-name:cs-tipx}
.cs-r{position:relative;display:flex;align-items:center;gap:10px;width:100%;min-height:var(--rh);padding:0 8px;border-radius:7px;transition:background .15s,transform .45s var(--bnc)}
.cs-r:hover,.cs-r:focus-visible,.cs-r[aria-current]{background:var(--cs-hv)}
.cs-cap{padding:4px 8px 6px}
.cs-cr{gap:9px;min-height:38px}
.cs-helm{display:block;flex:none;overflow:visible}.cs .cs-helm{color:var(--cs-ink)}.cs-helm .c,.cs-helm .k{fill:currentColor;transition:fill .35s}
.cs-helm[data-s=asking] :is(.c,.k0){fill:var(--at,var(--a,#2F5BFF))}.cs-helm[data-s=done] .c{fill:var(--grn,#1E8A4C)}.cs-helm[data-s=offline] .c{fill:none;stroke:currentColor;stroke-width:1.5;opacity:.5}.cs-helm[data-s=paused] .c{opacity:.6}
.cs-cn{font-weight:550}
.cs-st{display:inline-flex;align-items:center;gap:6px;color:var(--cs-i2);min-width:0;white-space:nowrap}
.cs-cap[data-s=asking] .cs-st{color:var(--at)}
.cs-el{margin-left:auto;color:var(--cs-i3);font-size:12px}
.cs-well{display:block;margin:2px 0 0;padding:8px 10px;border-radius:8px;background:var(--cs-wl);box-shadow:var(--ws);color:var(--cs-i2);font-size:12.5px;cursor:pointer}
.cs-line{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;animation:cs-type calc(var(--n)*20ms) steps(var(--n)) both}
@keyframes cs-type{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}
.cs-sc{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;padding:0 8px 10px;scrollbar-width:none}
.cs-sc::-webkit-scrollbar{display:none}
.cs-sec{margin-top:8px}
.cs-h{display:flex;align-items:center;gap:6px;width:100%;height:30px;padding:0 8px;color:var(--cs-i2);font-size:12.5px}
.cs-h b{font-weight:400;color:var(--cs-i3)}
.cs-hb{border-radius:7px;transition:background .15s}.cs-hb:hover,.cs-hb:focus-visible{background:var(--cs-hv)}
.cs-hb .cs-i{color:var(--cs-i3);transition:transform .2s}.cs-hb[aria-expanded=false] .cs-i{transform:rotate(-90deg)}
.cs-mt{display:flex;flex-direction:column;flex:1;min-width:0;gap:1px}
.cs-mt>*{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cs-mt .s{color:var(--cs-i3);font-size:12px}
.cs-mt .s .cs-mk{display:inline-block;vertical-align:-1px;margin:0 4px 0 0}
.cs-mt .s em{font-style:normal;color:var(--at)}.cs-mt .s i{font-style:normal;color:var(--red)}
.cs-mr,.cs-qr,.cs-hr{padding:6px 8px;align-items:center}
.cs-qr .t{white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.cs-mr .cs-rg{align-self:flex-start;margin-top:2px}
.cs-rg{display:block;flex:none;fill:none;stroke-width:1.6;stroke-linecap:round;overflow:visible}.cs-rg .tr{stroke:var(--cs-tk)}
.cs-rg .pr{stroke:var(--cs-ink);transition:stroke-dashoffset .8s var(--spr),stroke .3s}
.cs-rg[data-k=plan] .tr{stroke:var(--cs-i3);stroke-dasharray:2.4 2.31;animation:cs-dash 1.4s linear infinite}@keyframes cs-dash{to{stroke-dashoffset:-9.42}}
.cs-rg .dot{fill:var(--at);stroke:none;transform-box:fill-box;transform-origin:center;animation:cs-dot .5s var(--bnc) backwards}.cs-rg[data-k=failed] .dot{fill:var(--red)}@keyframes cs-dot{from{transform:scale(0)}}
.cs-rg .pz{stroke:var(--cs-i2);stroke-width:1.5}.cs-rg[data-k=done] :is(.pr,.ck){stroke:var(--grn)}.cs-rg .ck{stroke-width:1.5;stroke-linejoin:round;stroke-dasharray:1;animation:cs-draw .45s .15s var(--spr) backwards}@keyframes cs-draw{from{stroke-dashoffset:1}}
.cs-num{display:inline-block;animation:cs-num .42s var(--spr) backwards}@keyframes cs-num{from{opacity:0;transform:translateY(.5em)}}
.cs-sw{display:block;flex:none;margin-left:6px}
.cs-x{display:grid;grid-template-rows:0fr;transition:grid-template-rows .5s var(--spr)}
.cs-x>div{min-height:0;overflow:hidden}
.cs-m[data-open]>.cs-x,.cs-q[data-on]>.cs-x{grid-template-rows:1fr}
.cs-al{position:relative;overflow:auto;margin:2px 0 0 18px;scrollbar-width:none;mask-image:linear-gradient(#000 calc(100% - 10px),transparent)}
.cs-al::-webkit-scrollbar{display:none}
.cs-al>div{position:relative}
.cs-ag{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;gap:8px;height:${26}px;padding:0 8px;border-radius:6px;font-size:12px;transition:transform .6s var(--spr),background .15s,opacity .5s .3s}
.cs-ag[data-in]{animation:cs-row .42s var(--spr) backwards;animation-delay:calc(var(--i)*24ms + 60ms)}@keyframes cs-row{from{opacity:0;translate:0 -5px}}
.cs-ag.fin{animation:cs-fin 1s ease-out}@keyframes cs-fin{from{background:color-mix(in oklab,var(--grn) 20%,transparent)}}
.cs[data-density=compact] .cs-ag{height:24px}.cs[data-density=comfy] .cs-ag{height:30px}
.cs-ag:hover{background:var(--cs-hv)}
.cs-ag .n{flex:none;color:var(--cs-ink)}.cs-ag .w{flex:1;min-width:0;color:var(--cs-i3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cs-ag .d{color:var(--cs-i3);font-size:11.5px}
.cs-ag[data-s=done]{opacity:.55}.cs-ag[data-s=needs] .w{color:var(--at)}.cs-ag[data-s=failed] .w{color:var(--red)}
.cs-mc{display:flex;align-items:center;gap:2px;margin:2px 0 6px 18px;padding:0 2px}
.cs-t{display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 8px;border-radius:6px;color:var(--cs-i2);font-size:12px;transition:background .15s,color .15s,transform .5s var(--bnc)}
.cs-t:hover,.cs-t:focus-visible{background:var(--cs-hv);color:var(--cs-ink)}
.cs-cost{margin-left:auto;padding-right:6px;color:var(--cs-i3);font-size:12px}
.cs-sec{animation:cs-in .5s var(--spr) backwards}.cs-sec:nth-child(2){animation-delay:50ms}.cs-sec:nth-child(3){animation-delay:100ms}
.cs-q[data-new]>.cs-qr{animation:cs-wash 1.8s ease-out}@keyframes cs-wash{from{background:color-mix(in oklab,var(--a) 13%,transparent)}}
.cs-q[data-new] .cs-qr .cs-i{animation:cs-ring .7s .1s var(--bnc) backwards}@keyframes cs-ring{from{transform:scale(.4) rotate(-20deg);opacity:0}}
.cs-qr .cs-i{align-self:flex-start;margin-top:2px;color:var(--at)}
.cs-ago{align-self:flex-start;margin-top:1px;color:var(--cs-i3);font-size:12px}
.cs-qa{display:flex;align-items:center;gap:6px;padding:2px 8px 8px 32px}
.cs-b{height:28px;padding:0 11px;border-radius:6px;font-size:12.5px;background:var(--cs-wl);box-shadow:var(--ws);transition:filter .15s,transform .5s var(--bnc);white-space:nowrap;min-width:0;overflow:hidden;text-overflow:ellipsis}
.cs-b.pr{background:var(--cs-ink);color:var(--inv);box-shadow:inset 0 1px 0 rgba(255,255,255,.14)}
.cs-b:hover,.cs-b:focus-visible{filter:brightness(1.12)}
.cs[data-theme=light] .cs-b:not(.pr):hover,.cs[data-theme=light] .cs-b:not(.pr):focus-visible{filter:brightness(.96)}
.cs-ho{display:grid;place-items:center;width:14px;align-self:flex-start;margin-top:2px;color:var(--cs-i3)}
.cs-ho[data-o=failed]{color:var(--red)}.cs-ho[data-o=merged],.cs-ho[data-o=shipped]{color:var(--grn)}
.cs-more{color:var(--cs-i2);justify-content:space-between}
.cs-empty{padding:8px 10px 10px;color:var(--cs-i3);font-size:12.5px}
.cs-f{position:relative;padding:10px 12px 12px;display:flex;flex-direction:column;gap:10px;box-shadow:0 -.5px 0 var(--cs-ln)}
.cs-ro{display:flex;justify-content:space-between}
.cs-rt{position:relative;display:flex;flex-direction:column;align-items:center;gap:2px;min-width:26px;padding:4px 2px 2px;border-radius:6px;font-size:10.5px;color:var(--cs-i2);transition:background .15s,opacity .25s,transform .5s var(--bnc)}
.cs-rt:hover,.cs-rt:focus-visible{background:var(--cs-hv)}.cs-rt span{min-height:13px}.cs-rt.off{opacity:.3}
.cs-bu{display:flex;flex-direction:column;gap:6px;padding:2px 2px}
.cs-bt{display:flex;align-items:baseline;gap:2px;width:100%;color:var(--cs-i3);font-size:12px}
.cs-bt b{font-weight:550;color:var(--cs-ink);font-size:13px}
.cs-bw{margin-left:auto;color:var(--amb)}.cs-bu[data-w='2'] .cs-bw,.cs-bu[data-w='2'] b{color:var(--red)}
.cs-tr{display:block;width:100%;height:5px;border-radius:3px;background:var(--cs-wl);box-shadow:var(--ws);overflow:hidden}
.cs-tr i{display:block;height:100%;background:var(--cs-ink);opacity:.75;transform-origin:0;transition:transform .7s var(--spr),background .3s}
.cs-bu[data-w='1'] .cs-tr i{background:var(--amb);opacity:1}.cs-bu[data-w='2'] .cs-tr i{background:var(--red);opacity:1}
.cs-au{position:relative;display:grid;grid-template-columns:repeat(3,1fr);padding:2px;border-radius:8px;background:var(--cs-wl);box-shadow:var(--ws)}
.cs-au button{position:relative;z-index:1;height:26px;text-align:center;font-size:12px;color:var(--cs-i2);transition:color .2s}
.cs-au button[aria-checked=true]{color:var(--inv)}
.cs-au i{position:absolute;left:2px;top:2px;bottom:2px;width:calc((100% - 4px)/3);border-radius:6px;background:var(--cs-ink);box-shadow:inset 0 1px 0 rgba(255,255,255,.14),0 1px 2px rgba(0,0,0,.2);transition:transform .55s var(--bnc)}
.cs-sim{color:var(--cs-i3);font-size:11px;text-align:center;margin-top:-2px}
.cs-rail{display:flex;flex-direction:column;align-items:center;gap:2px;height:100%;padding:10px 0 12px}
.cs-rail .cs-ib{width:40px;height:40px;border-radius:10px}
.cs-rc{margin-top:6px}
.cs-rail>*{animation:cs-rin .46s var(--spr) backwards}${Array.from({ length: 16 }, (_, i) => `.cs-rail>:nth-child(${i + 1}){animation-delay:${i * 24}ms}`).join('')}@keyframes cs-rin{from{opacity:0;transform:translateX(-8px)}}
.cs-rq{color:var(--at)}.cs-rq b{position:absolute;right:4px;top:3px;font-size:10.5px;font-weight:550}
.cs-rs{width:20px;height:.5px;margin:6px 0;background:var(--cs-ln)}
.cs-rn,.cs-rb{color:var(--cs-i3);font-size:11px;padding:4px 0}.cs-rb[data-w='1']{color:var(--amb)}
.cs-mk .p1{display:none}.cs-mk.work .p1{display:inline}
.cs-mk.work .p0,.cs-mk.work .p1{animation:cs-ph .4s steps(1) infinite}.cs-mk.work .p1{animation-delay:-.2s}
@keyframes cs-ph{50%{opacity:0}}
.cs-mn{position:absolute;z-index:50;min-width:210px;padding:4px;border-radius:10px;background:var(--cs-pop);box-shadow:0 0 0 .5px rgba(0,0,0,.12),0 14px 36px -10px rgba(0,0,0,.3);animation:cs-pop .34s var(--spr) backwards;transform-origin:top left}
.cs[data-theme=dark] .cs-mn{box-shadow:0 0 0 .5px rgba(255,255,255,.1),0 14px 36px -8px rgba(0,0,0,.7)}
@keyframes cs-pop{from{opacity:0;transform:scale(.96) translateY(-3px)}}
.cs-mi{transition:background .12s,transform .45s var(--bnc)}
.cs-mi{display:flex;align-items:center;gap:9px;width:100%;height:30px;padding:0 9px;border-radius:6px;font-size:12.5px}
.cs-mi:hover,.cs-mi:focus-visible{background:var(--cs-hv)}.cs-mi>span:first-of-type{flex:1}.cs-mi .k{color:var(--cs-i3)}.cs-mi>.cs-i{color:var(--cs-i2)}
.cs-mn hr{border:0;height:.5px;background:var(--cs-ln);margin:4px 6px}
.cs-pal{position:fixed;inset:0;z-index:60;display:flex;justify-content:center;align-items:flex-start;padding:12vh 12px 12px;background:rgba(10,10,10,.18);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);animation:cs-fade .2s backwards}
.cs-pal.out{opacity:0;transition:opacity .16s}.cs-pal.out .cs-pb{transform:scale(.97) translateY(-4px);transition:transform .16s}
.cs[data-contained][data-layout=sheet] .cs-pal,.cs[data-contained] .cs-dim{position:absolute}
.cs-pb{width:min(560px,100%);max-height:min(520px,76vh);display:flex;flex-direction:column;border-radius:14px;background:var(--cs-pop);box-shadow:0 0 0 .5px rgba(0,0,0,.12),0 30px 80px -20px rgba(0,0,0,.4);overflow:hidden;animation:cs-pbin .44s var(--bnc) backwards}@keyframes cs-pbin{from{opacity:0;transform:translateY(-10px) scale(.965)}}
.cs-ps{display:flex;align-items:center;gap:10px;margin:10px;padding:0 12px;height:42px;cursor:text;color:var(--cs-i3)}
.cs-ps input{flex:1;min-width:0;height:100%;font-size:14px;color:var(--cs-ink);cursor:text}.cs-ps input::placeholder{color:var(--cs-i3)}
.cs-pl{overflow:auto;padding:0 6px 6px;scrollbar-width:thin}
.cs-pg{padding:10px 10px 4px;color:var(--cs-i3);font-size:12px}
.cs-pi{display:flex;align-items:center;gap:10px;width:100%;height:34px;padding:0 10px;border-radius:7px;animation:cs-row .36s var(--spr) backwards;animation-delay:calc(var(--i)*16ms + 70ms);transition:background .1s,transform .45s var(--bnc)}
.cs-pi[aria-selected=true]{background:var(--cs-hv)}
.cs-pi .ic{display:grid;place-items:center;width:16px;flex:none;color:var(--cs-i2)}.cs-pi .l,.cs-pi .k{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cs-pi .l{flex:0 1 auto;min-width:0}.cs-pi .k{flex:1 1 0;min-width:0;text-align:right;color:var(--cs-i3);font-size:12px}
.cs-pf{display:flex;gap:16px;padding:9px 16px;color:var(--cs-i3);font-size:12px;box-shadow:0 -.5px 0 var(--cs-ln)}
.cs[data-layout=sheet]{position:fixed;inset:0;z-index:40;pointer-events:none}
.cs[data-layout=sheet][data-contained]{position:absolute}
.cs-dim{position:fixed;inset:0;background:rgba(0,0,0,.28);opacity:0;transition:opacity .3s;pointer-events:none}
.cs-dim[data-on]{opacity:1;pointer-events:auto}
.cs-sh{position:absolute;left:0;right:0;bottom:0;height:92%;display:flex;flex-direction:column;pointer-events:auto;border-radius:18px 18px 0 0;background:color-mix(in srgb,var(--cs-bg) calc(100% - var(--g)*30%),transparent);box-shadow:var(--sh);transition:transform .6s var(--spr);will-change:transform}
.cs-sh.cs-drag{transition:none}
.cs-peek{flex:none;height:70px;padding:0 14px;touch-action:none;cursor:grab;user-select:none}
.cs-grab{display:block;width:36px;height:4px;margin:7px auto 9px;border-radius:2px;background:var(--cs-i3);opacity:.6}
.cs-pr{display:flex;align-items:center;gap:10px}
.cs-pr .t{display:flex;align-items:center;gap:6px;font-weight:550}
.cs-pn{display:inline-flex;align-items:center;gap:4px;color:var(--at);font-weight:550}
.cs-pc{color:var(--cs-i2);font-size:12.5px}
.cs-sb{flex:1;min-height:0;display:flex;flex-direction:column}
.cs[data-layout=sheet] .cs-r,.cs[data-layout=sheet] .cs-b,.cs[data-layout=sheet] .cs-t,.cs[data-layout=sheet] .cs-ib,.cs[data-layout=sheet] .cs-au button{min-height:44px}
.cs[data-layout=sheet] .cs-rt{min-width:36px;min-height:44px}
@media (prefers-reduced-motion:reduce){.cs,.cs *{animation:none!important;transition:none!important}}
`;
export default CaptainSidebar;
