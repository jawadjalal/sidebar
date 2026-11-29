import type { CSSProperties, ReactElement } from 'react';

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

  theme?: 'light' | 'dark' | 'auto';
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
  /** Missions open on first render. Default: the first one that needs you, else the first. */
  defaultOpen?: string[];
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
