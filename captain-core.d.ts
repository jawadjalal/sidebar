import type { Dispatch, MutableRefObject, SetStateAction } from 'react';
import type { CaptainState, AgentState, Agent, Mission, QueueItem, HistoryItem, Captain, Autonomy, Answer, CaptainSidebarProps } from './captain-sidebar';

export const DOM: boolean;
export const STATES: Record<CaptainState, string>;
export const AGENT_STATES: Record<AgentState, string>;
export const AUTONOMY: Record<Autonomy, string>;
export const AUTONOMY_LONG: Record<Autonomy, string>;
export const AGENT_ORDER: Record<AgentState, number>;

export interface Counts { n: number; done: number; working: number; needs: number; failed: number; queued: number }
export function count(agents: readonly Agent[]): Counts;

export type Summary =
  | { kind: 'done' | 'needs' | 'failed' | 'progress'; c: Counts; text: string }
  | { kind: 'state'; c: Counts; state: CaptainState; text: string };
/** The line under a mission's title, as data. */
export function summarize(m: Mission): Summary;
export function firstOpen(missions: readonly Mission[]): string[];

export type SearchResult =
  | { kind: 'queue'; id: string; label: string; sub: string; ref: QueueItem; group: string }
  | { kind: 'mission'; id: string; label: string; sub: string; ref: Mission; group: string }
  | { kind: 'history'; id: string; label: string; sub: string; ref: HistoryItem; group: string }
  | { kind: 'agent'; id: string; label: string; sub: string; ref: Agent; mission: Mission; group: string };
/** ⌘K's search over the sidebar's data: every word must match. */
export function search(
  data: { queue?: readonly QueueItem[]; missions?: readonly Mission[]; history?: readonly HistoryItem[] },
  query: string,
  options?: { limits?: Partial<Record<'queue' | 'missions' | 'history' | 'agents', number>> },
): SearchResult[];

export interface Snapshot { captain?: Captain; queue?: readonly QueueItem[]; history?: readonly HistoryItem[]; missions?: readonly Mission[] }
/** What changed between two snapshots, in sentences for a screen reader. */
export function describeChanges(prev: Snapshot | null, next: Snapshot): string[];
export function step(i: number, n: number, dir: 1 | -1): number;
export function wrap(i: number, n: number, dir: 1 | -1): number;

/** Controlled when `value` is given, uncontrolled otherwise. */
export function useControllable<T>(value: T | undefined, defaultValue: T, onChange?: (v: T) => void): [T, Dispatch<SetStateAction<T>>];
/** Same result on the server and on the first client render, then follows the browser. */
export function useMedia(query: string): boolean;
export function useReducedMotion(): boolean;
export function useHotkeys(enabled: boolean, map: Record<string, (e: KeyboardEvent) => void>): void;
export function useAnnouncer(data: Snapshot, options?: { enabled?: boolean; max?: number }): { log: { id: number; text: string }[]; say(text: string): void };

export interface SidebarState {
  open: Set<string>;
  setOpen: Dispatch<SetStateAction<string[]>>;
  toggle(id: string, open?: boolean): void;
  isOpen(id: string): boolean;
  collapsed: boolean;
  setCollapsed: Dispatch<SetStateAction<boolean>>;
  searchOpen: boolean;
  setSearchOpen: Dispatch<SetStateAction<boolean>>;
  historyOpen: boolean;
  setHistoryOpen: Dispatch<SetStateAction<boolean>>;
  /** The queue item whose answers are showing. */
  activeQueue: string | undefined;
  setActiveQueue(id: string | null): void;
  queueAll: boolean;
  setQueueAll: Dispatch<SetStateAction<boolean>>;
  /** Queue items on their way out after an answer. */
  leaving: Record<string, 1>;
  /** Answers a queue item: it folds away, then onResolve runs. */
  resolve(item: QueueItem, answer: Answer): void;
  reduced: boolean;
  focusCaptain: MutableRefObject<(() => void) | null>;
}
/** The whole sidebar's state with no markup. Takes the same props as <CaptainSidebar />. */
export function useCaptainSidebar(props: CaptainSidebarProps): SidebarState;
/** Arrow keys, Home and End over [data-k] items in `root`; Left and Right fold missions (mirrored in RTL). */
export function rovingKeyDown(
  e: KeyboardEvent | { key: string; target: EventTarget | null; shiftKey?: boolean; preventDefault(): void },
  root: HTMLElement,
  handlers?: { selector?: string; onToggle?(id: string, open: boolean): void; onMenu?(id: string, el: HTMLElement): void; onEscape?(el: HTMLElement): void },
): void;
