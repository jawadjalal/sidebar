import type { CSSProperties, ReactElement, ReactNode } from 'react';
export { useCaptainSidebar, useAnnouncer, search, summarize, count } from './captain-core';
export type { SidebarState, SearchResult, Summary, Counts } from './captain-core';

/** The Captain's states. Shared with composer-kit's lead: thinking, planning, delegating, waiting, reviewing, merging, done. */
export type CaptainState = 'idle' | 'thinking' | 'planning' | 'delegating' | 'waiting' | 'asking' | 'reviewing' | 'merging' | 'done' | 'paused' | 'offline';
/** How much the Captain may do without you. Same values as composer-kit: ask first, ask only on risky steps, or never ask. */
export type Autonomy = 'ask' | 'risk' | 'full';
/** Agent types with a built-in mark and colour; any other string gets a stable mark and colour from its name. */
export type AgentType = 'review' | 'tests' | 'build' | 'research' | 'security' | 'docs' | 'design' | 'ship' | (string & {});
export type AgentState = 'queued' | 'working' | 'needs' | 'failed' | 'done';

export interface Captain {
  name?: string;
  state: CaptainState;
  /** What it is doing now, in one line. It types itself in when the state or the sentence changes (not when only a number changes). */
  line?: string;
  /** Epoch ms when the current state started; drives the m:ss timer. */
  since?: number;
}
export interface Agent {
  id: string;
  type: AgentType;
  state: AgentState;
  name?: string;
  /** The step it is on ("Editing api/login.ts") or, when state is 'needs', the question. */
  step?: string;
  /** Time spent working, in ms. */
  ms?: number;
}
export interface Mission {
  id: string;
  title: string;
  /** The mission's phase, in the Captain's vocabulary. */
  state: CaptainState;
  agents: Agent[];
  paused?: boolean;
  /** Dollars spent on this mission so far. */
  cost?: number;
}
export interface QueueItem {
  id: string;
  kind: 'question' | 'approval' | 'conflict';
  title: string;
  /** For questions: up to two answers, shown as buttons. The first is the primary. */
  options?: string[];
  mission?: string;
  from?: { id: string; type: AgentType };
  /** For conflicts: the other agent. */
  vs?: { id: string; type: AgentType };
  /** Epoch ms. */
  at?: number;
}
export interface HistoryItem {
  id: string;
  title: string;
  outcome: 'merged' | 'shipped' | 'stopped' | 'failed';
  detail?: string;
  agents?: number;
  cost?: number;
  /** Epoch ms. */
  at: number;
}
export interface Budget { spent: number; cap: number }
export type MissionAction = 'pause' | 'resume' | 'stop' | 'add' | 'open';
/** For questions: the option text. For approvals: 'approve' or 'deny'. For conflicts: 'a' (keep from) or 'b' (keep vs). */
export type Answer = string;

export interface CaptainSidebarProps {
  captain?: Captain;
  missions?: Mission[];
  queue?: QueueItem[];
  history?: HistoryItem[];
  budget?: Budget;
  autonomy?: Autonomy;
  /** Agent types the Captain may use. Defaults to all eight. */
  roster?: AgentType[];
  workspace?: { name: string; color?: string };
  workspaces?: { name: string; color?: string }[];

  /** 'inherit' leaves data-theme off, so the app's .dark or [data-theme] decides. */
  theme?: 'light' | 'dark' | 'auto' | 'inherit';
  /** 'auto' (default): a panel on desktop, a bottom sheet under 640px. 'rail' starts collapsed. */
  layout?: 'auto' | 'panel' | 'rail' | 'sheet';
  density?: 'compact' | 'regular' | 'comfy';
  /** The one colour: things that need you. Default #2F5BFF. */
  accent?: string;
  /** 0 to 1: frosted glass and grain. 0 turns the backdrop blur off entirely (the fastest setting). Default 0.6. */
  glass?: number;
  /** Panel width in px. Default 296. */
  width?: number;
  /** Position the sheet, dim and palette inside the host instead of the viewport (for previews and playgrounds). */
  contained?: boolean;
  /** Show a "Simulated data" line in the footer. */
  simulated?: boolean;
  /** Open missions, controlled. Pair with onOpenChange. */
  open?: string[];
  /** Missions open on first render, uncontrolled. Default: the first one that needs you, else the first. */
  defaultOpen?: string[];
  onOpenChange?(open: string[]): void;
  /** The rail, controlled. Pair with onCollapsedChange. */
  collapsed?: boolean;
  defaultCollapsed?: boolean;
  onCollapsedChange?(collapsed: boolean): void;
  /** ⌘K, controlled. */
  searchOpen?: boolean;
  onSearchOpenChange?(open: boolean): void;
  /** History, controlled or not. Folded by default. */
  historyOpen?: boolean;
  defaultHistoryOpen?: boolean;
  onHistoryOpenChange?(open: boolean): void;
  /** The mission actions your app supports, shown on an open mission and in its menu. Default: all of them when onMissionAction is set, else none. */
  missionActions?: ('pause' | 'add' | 'stop')[];
  /** Show the agent roster in the footer (each type, how many are working, and a menu to turn types off). */
  showRoster?: boolean;
  /** Announce changes (state, what needs you, finished missions) in a polite live region. Default true. */
  announce?: boolean;
  /** Put the tokens and the CSS in <head> on mount. Default true; set false when you import captain-sidebar.css yourself. */
  injectStyles?: boolean;
  /** The nav landmark's name. Default 'Captain'. */
  label?: string;
  /** Text when there are no missions. */
  emptyText?: string;
  /** Writing direction; by default it follows the page. */
  dir?: 'ltr' | 'rtl' | 'auto';
  className?: string;
  /** Sidebar parts to compose your own layout. With none, Root renders the whole sidebar. */
  children?: ReactNode;
  /** Id of the selected item ('captain', a mission, a history item); it gets the row tint. */
  selected?: string;
  /** ⌘K search, ⌘J the Captain, ⌘\ collapse. Default true; turn off on all but one sidebar per page. */
  hotkeys?: boolean;
  style?: CSSProperties;

  onOpen?(kind: 'captain' | 'queue' | 'mission', id: string): void;
  onSelect?(kind: 'mission' | 'history' | 'agent', id: string): void;
  onResolve?(item: QueueItem, answer: Answer): void;
  onMissionAction?(missionId: string | '*', action: MissionAction): void;
  onAutonomyChange?(autonomy: Autonomy): void;
  onBudgetChange?(cap: number): void;
  onRosterChange?(roster: AgentType[]): void;
  onLayoutChange?(layout: 'panel' | 'rail'): void;
  onWorkspace?(workspace: { name: string; color?: string }): void;
}

export function CaptainSidebar(props: CaptainSidebarProps): ReactElement;
export default CaptainSidebar;

/** What parts read from Sidebar.Root. */
export interface SidebarContext {
  p: CaptainSidebarProps;
  st: import('./captain-core').SidebarState;
  mode: 'panel' | 'rail' | 'sheet';
  dark: boolean;
  accent: string;
}
export function useSidebar(): SidebarContext;
export function SidebarRoot(props: CaptainSidebarProps): ReactElement;
export function SidebarHeader(): ReactElement | null;
export function SidebarCaptain(): ReactElement | null;
export function SidebarContent(props: { children?: ReactNode }): ReactElement;
export function SidebarSection(props: { title: ReactNode; count?: number; children?: ReactNode }): ReactElement;
export function SidebarQueue(props: { limit?: number }): ReactElement | null;
export function SidebarMissions(): ReactElement;
export function SidebarHistory(props: { limit?: number }): ReactElement | null;
export function SidebarFooter(): ReactElement;
export function SidebarRail(): ReactElement;
/** The parts: <Sidebar.Root><Sidebar.Captain /><Sidebar.Content /><Sidebar.Footer /></Sidebar.Root>. */
export const Sidebar: {
  Root: typeof SidebarRoot; Header: typeof SidebarHeader; Captain: typeof SidebarCaptain; Content: typeof SidebarContent; Section: typeof SidebarSection;
  Queue: typeof SidebarQueue; Missions: typeof SidebarMissions; History: typeof SidebarHistory; Footer: typeof SidebarFooter; Rail: typeof SidebarRail;
};
/** Puts the tokens (if the app has not loaded them) and the CSS in <head>, once. */
export function ensureStyles(doc?: Document | null): void;
/** The shared --captain-* tokens (composer TOKENS.md 1.0) as CSS. */
export const TOKENS: string;
/** Labels for every Captain state. */
export const STATES: Record<CaptainState, string>;
/** The eight built-in agent types: [label, mark, colour]. */
export const TYPES: Record<string, [string, string, string]>;
/** The component's stylesheet, for server rendering. It is also injected on first mount. */
export const CSS: string;

/** The Captain's mark: one at the centre and six around it, with one motion per state. `at` (ms) draws a still pose. */
export function Helm(props: { s?: CaptainState; size?: number; at?: number }): ReactElement;
/** A pose of the mark: [core scale, then radius, scale and opacity for each of the six]. Pure, for recordings. */
export function pose(state: CaptainState, msInState: number, pageMs: number): number[];
export type IconName = 'search' | 'panel' | 'updown' | 'chev' | 'more' | 'plus' | 'check' | 'x' | 'ask' | 'stamp' | 'clash' | 'pause' | 'play' | 'stop' | 'warn' | 'clock';
/** An interface icon: 24 px grid, 1.5 px stroke. */
export function Ic(props: { i: IconName; s?: number }): ReactElement;
export const ICONS: IconName[];
/** The two springs every motion uses, as CSS linear() easings. */
export const SPRING: string;
export const BOUNCE: string;
