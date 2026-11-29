# Captain sidebar in a T3 app

A stock `create-t3-app` (Next.js App Router, Tailwind v4, TypeScript with `checkJs`) with a working Captain chat:

- The conversation is the Vercel AI SDK's `useChat`.
- The sidebar is the Captain sidebar, installed from the shadcn registry.
- `useCaptainChat` connects the two. Each brief becomes a mission, each tool call becomes an agent, and an approval request waits in **Needs you** until you answer it in the sidebar.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000 and send a brief.

With no key, the Captain's reply is scripted. To stream the reply from Morph instead, copy `.env.example` to `.env` and set `MORPH_API_KEY`. The key is read only on the server, in `src/app/api/chat/route.ts`.

## How it was made

```bash
npm create t3-app@latest t3 -- --CI --appRouter --tailwind
npx shadcn@latest init --defaults --yes
npx shadcn@latest add https://captain-sidebar.vercel.app/r/captain-ai-sdk.json --yes
npm install ai @ai-sdk/react @ai-sdk/openai-compatible
```

The `add` command wrote seven files to `src/components/captain/`: the sidebar, its headless core, the adapter, their type declarations and the tokens. Three files are new:

- `src/app/_components/captain-chat.tsx`: `useChat`, `useCaptainChat` and the thread.
- `src/app/api/chat/route.ts`: the streamed agents and the approval.
- `src/env.js`: the optional key.

`layout.tsx` sets `--captain-font` so the sidebar uses the app's font.

## Timed from a clean clone

`scripts/t3-clean-run.sh` in the repository runs these steps and times each one:

1. Clone the repository.
2. Delete `src/components/captain`.
3. Install.
4. Add the Captain again from the registry.
5. Build and start the app.
6. Drive one chat in Chromium: brief, swarm, approve, shipped.

CI runs it on every pull request (the `t3` job). The numbers are in the step summary.
