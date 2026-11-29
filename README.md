# Captain sidebar

A sidebar for agent apps where you talk to one agent, the Captain, and it plans the work and runs swarms of agents for you. The Captain sits at the top with its live state. Below it are what needs you, the missions with their swarms, and the history. The footer holds a live cost meter and the autonomy setting; the agent roster shows there too with `showRoster`. It works collapsed or expanded, in light and dark, and becomes a bottom sheet on phones down to 360px. You can drive it from the keyboard.

Live playground: https://captain-sidebar.vercel.app

One file, React only. MIT. It is the sibling of [composer](https://github.com/jawadjalal/composer) and shares its Captain vocabulary: the same states, autonomy levels, agent types and pixel agent marks. The playground runs the real composer in the main panel: what you send the Captain there becomes a mission in the sidebar.

![The composer and the sidebar as one app: a new mission at the top, its swarm running, the Captain's plan in the thread](media/still-composer.png)

![The Captain's mark in each state, six frames each, and the interface icons at 16, 20 and 24 px](media/still-marks.png)

![Dark, with 1,000 agents in 50 missions](media/still-dark.png)

Watch the 16:9 film: [captain-sidebar-16x9.mp4](media/captain-sidebar-16x9.mp4). The board of the mark's states is `demo/marks.html`.

## What is in it

- **The Captain:** always at the top, one click or ⌘J away. Its mark is one at the centre and six around it, the Captain and the agents it sends out, and each state has one small motion: the core breathes while it thinks, the six appear one by one while it plans, fly out while it delegates, glow on their own clocks while it waits, one steps out in your accent when it waits on you, a light passes over them while it reviews, they fold into the core while it merges, and it bounces once when it is done. A timer shows how long it has been in that state, and the line it is working on types itself in.
- **Needs you:** questions, approvals and conflicts between agents, above everything else. Each one carries its answers as buttons. It is the only place the accent colour appears.
- **Missions:** each mission has a ring that fills as its agents finish, and its swarm as a small matrix with one cell per agent, plus a line like "14 agents, 6 done, 1 needs you" whose numbers roll when they change. Done cells are grey, working cells take the agent's colour and shimmer, needs-you cells take the accent, and a cell pops when its agent changes state. Open a mission to see every agent, the step it is on and how long it has run, and to pause it, add agents or stop it. Right-click a mission, or press `.`, for its menu.
- **History:** past missions with their outcome, agents and cost. ⌘K searches missions, agents, history and actions.
- **Footer:** the eight agent types with how many of each are working (click to choose which the Captain may use), the budget with its cap (it warns at 80%), and autonomy: Ask, On risk, Full.
- **Layouts:** a 296px panel, a 60px rail (⌘\\), and a bottom sheet under 640px that follows your finger and snaps to peek, half and full. Light, dark or auto; compact, regular or comfy; one accent colour; glass from 0 to 1.

## Motion

Every motion runs on two springs (`SPRING` and `BOUNCE`, exported as CSS `linear()` easings) and one shared clock, so a recording can step it frame by frame. Buttons press in and spring back. A mission opens on a spring and its agents arrive in a short stagger; when agents reorder, their rows slide to their new places, and a row that finishes flashes once. A new mission or a new question opens by its own height, so the list below slides down instead of jumping; an answered question folds away. ⌘K drops in on the bouncy spring and its results stagger. Collapsing to the rail springs the width and staggers the rail in. Switching themes crossfades every colour, because the colour tokens are registered with `@property`. `prefers-reduced-motion` turns all of it off, and the Captain's mark then holds a still pose for each state.

The icons are one set on a 24 px grid with one 1.5 px stroke and round ends, drawn for 16, 20 and 24 px. The agent marks stay pixel marks, shared with composer.

## With the composer

`demo/composer-link.js` joins [composer](https://github.com/jawadjalal/composer) (pinned to `a548dd2`) to the sidebar. You write to the Captain in the composer; the brief becomes a mission at the top of the sidebar and its swarm runs there. The Captain's thread follows it: it thinks, posts its plan, and says what an agent asks you, what you answered in the sidebar, and when it merged. The thread's Captain wears the same animated mark as the sidebar's.

```js
import { loadComposer, linkComposer } from './demo/composer-link.js';
await loadComposer();
const link = linkComposer(document.querySelector('#main'), sim, { theme: 'light' });
// pass the sidebar's answers back so the Captain can say what happens next
<CaptainSidebar {...data} onResolve={(q, a) => { sim.resolve(q, a); link.answered(q, a); }} />
```

## Try it

```sh
git clone https://github.com/jawadjalal/sidebar
cd sidebar
npx serve .
```

`index.html` is the playground. Tell the Captain what you need in the composer, then pick the data (a live demo, 1,000 agents in 50 missions, or one swarm of 1,000), put it in any state, change the theme, layout, density, accent and glass, then copy the code for React or plain HTML. The data in the playground is a simulation: a scripted, seeded engine, and no model is called.

## Install

From GitHub (it is not on npm):

```sh
npm i github:jawadjalal/sidebar
```

```jsx
import { CaptainSidebar } from 'captain-sidebar';

<CaptainSidebar
  captain={{ state: 'planning', line: '14 agents in 6 lanes', since: Date.now() }}
  missions={missions}
  queue={queue}
  history={history}
  budget={{ spent: 18.4, cap: 50 }}
  autonomy="ask"
  theme="auto"
  onResolve={(item, answer) => captain.answer(item.id, answer)}
  onMissionAction={(id, action) => captain.mission(id, action)}
  onAutonomyChange={setAutonomy}
  onOpen={(kind, id) => router.push(`/${kind}/${id}`)}
/>
```

Or with no build step, from jsDelivr with an import map (the playground's HTML export writes this for you):

```html
<script type="importmap">{"imports": {
  "react": "https://esm.sh/react@18.3.1",
  "react-dom/client": "https://esm.sh/react-dom@18.3.1/client",
  "captain-sidebar": "https://cdn.jsdelivr.net/gh/jawadjalal/sidebar@main/captain-sidebar.js"
}}</script>
```

Types are in `captain-sidebar.d.ts`. The code the playground exports was checked: `tsc -b` and `vite build` pass in a fresh Vite React TypeScript project, with React 18.3 and with React 19.1.

## Data

The sidebar is controlled: you pass what your Captain knows, and it calls you back when someone acts.

```ts
captain:  { state, line?, since? }
missions: [{ id, title, state, paused?, cost?, agents: [{ id, type, state, step?, ms? }] }]
queue:    [{ id, kind: 'question' | 'approval' | 'conflict', title, options?, from?, vs?, mission?, at? }]
history:  [{ id, title, outcome: 'merged' | 'shipped' | 'stopped' | 'failed', agents?, cost?, at }]
budget:   { spent, cap }
```

Agent `state` is `queued`, `working`, `needs`, `failed` or `done`. Agent `type` is one of `review`, `tests`, `build`, `research`, `security`, `docs`, `design` or `ship`, each with its own mark and colour, or any other string, which gets a stable mark and colour from its name.

Give a mission a new object only when something in it changes. The sidebar then re-renders only what changed: a closed mission re-renders only when one of its agents changes state.

## Every state is a fixture

```js
import { fixture, FIXTURES, createSim } from 'captain-sidebar/fixtures';

<CaptainSidebar {...fixture('asking')} />          // or 'over budget', 'offline', 'empty', 'swarm of 1,000', …
const sim = createSim({ seed: 7 });                // a scripted, deterministic simulation
sim.subscribe(setData); sim.start();               // or sim.step(33) frame by frame
```

`FIXTURES` lists all of them: live, thinking, planning, delegating, waiting, asking, reviewing, merging, done, idle, empty, paused, offline, over budget, busy queue, swarm of 1,000.

## Keys

| | |
|---|---|
| ⌘K | Search missions, agents, history and actions |
| ⌘J | Open the Captain |
| ⌘\\ | Collapse or expand |
| ↑ ↓ | Move between rows |
| → ← | Open or close a mission |
| . | The focused mission's menu |
| Esc | Close a menu or the search |

## Performance, measured

Measured on 29 Nov 2026 in headless Chromium on a 2 vCPU Linux box with no GPU, so everything is drawn in software. Each run is 10 seconds of real time on the deployed playground with the simulation updating 10 times a second. The script is `demo/perf.mjs`.

**With glass off (`glass={0}`), one sidebar:**

| Data | fps | p95 frame | Frames over 20 ms | Update per tick |
|---|---|---|---|---|
| Empty page (the box's ceiling) | 59.9 | 16.8 ms | 2 of 599 | |
| Live demo, 26 agents in 3 missions | 60.1 | 16.7 ms | 0 of 601 | 3.2 ms |
| 1,000 agents in 50 missions | 58.6 | 16.8 ms | 11 of 586 | 3.7 ms |
| One swarm of 1,000 agents, scrolled the whole time | 59.7 | 16.8 ms | 4 of 597 | 4.2 ms |

"Update per tick" runs from the simulation's event to React's commit, for the whole playground page. A mission with 1,000 agents keeps 16 agent rows in the DOM, whatever its size.

**With glass on (the default, 0.6), the same box:** 28 to 34 fps for the same data. Backdrop blur in a software compositor is redrawn on every frame in which anything inside the panel changes. With CSS that turns the blur off and nothing else, 1,000 agents measured 60.0 fps; turning the grain overlay and the animations off instead did not help. On a machine with a GPU the blur is composited on the GPU, but I have not measured that. So: keep glass for normal use, and use `glass={0}` for very large swarms or machines without a GPU. `prefers-reduced-transparency` turns the blur off too.

**Size:** the core is one file, `captain-sidebar.js`: 64 KB of source, 51.1 KB minified (esbuild), **17.5 KB gzipped** and 16.0 KB with brotli. That includes the CSS, every icon, the Captain's mark and the motion. Its only dependency is React (18 or 19).

**After the motion pass (29 Nov, same box, glass off, with the composer on the page):** live demo 60.0 fps (1 of 600 frames over 20 ms); 1,000 agents in 50 missions 57.2 fps, p95 33.2 ms, 29 of 572 frames over 20 ms, update 9.2 ms per tick (up from 3.7 ms); one swarm of 1,000, scrolled, 57.6 fps. The table above is from before it.

## Not done yet

- **The update cost with 1,000 agents rose from 3.7 to 9.2 ms per tick** after the motion pass; I have not profiled where it went yet.

- **60 fps with glass on, measured on a GPU.** I only measured on a GPU-less render box. There, glass costs about half the frame rate; with glass off, 1,000 agents hold 60 fps.
- **A phone measurement.** The bottom sheet was checked at 360px in a desktop browser with pointer events. It was not tried on a real phone.
- **Real agents.** All data here is a scripted simulation. Connecting a real Captain's event stream is up to you: the props are plain objects.
- **npm.** It installs from GitHub, like composer.

## License

MIT
