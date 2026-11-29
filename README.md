# Captain sidebar

A sidebar for agent apps where you talk to one agent, the Captain, and it plans the work and runs swarms of agents for you. The Captain sits at the top with its live state. Below it are what needs you, the missions with their swarms, and the history. The footer holds the agent roster, a live cost meter and the autonomy setting. It works collapsed or expanded, in light and dark, and becomes a bottom sheet on phones down to 360px. You can drive it from the keyboard.

Live playground: https://captain-sidebar.vercel.app

One file, React only, under 15 KB gzipped. MIT. It is the sibling of [composer](https://github.com/jawadjalal/composer) and shares its Captain vocabulary: the same states, autonomy levels, agent types and pixel marks.

![The Captain sidebar: the Captain planning, a mission's swarm of 14 agents, and a question waiting for you](media/still-light.png)

Watch the 16:9 film: [captain-sidebar-16x9.mp4](media/captain-sidebar-16x9.mp4)

## What is in it

- **The Captain:** always at the top, one click or ⌘J away. It shows its state (thinking, planning, delegating, waiting on agents, waiting on you, reviewing, merging, done, paused, offline), each with its own twelve-pixel motion. A timer shows how long it has been in that state, and the line it is working on types itself in.
- **Needs you:** questions, approvals and conflicts between agents, above everything else. Each one carries its answers as buttons. It is the only place the accent colour appears.
- **Missions:** each mission shows its swarm as a small matrix with one cell per agent, plus a line like "14 agents, 6 done, 1 needs you". Done cells are grey, working cells take the agent's colour and shimmer, and needs-you cells take the accent. Open a mission to see every agent, the step it is on and how long it has run, and to pause it, add agents or stop it. Right-click a mission, or press `.`, for its menu.
- **History:** past missions with their outcome, agents and cost. ⌘K searches missions, agents, history and actions.
- **Footer:** the eight agent types with how many of each are working (click to choose which the Captain may use), the budget with its cap (it warns at 80%), and autonomy: Ask, On risk, Full.
- **Layouts:** a 296px panel, a 60px rail (⌘\\), and a bottom sheet under 640px that follows your finger and snaps to peek, half and full. Light, dark or auto; compact, regular or comfy; one accent colour; glass from 0 to 1.

## Try it

```sh
git clone https://github.com/jawadjalal/sidebar
cd sidebar
npx serve .
```

`index.html` is the playground. Pick the data (a live demo, 1,000 agents in 50 missions, or one swarm of 1,000), put it in any state, change the theme, layout, density, accent and glass, then copy the code for React or plain HTML. The data in the playground is a simulation: a scripted, seeded engine, and no model is called.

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

MEASURED_NUMBERS

## Not done yet

COULDNT

## License

MIT
