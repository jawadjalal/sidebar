// @ts-nocheck -- the types are in ai-sdk.d.ts
'use client';
/*! captain-sidebar/ai-sdk · MIT · https://github.com/jawadjalal/sidebar
   The Vercel AI SDK adapter: turns useChat's UIMessages into the sidebar's data, and the sidebar's answers back into
   addToolApprovalResponse and addToolOutput. Each user message is a mission; each tool call under it is an agent. */
import { useMemo, useRef, useCallback } from 'react';

const KNOWN = ['review', 'tests', 'build', 'research', 'security', 'docs', 'design', 'ship'];
const GUESS = [[/ (deploy|release|publish|ship|merge)/, 'ship'], [/ (test|spec|qa|e2e)/, 'tests'], [/ (review|lint|check)/, 'review'], [/ (search|read|fetch|find|look|browse|research|crawl)/, 'research'], [/ (secur|auth|vuln|audit)/, 'security'], [/ (doc|readme|changelog)/, 'docs'], [/ (design|ui|style|image)/, 'design']];
/** The agent type for a tool name: a built-in type when the name says one, else the name itself (it gets its own mark). */
export function agentTypeOf(name) {
  const words = String(name).replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean), w = ' ' + words.join(' ') + ' ';
  const known = KNOWN.find(k => words.includes(k) || (k === 'tests' && words.includes('test')));
  if (known) return known;
  const g = GUESS.find(([r]) => r.test(w)); if (g) return g[1];
  return /write|edit|code|make|build|run|exec|fix|patch/.test(w) ? 'build' : String(name);
}
const TOOL_STATE = { 'input-streaming': 'queued', 'input-available': 'working', 'approval-requested': 'needs', 'approval-responded': 'working', 'output-available': 'done', 'output-error': 'failed', 'output-denied': 'failed' };
export const isToolPart = p => p && (p.type === 'dynamic-tool' || (typeof p.type === 'string' && p.type.startsWith('tool-')));
export const toolNameOf = p => (p.type === 'dynamic-tool' ? p.toolName : p.type.slice(5));
const textOf = m => (m.parts || []).filter(p => p.type === 'text').map(p => p.text).join('');
const firstLine = (t, n = 80) => { const s = String(t || '').trim().split('\n')[0]; return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s; };
const lastSentence = t => { const s = String(t || '').replace(/\s+/g, ' ').trim(); if (!s) return ''; const parts = s.split(/(?<=[.!?])\s+/); return firstLine(parts[parts.length - 1] || s, 96); };
function stepOf(p, name) {
  if (p.state === 'output-error') return p.errorText || 'Failed';
  if (p.state === 'output-denied') return 'Denied';
  if (p.state === 'approval-requested') return p.approval?.requestReason || `Wants to run ${name}`;
  const i = p.input;
  if (i && typeof i === 'object') { const v = i.step ?? i.task ?? i.title ?? i.description ?? i.query ?? Object.values(i).find(x => typeof x === 'string'); if (v) return firstLine(v, 120); }
  return name;
}

/**
 * Pure: UIMessages and the chat's status in, the sidebar's data out ({ captain, missions, queue, history, budget? }).
 * Options: `title(userMessage)`, `agent(part, toolName)` to name and type agents, `ask` (client-side tools that ask you
 * a question: their input `{ question, options }` becomes a question in Needs you), `keep` ('last' moves finished
 * missions to history, 'all' keeps them), and `captain` (its name).
 */
export function fromUIMessages(messages = [], o = {}) {
  const status = o.status || 'ready', ask = new Set(o.ask || []), now = o.now ?? Date.now();
  const missions = [], queue = [];
  let cur = null, spent = 0, costed = false;
  for (const m of messages) {
    if (m.metadata && typeof m.metadata.cost === 'number') { spent += m.metadata.cost; costed = true; }
    if (m.role === 'user') {
      cur = { id: m.id, title: o.title ? o.title(m) : firstLine(textOf(m)) || 'Untitled', state: 'thinking', agents: [], text: '', at: m.metadata?.createdAt };
      missions.push(cur); continue;
    }
    if (m.role !== 'assistant') continue;
    if (!cur) { cur = { id: m.id, title: 'Captain', state: 'thinking', agents: [], text: '' }; missions.push(cur); }
    const byId = new Map(cur.agents.map(a => [a.id, a])), n = cur.n || (cur.n = {});
    for (const p of m.parts || []) {
      if (p.type === 'text') { cur.text += (cur.text ? '\n' : '') + p.text; continue; }
      if (p.type === 'data-agent' && p.data) {
        const d = p.data, a = byId.get(d.id) || { id: d.id };
        Object.assign(a, { type: d.type || a.type || 'build', state: d.state || a.state || 'working', step: d.step ?? a.step, name: d.name ?? a.name, ms: d.ms ?? a.ms });
        if (!byId.has(a.id)) { byId.set(a.id, a); cur.agents.push(a); }
        continue;
      }
      if (!isToolPart(p)) continue;
      const name = toolNameOf(p), custom = o.agent ? o.agent(p, name) : null;
      n[name] = (n[name] || 0) + 1;
      const label = custom?.name || (typeof p.input?.agent === 'string' ? p.input.agent : `${name}-${String(n[name]).padStart(2, '0')}`), id = custom?.id || p.toolCallId || label;
      let state = TOOL_STATE[p.state] || 'working';
      const asking = ask.has(name) && p.state === 'input-available';
      if (asking) state = 'needs';
      const a = { id, toolCallId: p.toolCallId, type: custom?.type || agentTypeOf(name), state, step: asking ? p.input?.question || stepOf(p, name) : stepOf(p, name), name: label };
      const was = byId.get(id); if (was) Object.assign(was, a); else { byId.set(id, a); cur.agents.push(a); }
      if (p.state === 'approval-requested' && p.approval) queue.push({ id: p.approval.id, kind: 'approval', title: p.approval.requestReason || `Let ${label} run ${name}?`, mission: cur.id, from: { id: label, type: a.type }, at: now, approvalId: p.approval.id, toolCallId: p.toolCallId, tool: name });
      else if (asking) queue.push({ id: p.toolCallId, kind: 'question', title: p.input?.question || `${label} has a question`, options: p.input?.options, mission: cur.id, from: { id: label, type: a.type }, at: now, toolCallId: p.toolCallId, tool: name });
    }
  }
  missions.forEach((mi, i) => {
    const last = i === missions.length - 1, c = { needs: 0, working: 0, queued: 0, failed: 0, done: 0 };
    for (const a of mi.agents) c[a.state]++;
    const busy = last && (status === 'submitted' || status === 'streaming');
    if (c.needs) mi.state = 'asking';
    else if (busy) mi.state = status === 'submitted' && !mi.agents.length ? 'thinking' : c.working || c.queued ? (c.done ? 'waiting' : 'delegating') : mi.agents.length ? 'reviewing' : 'thinking';
    else if (last && status === 'error') mi.state = 'done';
    else mi.state = c.working || c.queued ? 'waiting' : 'done';
    mi.failed = c.failed > 0 || (last && status === 'error');
  });
  const keepAll = o.keep === 'all', history = [];
  const live = missions.filter((mi, i) => {
    if (keepAll || i === missions.length - 1 || mi.state !== 'done') return true;
    history.unshift({ id: 'h' + mi.id, title: mi.title, outcome: mi.failed ? 'failed' : 'shipped', detail: lastSentence(mi.text) || undefined, agents: mi.agents.length, at: mi.at ? +new Date(mi.at) : now });
    return false;
  });
  const top = missions[missions.length - 1];
  const capState = !top ? 'idle' : status === 'error' ? 'offline' : top.state === 'done' ? 'done' : top.state;
  const captain = { name: o.captain || 'Captain', state: capState, line: top ? (top.agents.find(a => a.state === 'needs')?.step || lastSentence(top.text) || undefined) : undefined };
  // newest first, like the sidebar's own order
  const out = { captain, missions: live.reverse().map(({ text, failed, at, n, ...m }) => m), queue, history };
  if (costed) out.budget = { spent, cap: o.cap ?? 0 };
  return out;
}

/**
 * The hook: give it what useChat returns and spread the result on <CaptainSidebar />.
 *   const chat = useChat({ ... }); const captain = useCaptainChat(chat);
 *   <CaptainSidebar {...captain} />
 * Approvals answer with chat.addToolApprovalResponse; questions from `ask` tools answer with chat.addToolOutput;
 * stopping a mission calls chat.stop().
 */
export function useCaptainChat(chat, o = {}) {
  const { messages, status } = chat;
  const data = useMemo(() => fromUIMessages(messages, { ...o, status }), [messages, status, o.keep, o.captain, o.cap]);
  const since = useRef({ s: null, t: 0 });
  if (since.current.s !== data.captain.state) since.current = { s: data.captain.state, t: Date.now() };
  const ref = useRef(chat); ref.current = chat;
  const oref = useRef(o); oref.current = o;
  const onResolve = useCallback((q, a) => {
    const c = ref.current;
    if (q.kind === 'approval' && q.approvalId) c.addToolApprovalResponse?.({ id: q.approvalId, approved: a !== 'deny' });
    else if (q.toolCallId && q.tool) c.addToolOutput?.({ tool: q.tool, toolCallId: q.toolCallId, output: a });
    oref.current.onResolve?.(q, a);
  }, []);
  const onMissionAction = useCallback((id, a) => { if (a === 'stop') ref.current.stop?.(); oref.current.onMissionAction?.(id, a); }, []);
  return { ...data, captain: { ...data.captain, since: since.current.t }, onResolve, onMissionAction, missionActions: ['stop'] };
}
