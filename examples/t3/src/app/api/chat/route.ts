// The Captain's chat route. With MORPH_API_KEY set, the Captain's reply streams from Morph (an OpenAI-compatible API);
// without it, a scripted reply streams instead, so the example runs with no key. Either way the agents are tool calls
// streamed as UI message parts, and the last lane asks for your approval before it ships. The sidebar shows all of it.
import { createUIMessageStream, createUIMessageStreamResponse, streamText, type UIMessage, type UIMessageStreamWriter } from "ai";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { env } from "~/env";

export const maxDuration = 120;

type Lane = { tool: string; task: string; when: RegExp };
const LANES: Lane[] = [
  { tool: "research", task: "Read the code and the notes it touches", when: /./ },
  { tool: "build", task: "Make the change", when: /./ },
  { tool: "runTests", task: "Write and run the tests", when: /./ },
  { tool: "securityReview", task: "Check the security of the change", when: /auth|sign|login|passkey|token|secur|pay|password|session/i },
  { tool: "writeDocs", task: "Update the docs", when: /doc|readme|api|guide|explain/i },
  { tool: "reviewDiff", task: "Review every diff", when: /./ },
];
const SHIP = { tool: "deployPreview", task: "Ship it behind a flag" };
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const textOf = (m: UIMessage) => m.parts.map((p) => (p.type === "text" ? p.text : "")).join("");
const id = () => Math.random().toString(36).slice(2, 10);

async function say(writer: UIMessageStreamWriter, text: string | AsyncIterable<string>) {
  const tid = id();
  writer.write({ type: "text-start", id: tid });
  if (typeof text === "string") for (const w of text.split(/(?<= )/)) { writer.write({ type: "text-delta", id: tid, delta: w }); await wait(28); }
  else for await (const delta of text) writer.write({ type: "text-delta", id: tid, delta });
  writer.write({ type: "text-end", id: tid });
}

function captainReply(messages: UIMessage[], lanes: Lane[]): string | AsyncIterable<string> {
  const plan = `${lanes.length} lanes: ${lanes.map((l) => l.task.toLowerCase()).join(", ")}, then ship behind a flag.`;
  if (!env.MORPH_API_KEY) return `On it. I split this into ${plan} Each lane gets an agent, and a reviewer checks every diff before anything merges.`;
  const morph = createOpenAICompatible({ name: "morph", baseURL: "https://api.morphllm.com/v1", apiKey: env.MORPH_API_KEY });
  const result = streamText({
    model: morph("morph-dsv41flash-1017"),
    system: `You are the Captain, an agent that plans software work and runs a swarm of agents. Reply in two short sentences, plain words, no lists or markdown: what you understood and how you split it. The plan is fixed: ${plan}`,
    messages: messages.filter((m) => m.role === "user").slice(-3).map((m) => ({ role: "user" as const, content: textOf(m) })),
    maxOutputTokens: 6000,
  });
  return result.textStream;
}

export async function POST(req: Request) {
  const { messages } = (await req.json()) as { messages: UIMessage[] };
  const last = messages.at(-1);

  const stream = createUIMessageStream({
    // With the original messages, a reply after an approval continues the same assistant message instead of starting a copy.
    originalMessages: messages,
    execute: async ({ writer }) => {
      writer.write({ type: "start" });
      writer.write({ type: "start-step" });

      // You answered the approval in the sidebar: ship, or stop.
      const answered = last?.role === "assistant" ? last.parts.find((p) => p.type === `tool-${SHIP.tool}` && "state" in p && p.state === "approval-responded") : undefined;
      if (answered && "approval" in answered && answered.approval && "toolCallId" in answered) {
        if (answered.approval.approved) {
          await wait(900);
          writer.write({ type: "tool-output-available", toolCallId: answered.toolCallId, output: { url: "https://preview.example.com", flag: "on for staff" } });
          await say(writer, "Shipped behind a flag, on for staff only. Merged into main.");
        } else {
          writer.write({ type: "tool-output-denied", toolCallId: answered.toolCallId });
          await say(writer, "Stopped before shipping. The branch is still there if you want it later.");
        }
        writer.write({ type: "finish-step" });
        writer.write({ type: "finish" });
        return;
      }

      // A new brief: the Captain answers, then the swarm runs.
      const brief = last ? textOf(last) : "";
      const lanes = LANES.filter((l) => l.when.test(brief));
      try { await say(writer, captainReply(messages, lanes)); } catch { await say(writer, `On it. ${lanes.length} lanes, then ship behind a flag.`); }
      const calls = lanes.map((l) => ({ ...l, toolCallId: `call_${id()}` }));
      for (const c of calls) {
        writer.write({ type: "tool-input-start", toolCallId: c.toolCallId, toolName: c.tool });
        await wait(160);
        writer.write({ type: "tool-input-available", toolCallId: c.toolCallId, toolName: c.tool, input: { task: c.task } });
      }
      for (const [i, c] of calls.entries()) {
        await wait(700 + (i % 3) * 350);
        writer.write({ type: "tool-output-available", toolCallId: c.toolCallId, output: { ok: true } });
      }
      const ship = `call_${id()}`;
      writer.write({ type: "tool-input-start", toolCallId: ship, toolName: SHIP.tool });
      writer.write({ type: "tool-input-available", toolCallId: ship, toolName: SHIP.tool, input: { task: SHIP.task } });
      await wait(300);
      writer.write({ type: "tool-approval-request", toolCallId: ship, approvalId: `approval_${id()}`, reason: "Ship it behind a flag for staff?" });
      await say(writer, "Everything passed review. Shipping waits for your approval in the sidebar.");
      writer.write({ type: "finish-step" });
      writer.write({ type: "finish" });
    },
  });
  return createUIMessageStreamResponse({ stream });
}
