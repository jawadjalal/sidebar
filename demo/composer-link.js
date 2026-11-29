/* The composer and the sidebar as one app · MIT
   You write to the Captain in the composer (github.com/jawadjalal/composer); the brief becomes a mission at the
   top of the sidebar, its swarm runs there, and the Captain's thread follows it: the plan, what an agent asks you,
   what you answered in the sidebar, and the merge. The data is the same scripted simulation as the sidebar's. */
import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { Helm } from '../captain-sidebar.js';

// composer-kit, pinned to composer main (8ca9c7d, tokens 1.0)
export const KIT = 'https://cdn.jsdelivr.net/gh/jawadjalal/composer@8ca9c7dcdf0a293ccc557e3825dfef20cb1753d5/kit/';
let loading = null;
export function loadComposer() {
  if (window.ComposerKit) return Promise.resolve(window.ComposerKit);
  return loading || (loading = new Promise((res, rej) => {
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = KIT + 'composer-kit.css'; document.head.appendChild(l);
    const s = document.createElement('script'); s.src = KIT + 'composer-kit.js'; s.onload = () => res(window.ComposerKit); s.onerror = rej; document.head.appendChild(s);
  }));
}

const LANE = {
  research: 'Read the code and the incident notes', build: 'Make the change', tests: 'Write and run the tests', review: 'Review every diff',
  security: 'Check the security of the change', docs: 'Update the docs', design: 'Design the screens', ship: 'Ship it behind a flag',
};
const FOLLOW = { delegating: 1, waiting: 1, reviewing: 1, merging: 1 };
const CSS = `.lk{display:flex;flex-direction:column;min-height:0;flex:1}.lk-t{flex:1;min-height:0;display:flex;flex-direction:column}.lk-t>.ckt{flex:1;min-height:0}
.lk-c{flex:none;padding:0 0 18px}.lk .ckt-st svg{display:none}.lk-helm{display:inline-flex;width:15px;height:15px;flex:none;color:var(--ck-ink)}.lk-helm .cs-helm{width:15px;height:15px}.lk-cm{display:inline-flex}.lk .ck-cap .ic .cs-helm{width:15px;height:15px;color:currentColor}`;

export function linkComposer(host, sim, o = {}) {
  const K = window.ComposerKit;
  if (!document.getElementById('lk-css')) { const st = document.createElement('style'); st.id = 'lk-css'; st.textContent = CSS; document.head.appendChild(st); }
  host.classList.add('lk');
  host.innerHTML = '<div class="lk-t"></div><div class="lk-c"></div>';
  const theme = o.theme || 'light';
  const thread = K.thread(host.querySelector('.lk-t'), { theme, agent: { label: 'Captain', type: 'captain' }, empty: o.empty || '' });
  const composer = K.create(host.querySelector('.lk-c'), {
    look: { theme, accent: o.accent || '#2F5BFF', placeholder: 'Tell the Captain what you need', width: o.width || 680, glass: o.glass ?? .6, radius: 12 },
    captain: { size: o.size || 12, sizes: [6, 12, 24], autonomy: sim.get().autonomy || 'ask', budget: sim.get().budget.cap, budgets: [10, 25, 50, 100] },
    runFor: 0,
  });
  const roots = new Set(), live = new Map(), seen = new Set();
  // the composer's Captain control wears the same mark; it is put back if the composer redraws the control
  const capMark = () => { const b = host.querySelector('.ck-cap'), ic = b && b.querySelector('.ic'); if (!ic || ic.querySelector('.cs-helm, .lk-cm') || !/Captain/.test(b.textContent)) return; const sp = document.createElement('span'); sp.className = 'lk-cm'; ic.replaceChildren(sp); const r = createRoot(sp); roots.add(r); r.render(h(Helm, { s: 'idle', size: 15 })); };
  capMark(); const mo = new MutationObserver(capMark); mo.observe(host.querySelector('.lk-c'), { childList: true, subtree: true });
  // the thread's Captain wears the same mark as the sidebar's, moving with the same states
  function helmIn(turn) {
    const who = turn.el.querySelector('.ckt-who'), span = document.createElement('span');
    span.className = 'lk-helm'; who.firstElementChild.replaceWith(span);
    const r = createRoot(span); roots.add(r);
    return s => r.render(h(Helm, { s, size: 15 }));
  }
  const find = id => sim.get().missions.find(m => m.id === id);
  thread.bind(composer, p => {
    const turn = thread.agent({ label: 'Captain', type: 'captain' }), helm = helmIn(turn);
    const L = { turn, helm, phase: 'thinking', ready: false, set(s) { turn.state(s); helm(s); } };
    helm('thinking');
    if (p.captain && p.captain.autonomy && p.captain.autonomy !== sim.get().autonomy) sim.setAutonomy(p.captain.autonomy);
    const id = sim.addMission(p.text, { ...o.mission, size: (p.captain && p.captain.size) || o.size || 12, types: p.captain && p.captain.types });
    live.set(id, L); o.onMission && o.onMission(id);
    (async () => {
      await turn.reason('Reading the brief and the code it touches. The work splits by kind of task, so each lane gets its own agents, and one reviewer checks every diff before the merge.', { ms: 1400, cps: 170 });
      const m = find(id); if (!m) return;
      const types = [...new Set(m.agents.map(a => a.type))];
      helm('planning');
      await turn.plan(types.map(t => ({ title: LANE[t] || t, type: t })));
      await turn.say(`Started **${m.agents.length} agents** in ${types.length} lanes. You can watch their swarm in the sidebar.`, { cps: 120 });
      composer.finish(); L.ready = true;
      const ph = (find(id) || {}).state; if (FOLLOW[ph]) L.set(ph);
    })();
  });
  const off = sim.subscribe(d => {
    for (const q of d.queue) if (!seen.has(q.id) && live.has(q.mission)) {
      seen.add(q.id); const L = live.get(q.mission);
      L.helm('asking');
      L.turn.say(`**${q.from.id}** asks: ${q.title}${/[.?!]$/.test(q.title) ? '' : '.'} It is waiting for you in the sidebar.`, { cps: 130 });
    }
    for (const [id, L] of live) {
      const m = d.missions.find(x => x.id === id);
      if (m) {
        const asks = d.queue.some(q => q.mission === id);
        if (m.state !== L.phase || asks !== L.asks) { L.phase = m.state; L.asks = asks; if (L.ready && FOLLOW[m.state]) { L.turn.state(m.state); L.helm(asks ? 'asking' : m.state); } }
        continue;
      }
      live.delete(id);
      const x = d.history.find(y => y.id === 'h' + id);
      const line = x && x.outcome === 'merged' ? `Merged into main: **${x.title}**. ${x.agents} agents, $${x.cost.toFixed(2)}.` : 'Stopped. Nothing was merged.';
      L.turn.say(line, { cps: 120 }).then(() => { L.turn.done(); L.helm('done'); });
    }
  });
  composer.on('captain', c => { if (c && c.autonomy && c.autonomy !== sim.get().autonomy) sim.setAutonomy(c.autonomy); });
  return {
    composer, thread,
    // the sidebar calls this when you answer what an agent asked, so the Captain says what happens next
    answered(q, a) {
      const L = live.get(q.mission); if (!L) return;
      const said = q.kind === 'approval' ? (a === 'deny' ? 'Denied' : 'Approved') : q.kind === 'conflict' ? `Kept ${a === 'b' && q.vs ? q.vs.id : q.from.id}'s change` : `You chose “${a}”`;
      L.turn.say(`${said}. ${a === 'deny' ? `${q.from.id} stops there.` : `${q.from.id} is back at work.`}`, { cps: 130 });
    },
    autonomy(a) { if (composer.captain && composer.captain.autonomy !== a) composer.setCaptain({ autonomy: a }); },
    setTheme(t) { composer.setTheme(t); thread.setTheme(t); },
    look(l) { composer.look(l); },
    destroy() { off(); mo.disconnect(); roots.forEach(r => r.unmount()); composer.destroy(); thread.destroy(); host.innerHTML = ''; },
  };
}
