/*! captain-sidebar 0.1.0 · MIT · https://github.com/jawadjalal/sidebar
   A sidebar for talking to one Captain: an agent that plans the work and runs swarms of agents.
   One file, React only. The CSS and the pixel icons are inside. */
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
const E = '..............';
const I = {
  search: P(`${E}/...######...../..##....##..../.##......##.../.##......##.../.##......##.../.##......##.../..##....##..../...#######..../........###.../.........###../..........###./${E}/${E}`),
  panel: P(`${E}/.############./.############./.##+.##....##./.##.+##....##./.##+.##....##./.##.+##....##./.##+.##....##./.##.+##....##./.##+.##....##./.############./.############./${E}/${E}`),
  updown: P(`${E}/......##....../.....####...../....##..##..../...##....##.../${E}/${E}/${E}/${E}/...##....##.../....##..##..../.....####...../......##....../${E}`),
  chev: P(`${E}/${E}/${E}/${E}/...##....##.../....##..##..../.....####...../......##....../${E}/${E}/${E}/${E}/${E}/${E}`),
  more: P(`${E}/${E}/${E}/${E}/${E}/${E}/.##...##...##./.##...##...##./${E}/${E}/${E}/${E}/${E}/${E}`),
  plus: P(`${E}/${E}/......##....../......##....../......##....../......##....../..##########../..##########../......##....../......##....../......##....../......##....../${E}/${E}`),
  check: P(`${E}/${E}/${E}/...........##./..........###./.........###../.##.....###.../.###...###..../..###.###...../...#####....../....###......./.....#......../${E}/${E}`),
  x: P(`${E}/${E}/${E}/...##....##.../...###..###.../....######..../.....####...../.....####...../....######..../...###..###.../...##....##.../${E}/${E}/${E}`),
  ask: P(`${E}/....######..../...########.../..###....###../..##.....###../.........###../.......####.../......###...../......##....../......##....../${E}/......##....../......##....../${E}`),
  stamp: P(`${E}/.....####...../.....####...../.....####...../......##....../......##....../...########.../..##########../..##++++++##../..##########../${E}/.############./.############./${E}`),
  clash: P(`${E}/.....#......../....##......../...#########../..##########../...#########../....##......../.....#..#...../........##..../..#########.../..##########../..#########.../........##..../........#.....`),
  pause: P(`${E}/${E}/...###..###.../...###..###.../...###..###.../...###..###.../...###..###.../...###..###.../...###..###.../...###..###.../...###..###.../...###..###.../${E}/${E}`),
  play: P(`${E}/${E}/...##........./...####......./...######...../...########.../...#########../...#########../...########.../...######...../...####......./...##........./${E}/${E}`),
  stop: P(`${E}/${E}/${E}/...########.../...########.../...########.../...########.../...########.../...########.../...########.../...########.../${E}/${E}/${E}`),
  warn: P(`${E}/......##....../......##....../.....####...../....##..##..../....##..##..../...###..###.../...###..###.../..##########../..####..####../.############./.############./${E}/${E}`),
  clock: P(`${E}/....######..../..##########../.####....####./.###..##..###./###...##...###/###...####.###/###...####.###/###........###/.###......###./.####....####./..##########../....######..../${E}`),
};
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
  captain: P(`.......##......./.......##......./..#....##....#../...#...##...#.../....#.####.#..../.....######...../....###++###..../#######++#######/#######++#######/....###++###..../.....######...../....#.####.#..../...#...##...#.../..#....##....#../.......##......./.......##.......`),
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

function Ic({ i, s = 14 }) {
  const r = I[i], [a, b] = paths(r, 0);
  return h('svg', { className: 'cs-i', width: s, height: s, viewBox: `0 0 ${r[0].length} ${r.length}`, shapeRendering: 'crispEdges', 'aria-hidden': true }, h('path', { d: a }), b && h('path', { d: b, opacity: .5 }));
}
const Mark = memo(function Mark({ type, work, s = 14 }) {
  const cap = type === 'captain', t = cap ? [0, 'captain'] : typeOf(type), r = MK[t[1]], [a, d0] = paths(r, 0), d1 = paths(r, 1)[1];
  return h('svg', { className: 'cs-mk' + (work ? ' work' : ''), width: s, height: s, viewBox: '0 0 16 16', shapeRendering: 'crispEdges', style: cap ? null : { color: t[2] }, 'aria-hidden': true },
    h('path', { d: a }), h('path', { className: 'p0', d: d0 }), h('path', { className: 'p1', d: d1 }));
});

/* ---------- the Captain's states: twelve pixels of motion each, a pure function of time ---------- */
export const STATES = { idle: 'Idle', thinking: 'Thinking', planning: 'Planning', delegating: 'Delegating', waiting: 'Waiting on agents', asking: 'Waiting on you', reviewing: 'Reviewing', merging: 'Merging', done: 'Done', paused: 'Paused', offline: 'Offline' };
function cells(s, t) {
  const c = [], sq = (x, y, w = 2, hh = 2) => { for (let i = 0; i < w; i++) for (let j = 0; j < hh; j++) c.push(x + i, y + j); };
  if (s === 'thinking') [1, 5, 9].forEach((y, i) => sq(1, y, 3 + Math.round(7 * (.5 + .5 * Math.sin(t / 300 + i * 2.1))), 2));
  else if (s === 'planning') { const k = (t % 2400) / 2400; [1, 5, 9].forEach((y, i) => { sq(0, y); sq(4, y, Math.round(8 * Math.min(1, Math.max(0, k * 1.7 - i * .3))), 2); }); }
  else if (s === 'delegating') { sq(5, 5); const d = Math.round(5 * ((t % 900) / 900)); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, y]) => sq(5 + x * d, 5 + y * d)); }
  else if (s === 'waiting') { const k = Math.floor((t % 2400) / 600); [[0, 0], [10, 0], [10, 10], [0, 10]].forEach(([x, y], i) => { if (i <= k) sq(x, y); }); sq(5, 5); }
  else if (s === 'reviewing') { for (let x = 1; x <= 10; x++) c.push(x, 0, x, 11); for (let y = 1; y <= 10; y++) c.push(1, y, 10, y); sq(3, 2 + Math.floor((t % 1600) / 200), 6, 1); }
  else if (s === 'merging') { const x = Math.round(5 * Math.min(1, ((t % 1400) / 1400) * 1.4)); sq(x, 5); sq(10 - x, 5); }
  else if (s === 'done') { [[0, 6], [1, 7], [2, 8], [3, 9], [4, 8], [5, 7], [6, 6], [7, 5], [8, 4], [9, 3], [10, 2]].slice(0, Math.ceil(t / 30)).forEach(([x, y]) => sq(x, y)); }
  else if (s === 'asking') { for (let x = 1; x <= 10; x++) c.push(x, 1, x, 8); for (let y = 2; y <= 7; y++) c.push(0, y, 11, y); c.push(2, 9, 3, 9, 2, 10); const k = Math.floor(t / 400) % 4; [3, 5, 7].forEach((x, i) => { if (i < k) sq(x, 4, 2, 2); }); }
  else if (s === 'paused') { sq(2, 1, 3, 10); sq(7, 1, 3, 10); }
  else if (s === 'offline') { for (let x = 1; x <= 10; x++) c.push(x, 1, x, 10); for (let y = 2; y <= 9; y++) c.push(1, y, 10, y); }
  else sq(5, 5);
  let d = '';
  for (let i = 0; i < c.length; i += 2) if (c[i] >= 0 && c[i + 1] >= 0 && c[i] < 12 && c[i + 1] < 12) d += `M${c[i]} ${c[i + 1]}h1v1h-1z`;
  return d;
}
const MOVING = { asking: 1, thinking: 1, planning: 1, delegating: 1, waiting: 1, reviewing: 1, merging: 1, done: 1 };
function StateGlyph({ s }) {
  const ref = useRef(null);
  useLE(() => {
    const el = ref.current, t0 = performance.now();
    let last = '';
    const paint = now => { const d = cells(s, still() ? (s === 'done' ? 1e4 : 0) : Math.floor(now / PX) * PX - Math.floor(t0 / PX) * PX); if (d !== last) el.setAttribute('d', last = d); };
    paint(t0);
    if (!MOVING[s] || still()) return;
    let n = 0;
    return onTick(now => { if (s === 'done' && ++n > 24) return; paint(now); });
  }, [s]);
  return h('svg', { className: 'cs-sg', 'data-s': s, width: 12, height: 12, viewBox: '0 0 12 12', shapeRendering: 'crispEdges', 'aria-hidden': true }, h('path', { ref }));
}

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

/* ---------- the swarm: one cell per agent, up to 36, then each cell is a share of the swarm ---------- */
const Swarm = memo(function Swarm({ agents, c, dark, accent }) {
  const ref = useRef(null), n = agents.length;
  const k = Math.min(n, 36), rows = n > 8 ? 3 : n > 3 ? 2 : 1, cols = Math.ceil(k / rows), W = cols * 6 - 2, H = rows * 6 - 2;
  const key = useMemo(() => { let v = ''; for (const a of agents) v += a.state[0] + a.type; return v; }, [agents]);
  const list = useMemo(() => {
    const s = agents.slice().sort((a, b) => SO[a.state] - SO[b.state]);
    return Array.from({ length: k }, (_, i) => s[Math.floor((i + .5) * n / k)]);
  }, [key]);
  useLE(() => {
    const cv = ref.current; if (!cv) return;
    const r = Math.min(2, window.devicePixelRatio || 1), x = cv.getContext('2d'), [done, idle, red] = PAL[dark ? 'dark' : 'light'];
    cv.width = W * r; cv.height = H * r; x.scale(r, r);
    let ph = -1;
    const draw = t => {
      const p = still() ? 0 : Math.floor(t / (PX * 2)) % 2;
      if (p === ph) return; ph = p;
      x.clearRect(0, 0, W, H);
      list.forEach((a, i) => {
        const col = Math.floor(i / rows), row = i % rows, st = a.state;
        x.globalAlpha = st === 'working' && (i + p) % 2 ? .45 : 1;
        x.fillStyle = st === 'done' ? done : st === 'needs' ? accent : st === 'failed' ? red : st === 'working' ? typeOf(a.type)[2] : idle;
        x.fillRect(col * 6, row * 6, 4, 4);
      });
    };
    draw(performance.now());
    return c.working ? onTick(draw) : undefined;
  }, [list, dark, accent, W, H]);
  return n ? h('canvas', { ref, className: 'cs-sw', style: { width: W, height: H }, 'aria-hidden': true }) : null;
});

/* ---------- rows ---------- */
const AgentRow = memo(function AgentRow({ a, y, api }) {
  return h('button', { className: 'cs-ag', 'data-s': a.state, style: { transform: `translateY(${y}px)` }, tabIndex: -1, onClick: () => api.p.onSelect?.('agent', a.id) },
    h(Mark, { type: a.type, work: a.state === 'working', s: 12 }), h('span', { className: 'n' }, a.name || a.id),
    h('span', { className: 'w' }, a.state === 'working' || a.state === 'needs' ? a.step || WORD[a.state] : WORD[a.state]), h('span', { className: 'd' }, a.ms != null ? dur(a.ms) : ''));
});
function AgentList({ agents, api }) {
  const [top, setTop] = useState(0), rh = api.rh, n = agents.length, win = n > 30;
  const s = win ? Math.max(0, Math.floor(top / rh) - 4) : 0, e = win ? Math.min(n, s + 16) : n;
  return h('div', { className: 'cs-al', style: { height: Math.min(n, 8) * rh }, onScroll: win ? ev => setTop(ev.currentTarget.scrollTop) : undefined },
    h('div', { style: { height: n * rh } }, agents.slice(s, e).map((a, i) => h(AgentRow, { key: a.id, a, y: (s + i) * rh, api }))));
}
function MissionBody({ m, api }) {
  const sorted = useMemo(() => m.agents.slice().sort((a, b) => ORD[a.state] - ORD[b.state]), [m.agents]);
  const act = a => api.p.onMissionAction?.(m.id, a);
  return h(Fragment, null, sorted.length ? h(AgentList, { agents: sorted, api }) : h('div', { className: 'cs-empty' }, 'The Captain is still planning this one.'),
    h('div', { className: 'cs-mc' },
      h('button', { className: 'cs-t', 'data-k': 1, onClick: () => act(m.paused ? 'resume' : 'pause') }, h(Ic, { i: m.paused ? 'play' : 'pause', s: 12 }), m.paused ? 'Resume' : 'Pause'),
      h('button', { className: 'cs-t', 'data-k': 1, onClick: () => act('add') }, h(Ic, { i: 'plus', s: 12 }), 'Agents'),
      h('button', { className: 'cs-t', 'data-k': 1, onClick: () => act('stop') }, h(Ic, { i: 'stop', s: 12 }), 'Stop'),
      h('span', { className: 'cs-cost' }, money(m.cost))));
}
const MissionRow = memo(function MissionRow({ m, open, sel, api, dark, accent }) {
  const c = useMemo(() => count(m.agents), [m.agents]), shown = useLatch(open, 320);
  const st = m.paused ? 'paused' : m.state;
  return h('div', { className: 'cs-m', 'data-open': open ? '' : undefined },
    h('button', { className: 'cs-r cs-mr', 'data-k': 1, 'data-m': m.id, 'aria-expanded': open, 'aria-current': sel || undefined, onClick: () => api.toggle(m.id), onContextMenu: e => { e.preventDefault(); api.menu(m, e.clientX, e.clientY); } },
      h(StateGlyph, { s: st }),
      h('span', { className: 'cs-mt' }, h('span', { className: 't' }, m.title),
        h('span', { className: 's' }, st === 'done' ? `Done, ${c.n} agents` : c.n ? `${c.n} agents, ${c.done} done` : STATES[st] || '',
          c.needs ? h('em', null, `, ${c.needs} need${c.needs > 1 ? '' : 's'} you`) : null, c.failed ? h('i', null, `, ${c.failed} retrying`) : null)),
      h(Swarm, { agents: m.agents, c, dark, accent })),
    h('div', { className: 'cs-x' }, h('div', null, shown ? h(MissionBody, { m, api }) : null)));
}, (a, b) => a.open === b.open && a.sel === b.sel && a.dark === b.dark && a.accent === b.accent && (a.m === b.m || (!b.open && sig(a.m) === sig(b.m))));
const QK = { question: 'ask', approval: 'stamp', conflict: 'clash' };
function QueueItem({ q, on, api, out }) {
  const p = api.p, done = a => api.resolve(q, a), mission = (p.missions || []).find(m => m.id === q.mission);
  let acts;
  if (q.kind === 'approval') acts = [['Approve', 'approve', 1], ['Deny', 'deny']];
  else if (q.kind === 'conflict') acts = [[`Keep ${q.from ? q.from.id : 'first'}`, 'a', 1], [`Keep ${q.vs ? q.vs.id : 'second'}`, 'b']];
  else acts = (q.options || ['Yes', 'No']).slice(0, 2).map((o, i) => [o, o, !i]);
  return h('div', { className: 'cs-q' + (out ? ' out' : ''), 'data-on': on ? '' : undefined },
    h('button', { className: 'cs-r cs-qr', 'data-k': 1, onClick: () => on ? p.onOpen?.('queue', q.id) : api.setQ(q.id) },
      h(Ic, { i: QK[q.kind] || 'ask' }),
      h('span', { className: 'cs-mt' }, h('span', { className: 't' }, q.title),
        h('span', { className: 's' }, q.from ? h(Mark, { type: q.from.type, s: 10 }) : null, q.from ? q.from.id : 'Captain', q.vs ? h(Fragment, null, ' and ', h(Mark, { type: q.vs.type, s: 10 }), q.vs.id) : null, mission ? `, ${mission.title}` : '')),
      q.at ? h('span', { className: 'cs-ago' }, ago(q.at)) : null),
    h('div', { className: 'cs-x' }, h('div', null, h('div', { className: 'cs-qa' },
      acts.map(([l, a, pr]) => h('button', { key: a, className: pr ? 'cs-b pr' : 'cs-b', 'data-k': 1, tabIndex: on ? 0 : -1, onClick: () => done(a) }, l))))));
}
const OUT = { merged: 'check', shipped: 'check', stopped: 'stop', failed: 'warn' };
function Hist({ x, api, sel }) {
  return h('button', { className: 'cs-r cs-hr', 'data-k': 1, 'aria-current': sel || undefined, onClick: () => api.p.onSelect?.('history', x.id) },
    h('span', { className: 'cs-ho', 'data-o': x.outcome }, h(Ic, { i: OUT[x.outcome] || 'check', s: 12 })),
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
      h(Mark, { type: 'captain', work: BUSY[s], s: 18 }), h('span', { className: 'cs-cn' }, c.name || 'Captain'),
      h('span', { className: 'cs-st' }, h(StateGlyph, { s }), h('span', { key: s, className: 'cs-in' }, STATES[s] || s)),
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
      it.icon || null, h('span', null, it.label), it.sub != null ? h('span', { className: 'k' }, it.sub) : null, it.on ? h(Ic, { i: 'check', s: 12 }) : null)
      : h('hr', { key: i })));
}
function Palette({ api, close }) {
  const [q, setQ] = useState(''), [ix, setIx] = useState(0), p = api.p, list = useRef(null);
  const items = useMemo(() => {
    const w = q.toLowerCase().split(/\s+/).filter(Boolean), hit = s => w.every(x => s.toLowerCase().includes(x)), out = [];
    const add = (g, arr, lim) => { let n = 0; for (const it of arr) { if (n >= lim) break; if (hit(it.label + ' ' + (it.sub || ''))) { out.push({ ...it, g }); n++; } } };
    add('Needs you', (p.queue || []).map(x => ({ label: x.title, sub: x.from ? x.from.id : '', icon: h(Ic, { i: QK[x.kind] }), run: () => { api.setQ(x.id); p.onOpen?.('queue', x.id); } })), 4);
    add('Missions', (p.missions || []).map(m => ({ label: m.title, sub: `${m.agents.length} agents`, icon: h(StateGlyph, { s: m.paused ? 'paused' : m.state }), run: () => { api.toggle(m.id, true); p.onSelect?.('mission', m.id); } })), w.length ? 6 : 4);
    add('History', (p.history || []).map(x => ({ label: x.title, sub: x.outcome, icon: h(Ic, { i: OUT[x.outcome] || 'check', s: 12 }), run: () => p.onSelect?.('history', x.id) })), w.length ? 6 : 3);
    if (w.length) { const ag = []; for (const m of p.missions || []) for (const a of m.agents) if (ag.length < 40) ag.push({ label: a.name || a.id, sub: `${typeOf(a.type)[0]}, ${m.title}`, icon: h(Mark, { type: a.type, s: 12 }), run: () => p.onSelect?.('agent', a.id) }); add('Agents', ag, 5); }
    add('Actions', [
      { label: 'Open the Captain', sub: '⌘J', icon: h(Mark, { type: 'captain', s: 12 }), run: () => p.onOpen?.('captain', 'captain') },
      { label: 'Pause every swarm', icon: h(Ic, { i: 'pause', s: 12 }), run: () => p.onMissionAction?.('*', 'pause') },
      { label: 'Resume every swarm', icon: h(Ic, { i: 'play', s: 12 }), run: () => p.onMissionAction?.('*', 'resume') },
      ...['ask', 'risk', 'full'].map(a => ({ label: 'Autonomy: ' + AUTO[a], icon: h(Ic, { i: 'stamp', s: 12 }), run: () => p.onAutonomyChange?.(a) })),
      { label: 'Collapse the sidebar', sub: '⌘\\', icon: h(Ic, { i: 'panel', s: 12 }), run: () => api.setRail(true) },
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
  return h('div', { className: 'cs-pal', onPointerDown: e => { if (e.target === e.currentTarget) close(); } },
    h('div', { className: 'cs-pb', role: 'dialog', 'aria-label': 'Search' },
      h('label', { className: 'cs-well cs-ps' }, h(Ic, { i: 'search' }), h('input', { autoFocus: true, value: q, onChange: e => setQ(e.target.value), onKeyDown: key, placeholder: 'Search missions, agents and history', 'aria-label': 'Search' })),
      h('div', { className: 'cs-pl', ref: list, role: 'listbox' }, items.length ? items.map((it, i) => {
        const head = it.g !== g ? (g = it.g, h('div', { key: 'g' + i, className: 'cs-pg' }, it.g)) : null;
        return h(Fragment, { key: i }, head, h('button', { className: 'cs-pi', role: 'option', 'aria-selected': i === ix, 'data-a': i === ix ? '' : undefined, onPointerMove: () => setIx(i), onClick: () => { it.run(); close(); } },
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
  const [qa, setQ] = useState(null), [qAll, setQAll] = useState(false), [out, setOut] = useState({}), [menu, setMenu] = useState(null), [pal, setPal] = useState(false), [hist, setHist] = useState(false);
  useEffect(() => setRail(layout === 'rail'), [layout]);
  const mode = layout === 'sheet' || (layout === 'auto' && phone && !contained) ? 'sheet' : rail ? 'rail' : 'panel';
  Object.assign(api, {
    p: props, root, setQ, setMenu, rh: { compact: 24, regular: 26, comfy: 30 }[density] || 26,
    setRail: v => { setRail(v); props.onLayoutChange?.(v ? 'rail' : 'panel'); },
    toggle: (id, v) => setOpen(o => ({ ...o, [id]: v ?? !o[id] })),
    resolve: (q, a) => { setOut(o => ({ ...o, [q.id]: 1 })); setTimeout(() => { props.onResolve?.(q, a); setOut(o => { const n = { ...o }; delete n[q.id]; return n; }); }, 220); },
    menu: (m, x, y) => {
      const R = root.current.getBoundingClientRect(), act = a => props.onMissionAction?.(m.id, a);
      setMenu({ x: Math.min(x - R.left, R.width - 220), y: Math.min(y - R.top, R.height - 200), items: [
        { label: 'Open', icon: h(Ic, { i: 'chev', s: 12 }), run: () => props.onOpen?.('mission', m.id) },
        { label: m.paused ? 'Resume the swarm' : 'Pause the swarm', icon: h(Ic, { i: m.paused ? 'play' : 'pause', s: 12 }), run: () => act(m.paused ? 'resume' : 'pause') },
        { label: 'Add agents', icon: h(Ic, { i: 'plus', s: 12 }), sub: m.agents.length, run: () => act('add') }, null,
        { label: 'Stop the mission', icon: h(Ic, { i: 'stop', s: 12 }), run: () => act('stop') }] });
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
      if (c === 'k') { e.preventDefault(); setPal(v => !v); }
      else if (c === 'j') { e.preventDefault(); root.current.querySelector('[data-cap]')?.focus(); api.p.onOpen?.('captain', 'captain'); }
      else if (c === '\\') { e.preventDefault(); api.setRail(mode !== 'rail'); }
    };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  }, [hotkeys, mode]);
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
    queue.length ? h('section', { className: 'cs-sec' }, h('div', { className: 'cs-h' }, 'Needs you', h('b', null, needs)),
      (qAll ? queue : queue.slice(0, 4)).map(q => h(QueueItem, { key: q.id, q, on: q.id === activeQ, api, out: out[q.id] })),
      queue.length > 4 ? h('button', { className: 'cs-r cs-more', 'data-k': 1, onClick: () => setQAll(v => !v) }, qAll ? 'Show fewer' : `Show ${queue.length - 4} more`) : null) : null,
    h('section', { className: 'cs-sec' }, h('div', { className: 'cs-h' }, 'Missions', h('b', null, missions.length || '')),
      missions.length ? missions.map(m => h(MissionRow, { key: m.id, m, open: !!open[m.id], sel: selected === m.id, api, dark, accent })) : h('div', { className: 'cs-empty' }, 'No missions yet. Tell the Captain what you need.')),
    history.length ? h('section', { className: 'cs-sec' },
      h('button', { className: 'cs-h cs-hb', 'data-k': 1, 'aria-expanded': hist, onClick: () => setHist(v => !v) }, 'History', h('b', null, history.length), h(Ic, { i: 'chev', s: 12 })),
      hist ? h(Fragment, null, history.slice(0, 6).map(x => h(Hist, { key: x.id, x, api, sel: selected === x.id })),
        history.length > 6 ? h('button', { className: 'cs-r cs-more', 'data-k': 1, onClick: () => setPal(true) }, `Search all ${history.length}`, h('kbd', null, '⌘K')) : null) : null) : null);
  const head = h('div', { className: 'cs-hd' },
    h('button', { className: 'cs-ws', 'data-k': 1, onClick: e => { if (!props.workspaces) return; const r = e.currentTarget.getBoundingClientRect(), R = root.current.getBoundingClientRect(); setMenu({ x: r.left - R.left, y: r.bottom - R.top + 4, items: props.workspaces.map(w => ({ label: w.name, on: w.name === workspace?.name, run: () => props.onWorkspace?.(w) })) }); } },
      h('span', { className: 'cs-wm', style: { background: workspace?.color || '#C7F33A' } }), h('span', { className: 'n' }, workspace?.name || 'Workspace'), props.workspaces ? h(Ic, { i: 'updown', s: 12 }) : null),
    h('button', { className: 'cs-ib', 'data-tip': 'Search ⌘K', 'aria-label': 'Search', onClick: () => setPal(true) }, h(Ic, { i: 'search' })),
    mode === 'sheet' ? null : h('button', { className: 'cs-ib', 'data-tip': 'Collapse ⌘\\', 'aria-label': 'Collapse the sidebar', onClick: () => api.setRail(true) }, h(Ic, { i: 'panel' })));
  const cap = h(Captain, { c: captain, api, sel: selected === 'captain' });
  let inner;
  if (mode === 'rail') {
    const shown = missions.slice(0, 9);
    inner = h('div', { className: 'cs-rail' },
      h('span', { className: 'cs-wm', style: { background: workspace?.color || '#C7F33A', margin: '4px 0 8px' }, title: workspace?.name }),
      h('button', { className: 'cs-ib', 'data-tip': 'Expand ⌘\\', 'aria-label': 'Expand the sidebar', onClick: () => api.setRail(false) }, h(Ic, { i: 'panel' })),
      h('button', { className: 'cs-ib cs-rc', 'data-k': 1, 'data-cap': 1, 'data-tip': `Captain, ${(STATES[captain.state] || '').toLowerCase()}`, onClick: () => props.onOpen?.('captain', 'captain') }, h(Mark, { type: 'captain', work: BUSY[captain.state], s: 18 }), h(StateGlyph, { s: captain.state || 'idle' })),
      needs ? h('button', { className: 'cs-ib cs-rq', 'data-k': 1, 'data-tip': `${needs} need${needs > 1 ? '' : 's'} you`, onClick: () => api.setRail(false) }, h(Ic, { i: 'ask' }), h('b', null, needs)) : null,
      h('span', { className: 'cs-rs' }),
      shown.map(m => h('button', { key: m.id, className: 'cs-ib', 'data-k': 1, 'data-tip': m.title, onClick: () => { api.setRail(false); api.toggle(m.id, true); } }, h(StateGlyph, { s: m.paused ? 'paused' : m.state }))),
      missions.length > 9 ? h('span', { className: 'cs-rn' }, '+' + (missions.length - 9)) : null,
      h('span', { style: { flex: 1 } }),
      h('button', { className: 'cs-ib', 'data-tip': 'Search ⌘K', 'aria-label': 'Search', onClick: () => setPal(true) }, h(Ic, { i: 'search' })),
      h('span', { className: 'cs-rb', 'data-w': props.budget && props.budget.spent >= props.budget.cap * .8 ? 1 : 0 }, '$' + Math.round(props.budget?.spent || 0)));
  } else if (mode === 'sheet') inner = h(Sheet, { captain, needs, budget: props.budget, api, search: () => setPal(true) }, h('div', { className: 'cs-sc' }, body), h(Footer, { api, dark }));
  else inner = h(Fragment, null, head, cap, h('div', { className: 'cs-sc' }, body), h(Footer, { api, dark }));
  return h('div', {
    ref: root, className: 'cs', 'data-theme': dark ? 'dark' : 'light', 'data-density': density, 'data-layout': mode, 'data-contained': contained ? '' : undefined, 'data-glass': glass > 0 ? '' : undefined,
    style: { '--a': accent, '--g': glass, '--w': width + 'px', ...props.style }, onKeyDown: nav,
  },
    mode === 'sheet' ? inner : h('nav', { className: 'cs-p', 'aria-label': 'Captain', 'data-rail': mode === 'rail' ? '' : undefined }, h('div', { key: mode, className: 'cs-in cs-fill' }, inner)),
    menu ? h(Menu, { m: menu, close: () => setMenu(null) }) : null,
    pal ? h(Palette, { api, close: () => setPal(false) }) : null);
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
        h('div', { className: 'cs-pr' }, h(Mark, { type: 'captain', work: BUSY[captain.state], s: 18 }),
          h('span', { className: 'cs-mt' }, h('span', { className: 't' }, h(StateGlyph, { s: captain.state || 'idle' }), ' ', STATES[captain.state] || 'Idle'), h('span', { className: 's' }, captain.line || '')),
          needs ? h('span', { className: 'cs-pn' }, h(Ic, { i: 'ask', s: 12 }), needs) : null, h('span', { className: 'cs-pc' }, money(b.spent)),
          h('button', { className: 'cs-ib', 'aria-label': 'Search', onPointerDown: e => e.stopPropagation(), onClick: search }, h(Ic, { i: 'search' })))),
      h('div', { className: 'cs-sb' }, children)));
}

/* ---------- styles ---------- */
const GRAIN = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;
export const CSS = `
.cs{--ink:#171717;--i2:#6F6F6D;--i3:#A2A2A0;--ln:rgba(0,0,0,.07);--hv:rgba(0,0,0,.05);--wl:rgba(0,0,0,.045);--ws:inset 0 1px 2px rgba(0,0,0,.1),inset 0 0 0 .5px rgba(0,0,0,.07);--gl:247,247,246;--sh:inset 0 1px 0 rgba(255,255,255,.75),0 0 0 .5px rgba(0,0,0,.1),0 18px 50px -18px rgba(0,0,0,.22);--pop:#fff;--tip:#141414;--inv:#fff;--red:#D1432F;--amb:#A86200;--rh:32px;
font:400 13px/1.35 var(--cs-font,Inter,ui-sans-serif,system-ui,-apple-system,'Segoe UI',sans-serif);color:var(--ink);letter-spacing:-.006em;-webkit-font-smoothing:antialiased;font-feature-settings:'cv11','ss01','tnum';position:relative;height:100%;box-sizing:border-box}
.cs{--at:var(--a)}.cs[data-theme=dark]{--at:color-mix(in oklab,var(--a) 70%,#fff);--ink:#EDEDEB;--i2:#9D9D9A;--i3:#62625F;--ln:rgba(255,255,255,.07);--hv:rgba(255,255,255,.055);--wl:rgba(0,0,0,.3);--ws:inset 0 1px 2px rgba(0,0,0,.55),inset 0 0 0 .5px rgba(255,255,255,.06);--gl:23,23,24;--sh:inset 0 1px 0 rgba(255,255,255,.08),0 0 0 .5px rgba(255,255,255,.09),0 18px 60px -12px rgba(0,0,0,.7);--pop:#1F1F20;--tip:#000;--inv:#111;--red:#F0604B;--amb:#E0A040}
.cs[data-density=compact]{--rh:28px;font-size:12.5px}.cs[data-density=comfy]{--rh:36px;font-size:13.5px}
:where(.cs) *,:where(.cs) *::before,:where(.cs) *::after{box-sizing:border-box}
:where(.cs) :where(button,input){font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;outline:none;text-align:left;cursor:pointer;-webkit-tap-highlight-color:transparent}
:where(.cs) svg{flex:none;fill:currentColor}
.cs kbd{font:inherit;font-size:11px;color:var(--i3);letter-spacing:.02em}
.cs-p{position:relative;height:100%;width:var(--w);border-radius:14px;overflow:hidden;background:rgba(var(--gl),calc(1 - var(--g)*.38));box-shadow:var(--sh);transition:width .3s cubic-bezier(.3,.8,.2,1)}
.cs[data-glass] :is(.cs-p,.cs-sh){-webkit-backdrop-filter:blur(calc(var(--g)*28px)) saturate(1.6);backdrop-filter:blur(calc(var(--g)*28px)) saturate(1.6)}
@media (prefers-reduced-transparency:reduce){.cs[data-glass] :is(.cs-p,.cs-sh){-webkit-backdrop-filter:none;backdrop-filter:none;background:rgb(var(--gl))}}
.cs-p::before,.cs-sh::before{content:'';position:absolute;inset:0;pointer-events:none;background:${GRAIN};opacity:calc(.03 + var(--g)*.05);mix-blend-mode:overlay;border-radius:inherit}
.cs-p[data-rail]{width:60px;overflow:visible}
.cs-fill{position:relative;height:100%;width:var(--w);min-width:var(--w);display:flex;flex-direction:column}
.cs-p[data-rail] .cs-fill{width:60px;min-width:0}
.cs-in{animation:cs-in .28s cubic-bezier(.3,.8,.2,1) both}
@keyframes cs-in{from{opacity:0;transform:translateY(2px)}}
.cs-hd{display:flex;align-items:center;gap:2px;padding:10px 8px 4px 10px}
.cs-ws{display:flex;align-items:center;gap:9px;flex:1;min-width:0;height:32px;padding:0 6px;border-radius:7px;transition:background .15s}
.cs-ws:hover,.cs-ws:focus-visible{background:var(--hv)}
.cs-ws .n{font-weight:550;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cs-ws .cs-i{color:var(--i3)}
.cs-wm{width:18px;height:18px;border-radius:5px;flex:none;box-shadow:inset 0 0 0 .5px rgba(0,0,0,.12),inset 0 1px 0 rgba(255,255,255,.35)}
.cs-ib{position:relative;display:grid;place-items:center;width:32px;height:32px;border-radius:8px;color:var(--i2);transition:background .15s,color .15s,transform .12s}
.cs-ib:hover,.cs-ib:focus-visible{background:var(--hv);color:var(--ink)}.cs-ib:active,.cs-r:active,.cs-b:active,.cs-t:active{transform:scale(.97)}
[data-tip]:hover::after{content:attr(data-tip);position:absolute;z-index:40;pointer-events:none;white-space:nowrap;padding:5px 9px;border-radius:7px;background:var(--tip);color:#fff;font-size:12px;font-weight:450;letter-spacing:0;animation:cs-tip .14s .25s both}
.cs-hd [data-tip]:hover::after{top:calc(100% + 6px);right:0}
.cs-rail [data-tip]:hover::after{left:calc(100% + 8px);top:50%;transform:translateY(-50%)}
.cs-ro [data-tip]:hover::after{left:50%;top:auto;bottom:calc(100% + 6px);transform:translateX(-50%)}
@keyframes cs-tip{from{opacity:0}}
.cs-r{position:relative;display:flex;align-items:center;gap:10px;width:100%;min-height:var(--rh);padding:0 8px;border-radius:7px;transition:background .15s,transform .12s}
.cs-r:hover,.cs-r:focus-visible,.cs-r[aria-current]{background:var(--hv)}
.cs-cap{padding:4px 8px 6px}
.cs-cr{gap:9px;min-height:36px}
.cs-cn{font-weight:550}
.cs-st{display:inline-flex;align-items:center;gap:6px;color:var(--i2);min-width:0;white-space:nowrap}
.cs-sg{display:block;color:var(--i2)}
.cs-cap[data-s=asking] .cs-st,.cs-cap[data-s=asking] .cs-sg,.cs-sg[data-s=asking]{color:var(--at)}
.cs-sg[data-s=done]{color:#1E8A4C}
.cs-el{margin-left:auto;color:var(--i3);font-size:12px}
.cs-well{display:block;margin:2px 0 0;padding:8px 10px;border-radius:8px;background:var(--wl);box-shadow:var(--ws);color:var(--i2);font-size:12.5px;cursor:pointer}
.cs-line{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;animation:cs-type calc(var(--n)*20ms) steps(var(--n)) both}
@keyframes cs-type{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}
.cs-sc{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;padding:0 8px 10px;scrollbar-width:none}
.cs-sc::-webkit-scrollbar{display:none}
.cs-sec{margin-top:8px}
.cs-h{display:flex;align-items:center;gap:6px;width:100%;height:30px;padding:0 8px;color:var(--i2);font-size:12.5px}
.cs-h b{font-weight:400;color:var(--i3)}
.cs-hb{border-radius:7px;transition:background .15s}.cs-hb:hover,.cs-hb:focus-visible{background:var(--hv)}
.cs-hb .cs-i{color:var(--i3);transition:transform .2s}.cs-hb[aria-expanded=false] .cs-i{transform:rotate(-90deg)}
.cs-mt{display:flex;flex-direction:column;flex:1;min-width:0;gap:1px}
.cs-mt>*{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cs-mt .s{color:var(--i3);font-size:12px}
.cs-mt .s .cs-mk{display:inline-block;vertical-align:-1px;margin:0 4px 0 0}
.cs-mt .s em{font-style:normal;color:var(--at)}.cs-mt .s i{font-style:normal;color:var(--red)}
.cs-mr,.cs-qr,.cs-hr{padding:6px 8px;align-items:center}
.cs-qr .t{white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.cs-mr .cs-sg{align-self:flex-start;margin-top:3px}
.cs-sw{display:block;flex:none;margin-left:6px}
.cs-x{display:grid;grid-template-rows:0fr;transition:grid-template-rows .3s cubic-bezier(.3,.8,.2,1)}
.cs-x>div{min-height:0;overflow:hidden}
.cs-m[data-open]>.cs-x,.cs-q[data-on]>.cs-x{grid-template-rows:1fr}
.cs-al{position:relative;overflow:auto;margin:2px 0 0 18px;scrollbar-width:none;mask-image:linear-gradient(#000 calc(100% - 10px),transparent)}
.cs-al::-webkit-scrollbar{display:none}
.cs-al>div{position:relative}
.cs-ag{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;gap:8px;height:${26}px;padding:0 8px;border-radius:6px;font-size:12px;transition:background .15s}
.cs[data-density=compact] .cs-ag{height:24px}.cs[data-density=comfy] .cs-ag{height:30px}
.cs-ag:hover{background:var(--hv)}
.cs-ag .n{flex:none;color:var(--ink)}.cs-ag .w{flex:1;min-width:0;color:var(--i3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cs-ag .d{color:var(--i3);font-size:11.5px}
.cs-ag[data-s=done]{opacity:.55}.cs-ag[data-s=needs] .w{color:var(--at)}.cs-ag[data-s=failed] .w{color:var(--red)}
.cs-mc{display:flex;align-items:center;gap:2px;margin:2px 0 6px 18px;padding:0 2px}
.cs-t{display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 8px;border-radius:6px;color:var(--i2);font-size:12px;transition:background .15s,color .15s,transform .12s}
.cs-t:hover,.cs-t:focus-visible{background:var(--hv);color:var(--ink)}
.cs-cost{margin-left:auto;padding-right:6px;color:var(--i3);font-size:12px}
.cs-m{animation:cs-drop .4s cubic-bezier(.3,.8,.2,1) both}
.cs-q{animation:cs-drop .34s cubic-bezier(.3,.8,.2,1) both;transition:opacity .2s,transform .2s}
.cs-q.out{opacity:0;transform:translateX(12px)}
@keyframes cs-drop{from{opacity:0;transform:translateY(-6px)}}
.cs-qr .cs-i{align-self:flex-start;margin-top:2px;color:var(--at)}
.cs-ago{align-self:flex-start;margin-top:1px;color:var(--i3);font-size:12px}
.cs-qa{display:flex;align-items:center;gap:6px;padding:2px 8px 8px 32px}
.cs-b{height:28px;padding:0 11px;border-radius:6px;font-size:12.5px;background:var(--wl);box-shadow:var(--ws);transition:transform .12s,filter .15s;white-space:nowrap;min-width:0;overflow:hidden;text-overflow:ellipsis}
.cs-b.pr{background:var(--ink);color:var(--inv);box-shadow:inset 0 1px 0 rgba(255,255,255,.14)}
.cs-b:hover,.cs-b:focus-visible{filter:brightness(1.12)}
.cs[data-theme=light] .cs-b:not(.pr):hover,.cs[data-theme=light] .cs-b:not(.pr):focus-visible{filter:brightness(.96)}
.cs-ho{display:grid;place-items:center;width:14px;align-self:flex-start;margin-top:2px;color:var(--i3)}
.cs-ho[data-o=failed]{color:var(--red)}.cs-ho[data-o=merged],.cs-ho[data-o=shipped]{color:#1E8A4C}
.cs-more{color:var(--i2);justify-content:space-between}
.cs-empty{padding:8px 10px 10px;color:var(--i3);font-size:12.5px}
.cs-f{position:relative;padding:10px 12px 12px;display:flex;flex-direction:column;gap:10px;box-shadow:0 -.5px 0 var(--ln)}
.cs-ro{display:flex;justify-content:space-between}
.cs-rt{position:relative;display:flex;flex-direction:column;align-items:center;gap:2px;min-width:26px;padding:4px 2px 2px;border-radius:6px;font-size:10.5px;color:var(--i2);transition:background .15s,opacity .15s}
.cs-rt:hover,.cs-rt:focus-visible{background:var(--hv)}.cs-rt span{min-height:13px}.cs-rt.off{opacity:.3}
.cs-bu{display:flex;flex-direction:column;gap:6px;padding:2px 2px}
.cs-bt{display:flex;align-items:baseline;gap:2px;width:100%;color:var(--i3);font-size:12px}
.cs-bt b{font-weight:550;color:var(--ink);font-size:13px}
.cs-bw{margin-left:auto;color:var(--amb)}.cs-bu[data-w='2'] .cs-bw,.cs-bu[data-w='2'] b{color:var(--red)}
.cs-tr{display:block;width:100%;height:5px;border-radius:3px;background:var(--wl);box-shadow:var(--ws);overflow:hidden}
.cs-tr i{display:block;height:100%;background:var(--ink);opacity:.75;transform-origin:0;transition:transform .5s cubic-bezier(.3,.8,.2,1)}
.cs-bu[data-w='1'] .cs-tr i{background:var(--amb);opacity:1}.cs-bu[data-w='2'] .cs-tr i{background:var(--red);opacity:1}
.cs-au{position:relative;display:grid;grid-template-columns:repeat(3,1fr);padding:2px;border-radius:8px;background:var(--wl);box-shadow:var(--ws)}
.cs-au button{position:relative;z-index:1;height:26px;text-align:center;font-size:12px;color:var(--i2);transition:color .2s}
.cs-au button[aria-checked=true]{color:var(--inv)}
.cs-au i{position:absolute;left:2px;top:2px;bottom:2px;width:calc((100% - 4px)/3);border-radius:6px;background:var(--ink);box-shadow:inset 0 1px 0 rgba(255,255,255,.14),0 1px 2px rgba(0,0,0,.2);transition:transform .3s cubic-bezier(.3,.8,.2,1)}
.cs-sim{color:var(--i3);font-size:11px;text-align:center;margin-top:-2px}
.cs-rail{display:flex;flex-direction:column;align-items:center;gap:2px;height:100%;padding:10px 0 12px}
.cs-rail .cs-ib{width:40px;height:40px;border-radius:10px}
.cs-rc{margin-top:6px}.cs-rc .cs-sg{position:absolute;right:3px;bottom:3px;width:9px;height:9px}
.cs-rq{color:var(--at)}.cs-rq b{position:absolute;right:4px;top:3px;font-size:10.5px;font-weight:550}
.cs-rs{width:20px;height:.5px;margin:6px 0;background:var(--ln)}
.cs-rn,.cs-rb{color:var(--i3);font-size:11px;padding:4px 0}.cs-rb[data-w='1']{color:var(--amb)}
.cs-mk .p1{display:none}.cs-mk.work .p1{display:inline}
.cs-mk.work .p0,.cs-mk.work .p1{animation:cs-ph .4s steps(1) infinite}.cs-mk.work .p1{animation-delay:-.2s}
@keyframes cs-ph{50%{opacity:0}}
.cs-mn{position:absolute;z-index:50;min-width:210px;padding:4px;border-radius:10px;background:var(--pop);box-shadow:0 0 0 .5px rgba(0,0,0,.12),0 14px 36px -10px rgba(0,0,0,.3);animation:cs-pop .16s cubic-bezier(.3,.8,.2,1) both}
.cs[data-theme=dark] .cs-mn{box-shadow:0 0 0 .5px rgba(255,255,255,.1),0 14px 36px -8px rgba(0,0,0,.7)}
@keyframes cs-pop{from{opacity:0;transform:scale(.97) translateY(-2px)}}
.cs-mi{display:flex;align-items:center;gap:9px;width:100%;height:30px;padding:0 9px;border-radius:6px;font-size:12.5px}
.cs-mi:hover,.cs-mi:focus-visible{background:var(--hv)}.cs-mi>span:first-of-type{flex:1}.cs-mi .k{color:var(--i3)}.cs-mi>.cs-i{color:var(--i2)}
.cs-mn hr{border:0;height:.5px;background:var(--ln);margin:4px 6px}
.cs-pal{position:fixed;inset:0;z-index:60;display:flex;justify-content:center;align-items:flex-start;padding:12vh 12px 12px;background:rgba(10,10,10,.18);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);animation:cs-tip .18s both}
.cs[data-contained][data-layout=sheet] .cs-pal,.cs[data-contained] .cs-dim{position:absolute}
.cs-pb{width:min(560px,100%);max-height:min(520px,76vh);display:flex;flex-direction:column;border-radius:14px;background:var(--pop);box-shadow:0 0 0 .5px rgba(0,0,0,.12),0 30px 80px -20px rgba(0,0,0,.4);overflow:hidden;animation:cs-pop .2s cubic-bezier(.3,.8,.2,1) both}
.cs-ps{display:flex;align-items:center;gap:10px;margin:10px;padding:0 12px;height:42px;cursor:text;color:var(--i3)}
.cs-ps input{flex:1;min-width:0;height:100%;font-size:14px;color:var(--ink);cursor:text}.cs-ps input::placeholder{color:var(--i3)}
.cs-pl{overflow:auto;padding:0 6px 6px;scrollbar-width:thin}
.cs-pg{padding:10px 10px 4px;color:var(--i3);font-size:12px}
.cs-pi{display:flex;align-items:center;gap:10px;width:100%;height:34px;padding:0 10px;border-radius:7px}
.cs-pi[aria-selected=true]{background:var(--hv)}
.cs-pi .ic{display:grid;place-items:center;width:14px;flex:none;color:var(--i2)}.cs-pi .l,.cs-pi .k{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cs-pi .l{flex:0 1 auto;min-width:0}.cs-pi .k{flex:1 1 0;min-width:0;text-align:right;color:var(--i3);font-size:12px}
.cs-pf{display:flex;gap:16px;padding:9px 16px;color:var(--i3);font-size:12px;box-shadow:0 -.5px 0 var(--ln)}
.cs[data-layout=sheet]{position:fixed;inset:0;z-index:40;pointer-events:none}
.cs[data-layout=sheet][data-contained]{position:absolute}
.cs-dim{position:fixed;inset:0;background:rgba(0,0,0,.28);opacity:0;transition:opacity .3s;pointer-events:none}
.cs-dim[data-on]{opacity:1;pointer-events:auto}
.cs-sh{position:absolute;left:0;right:0;bottom:0;height:92%;display:flex;flex-direction:column;pointer-events:auto;border-radius:18px 18px 0 0;background:rgba(var(--gl),calc(1 - var(--g)*.3));box-shadow:var(--sh);transition:transform .42s cubic-bezier(.2,.9,.2,1);will-change:transform}
.cs-sh.cs-drag{transition:none}
.cs-peek{flex:none;height:70px;padding:0 14px;touch-action:none;cursor:grab;user-select:none}
.cs-grab{display:block;width:36px;height:4px;margin:7px auto 9px;border-radius:2px;background:var(--i3);opacity:.6}
.cs-pr{display:flex;align-items:center;gap:10px}
.cs-pr .t{display:flex;align-items:center;gap:6px;font-weight:550}
.cs-pn{display:inline-flex;align-items:center;gap:4px;color:var(--at);font-weight:550}
.cs-pc{color:var(--i2);font-size:12.5px}
.cs-sb{flex:1;min-height:0;display:flex;flex-direction:column}
.cs[data-layout=sheet] .cs-r,.cs[data-layout=sheet] .cs-b,.cs[data-layout=sheet] .cs-t,.cs[data-layout=sheet] .cs-ib,.cs[data-layout=sheet] .cs-au button{min-height:44px}
.cs[data-layout=sheet] .cs-rt{min-width:36px;min-height:44px}
@media (prefers-reduced-motion:reduce){.cs *{animation:none!important;transition:none!important}}
`;
export default CaptainSidebar;
