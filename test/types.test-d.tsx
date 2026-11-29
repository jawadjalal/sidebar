// Compiled by `npm run typecheck` (tsc, no emit): the public types must accept real usage and reject wrong usage.
import { CaptainSidebar, Sidebar, useSidebar, type CaptainSidebarProps, type Mission, type QueueItem } from '../captain-sidebar';
import { useCaptainSidebar, search, summarize, type SidebarState } from '../captain-core';
import { fromUIMessages, useCaptainChat, type ChatLike } from '../adapters/ai-sdk';

const missions: Mission[] = [{ id: 'm', title: 'Move sign-in to passkeys', state: 'delegating', agents: [{ id: 'a', type: 'tests', state: 'working', step: 'Running' }] }];
const queue: QueueItem[] = [{ id: 'q', kind: 'approval', title: 'Ship it?', from: { id: 'ship-01', type: 'ship' } }];

export const full = <CaptainSidebar captain={{ state: 'asking', name: 'Captain' }} missions={missions} queue={queue} theme="auto" density="compact" open={['m']} onOpenChange={ids => ids.join()} collapsed={false} onCollapsedChange={c => !c} onResolve={(q, a) => q.id + a} />;
export const parts = (
  <Sidebar.Root missions={missions} injectStyles={false} dir="rtl">
    <Sidebar.Captain />
    <Sidebar.Content>
      <Sidebar.Queue limit={2} />
      <Sidebar.Section title="Pinned" count={1}>x</Sidebar.Section>
    </Sidebar.Content>
    <Sidebar.Footer />
  </Sidebar.Root>
);
export function Mine() { const { mode, st } = useSidebar(); const m: 'panel' | 'rail' | 'sheet' = mode; return <p>{m}{st.collapsed ? 1 : 0}</p>; }
export function Headless(props: CaptainSidebarProps) {
  const st: SidebarState = useCaptainSidebar(props);
  st.toggle('m'); st.setCollapsed(c => !c);
  const r = search({ missions }, 'pass'); if (r[0]?.kind === 'mission') r[0].ref.agents.length;
  return <p>{summarize(missions[0]).text}</p>;
}
declare const chat: ChatLike;
export function Chat() { const c = useCaptainChat(chat, { ask: ['askUser'], keep: 'all' }); return <CaptainSidebar {...c} />; }
export const data = fromUIMessages([{ id: '1', role: 'user', parts: [{ type: 'text', text: 'hi' }] }], { status: 'streaming' });

// @ts-expect-error unknown theme
export const bad1 = <CaptainSidebar theme="sepia" />;
// @ts-expect-error agent state must be one of the five
export const bad2: Mission = { id: 'm', title: 't', state: 'delegating', agents: [{ id: 'a', type: 'tests', state: 'sleeping' }] };
// @ts-expect-error open is a list of ids
export const bad3 = <CaptainSidebar open="m" />;
