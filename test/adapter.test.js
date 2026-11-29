import { describe, it, expect, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { fromUIMessages, useCaptainChat, agentTypeOf } from '../adapters/ai-sdk.js';

const user = (id, text) => ({ id, role: 'user', parts: [{ type: 'text', text }] });
const asst = (id, parts) => ({ id, role: 'assistant', parts });
const tool = (name, id, state, extra = {}) => ({ type: `tool-${name}`, toolCallId: id, state, input: { task: `${name} task` }, ...extra });

describe('fromUIMessages', () => {
  it('is empty and idle with no messages', () => {
    expect(fromUIMessages([])).toEqual({ captain: { name: 'Captain', state: 'idle', line: undefined }, missions: [], queue: [], history: [] });
  });
  it('makes a thinking mission from a submitted user message', () => {
    const d = fromUIMessages([user('u1', 'Move sign-in to passkeys\nand more')], { status: 'submitted' });
    expect(d.missions).toEqual([{ id: 'u1', title: 'Move sign-in to passkeys', state: 'thinking', agents: [] }]);
    expect(d.captain.state).toBe('thinking');
  });
  it('maps tool calls to agents and their states', () => {
    const d = fromUIMessages([user('u1', 'Brief'), asst('a1', [
      { type: 'text', text: 'Starting three lanes. Tests first.' },
      tool('runTests', 't1', 'input-available'),
      tool('runTests', 't2', 'output-available', { output: 'ok' }),
      tool('reviewDiff', 'r1', 'output-error', { errorText: 'Timed out' }),
      tool('search', 's1', 'input-streaming', { input: undefined }),
      { type: 'dynamic-tool', toolName: 'deploy', toolCallId: 'd1', state: 'output-denied', input: {} },
    ])], { status: 'streaming' });
    const m = d.missions[0];
    expect(m.agents.map(a => [a.name, a.type, a.state, a.step])).toEqual([
      ['runTests-01', 'tests', 'working', 'runTests task'],
      ['runTests-02', 'tests', 'done', 'runTests task'],
      ['reviewDiff-01', 'review', 'failed', 'Timed out'],
      ['search-01', 'research', 'queued', 'search'],
      ['deploy-01', 'ship', 'failed', 'Denied'],
    ]);
    expect(m.agents[0].id).toBe('t1');
    expect(m.state).toBe('waiting');
    expect(d.captain).toMatchObject({ state: 'waiting', line: 'Tests first.' });
  });
  it('puts approvals in Needs you and the Captain waits on you', () => {
    const d = fromUIMessages([user('u1', 'Brief'), asst('a1', [tool('deploy', 'd1', 'approval-requested', { approval: { id: 'ap1', requestReason: 'Deploy to production?' } })])], { status: 'ready' });
    expect(d.queue).toEqual([expect.objectContaining({ id: 'ap1', kind: 'approval', title: 'Deploy to production?', mission: 'u1', approvalId: 'ap1', from: { id: 'deploy-01', type: 'ship' } })]);
    expect(d.missions[0].state).toBe('asking'); expect(d.captain.state).toBe('asking');
  });
  it('turns ask tools into questions with options', () => {
    const d = fromUIMessages([user('u1', 'Brief'), asst('a1', [tool('askUser', 'k1', 'input-available', { input: { question: 'Keep the cookie?', options: ['Keep 7 days', 'Drop it'] } })])], { ask: ['askUser'], status: 'ready' });
    expect(d.queue[0]).toMatchObject({ kind: 'question', title: 'Keep the cookie?', options: ['Keep 7 days', 'Drop it'], toolCallId: 'k1', tool: 'askUser' });
  });
  it('reads data-agent parts for sub-agents the server streams', () => {
    const d = fromUIMessages([user('u1', 'Brief'), asst('a1', [{ type: 'data-agent', id: 'x', data: { id: 'research-07', type: 'research', state: 'working', step: 'Reading the RFC' } }])], { status: 'streaming' });
    expect(d.missions[0].agents).toEqual([expect.objectContaining({ id: 'research-07', type: 'research', state: 'working', step: 'Reading the RFC' })]);
  });
  it('moves finished missions to history and keeps the latest', () => {
    const d = fromUIMessages([
      user('u1', 'First'), asst('a1', [tool('runTests', 't1', 'output-available'), { type: 'text', text: 'All green.' }]),
      user('u2', 'Second'), asst('a2', [tool('build', 'b1', 'output-error', { errorText: 'x' })]),
      user('u3', 'Third'),
    ], { status: 'submitted', now: 5 });
    expect(d.missions.map(m => m.id)).toEqual(['u3']);
    expect(d.history.map(x => [x.title, x.outcome, x.detail])).toEqual([['Second', 'failed', undefined], ['First', 'shipped', 'All green.']]);
    expect(fromUIMessages([user('u1', 'First'), asst('a1', []), user('u2', 'Second')], { keep: 'all' }).missions.map(m => m.id)).toEqual(['u2', 'u1']);
  });
  it('sums metadata.cost into the budget', () => {
    expect(fromUIMessages([{ ...asst('a', []), metadata: { cost: 0.25 } }, { ...asst('b', []), metadata: { cost: 0.5 } }], { cap: 10 }).budget).toEqual({ spent: 0.75, cap: 10 });
  });
  it('goes offline on error and done when the chat is ready', () => {
    expect(fromUIMessages([user('u', 'x')], { status: 'error' }).captain.state).toBe('offline');
    expect(fromUIMessages([user('u', 'x'), asst('a', [{ type: 'text', text: 'Done.' }])], { status: 'ready' }).captain.state).toBe('done');
  });
  it('types agents from tool names', () => {
    expect(['runTests', 'reviewPR', 'webSearch', 'auditDeps', 'writeDocs', 'designScreen', 'deployPreview', 'editFile', 'weather'].map(agentTypeOf))
      .toEqual(['tests', 'review', 'research', 'security', 'docs', 'design', 'ship', 'build', 'weather']);
  });
});

describe('useCaptainChat', () => {
  it('answers approvals, questions and stop through the chat', () => {
    const chat = {
      status: 'ready',
      messages: [user('u1', 'Brief'), asst('a1', [
        tool('deploy', 'd1', 'approval-requested', { approval: { id: 'ap1' } }),
        tool('askUser', 'k1', 'input-available', { input: { question: 'Which?', options: ['A', 'B'] } }),
      ])],
      addToolApprovalResponse: vi.fn(), addToolOutput: vi.fn(), stop: vi.fn(),
    };
    const { result } = renderHook(() => useCaptainChat(chat, { ask: ['askUser'] }));
    const [approval, question] = result.current.queue;
    act(() => result.current.onResolve(approval, 'deny'));
    expect(chat.addToolApprovalResponse).toHaveBeenCalledWith({ id: 'ap1', approved: false });
    act(() => result.current.onResolve(question, 'B'));
    expect(chat.addToolOutput).toHaveBeenCalledWith({ tool: 'askUser', toolCallId: 'k1', output: 'B' });
    act(() => result.current.onMissionAction('u1', 'stop'));
    expect(chat.stop).toHaveBeenCalled();
    expect(result.current.captain.since).toBeGreaterThan(0);
  });
});
