"use client";
// A working Captain chat: the AI SDK's useChat for the conversation, the Captain sidebar for the swarm and what needs you.
// The sidebar files came from the registry: npx shadcn@latest add https://captain-sidebar.vercel.app/r/captain-ai-sdk.json
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, lastAssistantMessageIsCompleteWithApprovalResponses, type UIMessage } from "ai";
import { useEffect, useRef, useState } from "react";
import { CaptainSidebar } from "~/components/captain/captain-sidebar";
import { useCaptainChat } from "~/components/captain/adapters/ai-sdk";

const STATE: Record<string, string> = { "input-streaming": "starting", "input-available": "working", "approval-requested": "needs you", "approval-responded": "approved", "output-available": "done", "output-error": "failed", "output-denied": "denied" };

function Message({ m }: { m: UIMessage }) {
  if (m.role === "user") return <p className="ml-auto max-w-[80%] rounded-lg bg-neutral-900 px-3 py-2 text-white">{m.parts.map((p) => (p.type === "text" ? p.text : "")).join("")}</p>;
  return (
    <div className="flex flex-col gap-2">
      {m.parts.map((p, i) => {
        if (p.type === "text") return <p key={i} className="leading-6">{p.text}</p>;
        if (p.type.startsWith("tool-") && "state" in p) {
          const input = "input" in p ? (p.input as { task?: string } | undefined) : undefined;
          return (
            <p key={i} className="flex gap-2 text-sm text-neutral-500">
              <span className="font-medium text-neutral-800">{p.type.slice(5)}</span>
              <span className="truncate">{input?.task}</span>
              <span className="ml-auto shrink-0">{STATE[String(p.state)] ?? String(p.state)}</span>
            </p>
          );
        }
        return null;
      })}
    </div>
  );
}

export function CaptainChat() {
  const chat = useChat({ transport: new DefaultChatTransport({ api: "/api/chat" }), sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses });
  const captain = useCaptainChat(chat);
  const [input, setInput] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const busy = chat.status === "submitted" || chat.status === "streaming";
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [chat.messages]);

  return (
    <div className="flex h-dvh gap-2 bg-neutral-100 p-2">
      <CaptainSidebar {...captain} workspace={{ name: "T3 app", color: "#C7F33A" }} emptyText="No missions yet. Tell the Captain what you need." />
      <main className="flex min-w-0 flex-1 flex-col rounded-2xl bg-white shadow-sm">
        <div className="flex-1 overflow-y-auto">
          <div className="mx-auto flex max-w-2xl flex-col gap-5 px-6 py-8" aria-live="polite">
            {chat.messages.length === 0 && <p className="text-neutral-500">Tell the Captain what you need. It plans the work and runs the swarm in the sidebar.</p>}
            {chat.messages.map((m) => <Message key={m.id} m={m} />)}
            {chat.error && <p role="alert" className="text-red-700">Something went wrong: {chat.error.message}</p>}
            <div ref={end} />
          </div>
        </div>
        <form
          className="mx-auto mb-6 flex w-full max-w-2xl gap-2 px-6"
          onSubmit={(e) => { e.preventDefault(); if (!input.trim() || busy) return; void chat.sendMessage({ text: input }); setInput(""); }}
        >
          <label htmlFor="brief" className="sr-only">Your brief for the Captain</label>
          <input id="brief" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Move sign-in to passkeys" className="h-11 flex-1 rounded-lg border border-neutral-300 px-3 outline-none focus:border-neutral-900" />
          {busy ? (
            <button type="button" onClick={() => void chat.stop()} className="h-11 rounded-lg px-4 text-neutral-700 hover:bg-neutral-100">Stop</button>
          ) : (
            <button type="submit" className="h-11 rounded-lg bg-neutral-900 px-4 text-white">Send</button>
          )}
        </form>
      </main>
    </div>
  );
}
