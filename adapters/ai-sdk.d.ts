import type { Captain, Mission, QueueItem, HistoryItem, Budget, AgentType, Answer, MissionAction } from '../captain-sidebar';

/** The parts of a UIMessage the adapter reads. `UIMessage` from 'ai' fits it. */
export interface UIMessageLike {
  id: string;
  role: 'system' | 'user' | 'assistant';
  parts: readonly any[];
  metadata?: unknown;
}
/** useChat's status. */
export type ChatStatusLike = 'submitted' | 'streaming' | 'ready' | 'error';

export interface FromUIMessagesOptions {
  status?: ChatStatusLike;
  /** The mission title for a user message. Default: its first line, up to 80 characters. */
  title?(message: UIMessageLike): string;
  /** Name and type the agent behind a tool call. Default: `<tool>-01`, typed from the tool's name. */
  agent?(part: any, toolName: string): { id?: string; name?: string; type?: AgentType } | null | undefined;
  /** Client-side tools that ask you something. Their input `{ question, options }` shows in Needs you; your answer goes back with addToolOutput. */
  ask?: readonly string[];
  /** 'last' (default) moves finished missions, all but the latest, to history. 'all' keeps every mission. */
  keep?: 'last' | 'all';
  /** The Captain's name. Default 'Captain'. */
  captain?: string;
  /** The budget cap, when messages carry `metadata.cost`. */
  cap?: number;
  now?: number;
}
export interface CaptainChatQueueItem extends QueueItem {
  approvalId?: string;
  toolCallId?: string;
  tool?: string;
}
export interface CaptainChatData {
  captain: Captain;
  missions: Mission[];
  queue: CaptainChatQueueItem[];
  history: HistoryItem[];
  budget?: Budget;
}
/** Pure: UIMessages in, the sidebar's data out. */
export function fromUIMessages(messages: readonly UIMessageLike[], options?: FromUIMessagesOptions): CaptainChatData;
export function agentTypeOf(toolName: string): AgentType;
export function isToolPart(part: any): boolean;
export function toolNameOf(part: any): string;

/** What the hook needs from useChat's return value. */
export interface ChatLike {
  messages: readonly UIMessageLike[];
  status: ChatStatusLike;
  addToolApprovalResponse?(r: { id: string; approved: boolean; reason?: string }): unknown;
  addToolOutput?(r: { tool: any; toolCallId: string; output: any }): unknown;
  stop?(): unknown;
}
export interface UseCaptainChatOptions extends Omit<FromUIMessagesOptions, 'status' | 'now'> {
  onResolve?(item: CaptainChatQueueItem, answer: Answer): void;
  onMissionAction?(missionId: string, action: MissionAction): void;
}
/** Spread the result on <CaptainSidebar />: data plus onResolve (approvals and questions) and onMissionAction (stop). */
export function useCaptainChat(chat: ChatLike, options?: UseCaptainChatOptions): CaptainChatData & {
  onResolve(item: QueueItem, answer: Answer): void;
  onMissionAction(missionId: string, action: MissionAction): void;
  /** A chat can stop, not pause. */
  missionActions: ('pause' | 'add' | 'stop')[];
};
