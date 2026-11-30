# Captain sidebar

## Now in Captain UI

The sidebar is now redesigned in [Captain UI](https://captain-ui.vercel.app), and the install line below installs that version. The previous sidebar is still available as `captain-sidebar-legacy`:

```sh
npx shadcn@latest add https://captain-sidebar.vercel.app/r/captain-sidebar.json
npx shadcn@latest add https://captain-sidebar.vercel.app/r/captain-sidebar-legacy.json
```

A sidebar for agent apps where you talk to one agent, the Captain, and it plans the work and runs swarms of agents for you. The Captain sits at the top with its live state. Below it are what needs you, the missions with their swarms, and the history. The footer holds the budget and the autonomy setting. It works expanded or collapsed to a rail, in light and dark, and becomes a bottom sheet on phones. You can use all of it from the keyboard.

- Docs: https://captain-sidebar.vercel.app/docs
- Playground: https://captain-sidebar.vercel.app
- A working app: [`examples/t3`](examples/t3), a stock create-t3-app with a Captain chat on the Vercel AI SDK

React is the only dependency. MIT. It is the sibling of [composer](https://github.com/jawadjalal/composer) and shares its Captain vocabulary and its `--captain-*` design tokens.

![The Captain at the top, an approval waiting in Needs you, the mission's swarm below](media/still-sidebar.png)

The 16:9 film: [media/captain-sidebar-16x9.mp4](media/captain-sidebar-16x9.mp4). The T3 example with an approval waiting: [media/still-t3.png](media/still-t3.png).

## Install

With shadcn, the sidebar and the AI SDK adapter go into `components/captain/`:

```sh
npx shadcn@latest add https://captain-sidebar.vercel.app/r/captain-ai-sdk.json
```

To install only the sidebar, use `r/captain-sidebar.json`. To get the CSS as a file plus a Tailwind v4 theme, use `r/captain-sidebar-css.json`.

The files are plain ES modules with `.d.ts` types next to them. They work in TypeScript projects with `checkJs` on, and in JavaScript projects too. To copy them by hand instead, take `captain-sidebar.js` and `captain-core.js`, then optionally their `.d.ts` files and `adapters/ai-sdk.js`. It is not on npm yet.

## Use it

```tsx
'use client';
import { CaptainSidebar } from '@/components/captain/captain-sidebar';

<CaptainSidebar
  captain={{ state: 'delegating', line: 'Running 12 agents on passkeys', since }}
  missions={missions}
  queue={queue}
  history={history}
  budget={{ spent: 8.4, cap: 50 }}
  autonomy="ask"
  onResolve={(item, answer) => api.answer(item.id, answer)}
  onMissionAction={(id, action) => api.mission(id, action)}
/>
```

With the Vercel AI SDK, `useCaptainChat` turns `useChat` into the sidebar's props:

- Each user message becomes a mission.
- Each tool call becomes an agent.
- Each approval request waits in Needs you. Answering it calls `addToolApprovalResponse`.

```tsx
const chat = useChat({ transport: new DefaultChatTransport({ api: '/api/chat' }), sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses });
const captain = useCaptainChat(chat);
<CaptainSidebar {...captain} />
```

To rearrange the sidebar, compose its parts. You can leave parts out, reorder them, or add your own sections:

```tsx
<Sidebar.Root {...data}>
  <Sidebar.Captain />
  <Sidebar.Content>
    <Sidebar.Queue limit={3} />
    <Sidebar.Section title="Pinned">…</Sidebar.Section>
    <Sidebar.Missions />
  </Sidebar.Content>
  <Sidebar.Footer />
</Sidebar.Root>
```

`captain-core.js` is the headless core:

- State, with controlled and uncontrolled props (`open`, `collapsed`, `searchOpen`, `historyOpen`).
- Keyboard handling.
- ⌘K search.
- Screen-reader announcements.

It has no markup and no styles. The [docs](https://captain-sidebar.vercel.app/docs) list every part, prop and type, plus theming, accessibility and recipes.

## What is in it

- **The Captain.** It sits at the top as the sidebar's hero: a 48 px mark, its name, its live state with a timer, and the line it is working on.
  - The mark is one dot at the centre with six around it: the Captain and the agents it sends out.
  - Each state has one small motion.
- **Needs you.** Questions, approvals and conflicts, with their answers as buttons. It is the only place the accent colour appears.
- **Missions.** Each mission shows its swarm as a square of cells, one per agent, and a line such as "1 needs you" or "6 of 14 done". Open one to see every agent, the step it is on and how long it has run.
- **History.** Finished missions with their outcome. ⌘K searches missions, agents, history and actions.
- **Footer.** The budget and the autonomy setting, each shown only when your app supplies it. Use `showRoster` to add the roster of agent types.
- **Layouts.**
  - A 296 px panel.
  - A 64 px rail (⌘\\).
  - A bottom sheet under 640 px that follows your finger.

## Theming

Every value is a CSS variable from the shared Captain tokens (`--captain-ink`, `--captain-band`, `--captain-accent`, the type scale, spacing, radii, shadows, motion). The sidebar injects `tokens.css` only if your page has not defined them, so your values win.

`tailwind.css` maps the tokens into a Tailwind v4 theme (`bg-captain-band`, `text-captain-ink-2`, …). `captain-sidebar.css` with `injectStyles={false}` suits a strict CSP or a bundled stylesheet.

## Accessibility

Each part follows its standard ARIA pattern:

| Part | Pattern |
|---|---|
| The sidebar | A named `nav` landmark, with an `h2` heading for each section |
| Missions and history | Disclosure buttons |
| ⌘K | A modal dialog with a combobox and a grouped listbox |
| Menus | `menuitemradio` and `menuitemcheckbox` items; focus returns to the button that opened them |
| Live changes | A polite `log` announces the Captain's state, what needs you, and missions that finish |

You can reach everything from the keyboard:

- ⌘K, ⌘J and ⌘\\.
- Arrow keys, Home and End to move.
- Left and Right to fold a mission. They swap in right-to-left layouts.
- Shift F10 or `.` for a mission's menu.

Right-to-left is supported throughout, through logical CSS properties. Reduced motion stops every animation.

## Quality

CI runs on every pull request (`.github/workflows/ci.yml`):

- **Types.** `tsc`, including tests that wrong usage fails to compile.
- **Unit tests.** Vitest in jsdom, for the core, the adapter, rendering, keyboard, controlled props, composition, and server rendering with hydration.
- **e2e and axe.** Playwright with axe on the sidebar in light and dark; in panel, rail and sheet layouts; with five fixtures each; in right-to-left; with ⌘K and the menus open; and on the docs page. It also checks a full keyboard path, reduced motion and the phone width.
- **Size budget.** The build fails over budget.
- **Generated files.** A check that they are current.
- **The T3 example.** It runs from a clean checkout to a working chat, and the run is timed.

Measured for this release:

- **Unit tests:** 48 passing.
- **e2e:** 31 passing, with zero axe violations.
- **Size, gzipped:** the styled sidebar with its core is 22.3 KB (19.9 KB brotli). The core alone is 3.1 KB and the adapter 2.6 KB. The sidebar includes the CSS, the tokens, the icons and the Captain's mark.

## Develop

```sh
npm install
npm test          # unit
npm run e2e       # Playwright and axe (serves the repo on :4173)
npm run typecheck
npm run size
npm run build     # regenerates the CSS, the Tailwind theme, the registry and the example's copies
npx changeset     # describe your change
```

`index.html` is the playground. It runs the real composer, pinned to composer main `8ca9c7d`, next to the sidebar on a scripted simulation (`fixtures.js`); no model is called. `docs/` is the docs site and `e2e/page.html` the bare test page.

## Not done yet

- **A real phone.** The sheet was checked at 360 px in desktop Chromium only.
- **Glass on a GPU.** On the GPU-less render box, glass costs about half the frame rate. With glass off, 1,000 agents in 50 missions ran at 57 fps.
- **npm.** Not published.
- **TypeScript source.** The source is JavaScript with hand-written `.d.ts` files, and type tests check them against real usage. A `.tsx` port would let the types be checked against the code itself.

## License

MIT
