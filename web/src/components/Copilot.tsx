"use client";

import clsx from "clsx";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CHAT_KEYS, useSessionState } from "@/lib/useSessionState";
import { Check, ChevronDown, ChevronRight, Loader2, Send } from "lucide-react";
import { api } from "@/lib/client-api";

export interface Proposal {
  id: string;
  kind: "create_task" | "update_campaign" | "update_opportunity";
  summary: string;
  payload: Record<string, unknown>;
}
interface ToolTrace {
  name: string;
  args: Record<string, unknown>;
  summary: string;
}
interface Msg {
  role: "user" | "assistant";
  content: string;
  trace?: ToolTrace[];
  proposals?: Proposal[];
  model?: string;
  error?: boolean;
}

/** One complete workflow: diagnose → follow-up → what-if → strategy signal → task (confirmed by the user) → honest "can't answer". */
const DEMO: { label: string; q: string }[] = [
  { label: "Diagnose", q: "Which campaign is underperforming most right now, and why?" },
  { label: "Follow-up", q: "Is that a cost problem or a quality problem? Show me the numbers behind it." },
  { label: "What-if", q: "What happens if we move ₹15,000 from it to Student Referrals?" },
  { label: "Strategy", q: "Which of our five 2027 bets is failing its early signal, and what does the playbook say?" },
  { label: "Act", q: "Draft a task for that bet's owner with the playbook action, due in 7 days." },
  { label: "Limits", q: "How many of our attendees came from Pune colleges?" },
];

const SUGGESTIONS = [
  "Are we on track to hit the visitor goal? What's driving the gap?",
  "Which campaigns should we scale, fix or stop: and why?",
  "Which 2027 bet should we double down on, and which is failing?",
  "Where is the biggest bottleneck in the funnel right now?",
  "If we move Paid Social's remaining budget to Student Referrals, what happens?",
  "Which sponsor channels actually produced confirmed money?",
  "What do visitors ask Cupa that it can't answer?",
];

function Markdownish({ text }: { text: string }) {
  // Minimal, safe rendering: bold, bullets, line breaks.
  const lines = text.split("\n");
  return (
    <div className="space-y-1">
      {lines.map((l, i) => {
        const bullet = /^\s*[-*•]\s+/.test(l);
        const content = l.replace(/^\s*[-*•]\s+/, "");
        const parts = content.split(/(\*\*[^*]+\*\*)/g).map((p, j) =>
          p.startsWith("**") && p.endsWith("**") ? <strong key={j}>{p.slice(2, -2)}</strong> : <span key={j}>{p}</span>,
        );
        if (!l.trim()) return <div key={i} className="h-1" />;
        return bullet ? (
          <div key={i} className="flex gap-2 pl-1">
            <span className="text-muted">•</span>
            <div>{parts}</div>
          </div>
        ) : (
          <div key={i}>{parts}</div>
        );
      })}
    </div>
  );
}

function ProposalCard({ p, onDone }: { p: Proposal; onDone: (msg: string) => void }) {
  const [state, setState] = useState<"idle" | "busy" | "done" | "dismissed">("idle");
  const [err, setErr] = useState<string | null>(null);
  const router = useRouter();
  const confirm = async () => {
    setState("busy");
    setErr(null);
    try {
      if (p.kind === "create_task") await api("/api/tasks", "POST", { ...p.payload, source: "copilot" });
      else if (p.kind === "update_campaign") await api(`/api/campaigns/${p.payload.campaign_id}`, "PATCH", p.payload);
      else if (p.kind === "update_opportunity") await api(`/api/sponsors/opportunities/${p.payload.opportunity_id}/stage`, "POST", p.payload);
      setState("done");
      onDone(p.kind === "create_task" ? "Task created" : "Updated");
      router.refresh();
    } catch (e) {
      setErr((e as Error).message);
      setState("idle");
    }
  };
  if (state === "dismissed") return null;
  return (
    <div className="rounded-lg border border-indigo-200 bg-indigo-50/60 p-2.5 text-xs">
      <div className="mb-1 font-semibold text-indigo-900">{p.kind === "create_task" ? "Proposed task" : p.kind === "update_opportunity" ? "Proposed deal update" : "Proposed campaign change"}: needs your confirmation</div>
      <div className="text-indigo-950">{p.summary}</div>
      {err && <div className="mt-1 text-rose-700">{err}</div>}
      <div className="mt-2 flex gap-2">
        {state === "done" ? (
          <span className="flex items-center gap-1 text-emerald-700">
            <Check size={14} /> Done: analytics refreshed
          </span>
        ) : (
          <>
            <button disabled={state === "busy"} onClick={confirm} className="rounded-md bg-brand px-2.5 py-1 font-medium text-white disabled:opacity-50">
              {state === "busy" ? "Saving…" : "Confirm"}
            </button>
            <button onClick={() => setState("dismissed")} className="rounded-md px-2.5 py-1 text-slate-600 hover:bg-white">
              Dismiss
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function Trace({ trace }: { trace: ToolTrace[] }) {
  const [open, setOpen] = useState(false);
  if (!trace.length) return null;
  return (
    <div className="mt-2 text-[11px] text-muted">
      <button onClick={() => setOpen(!open)} className="flex items-center gap-1 hover:text-ink">
        {open ? <ChevronDown size={12} /> : <ChevronRight size={12} />} Evidence: {trace.length} data lookup{trace.length > 1 ? "s" : ""}
      </button>
      {open && (
        <ul className="mt-1 space-y-1 rounded-md bg-slate-50 p-2">
          {trace.map((t, i) => (
            <li key={i}>
              <span className="font-mono text-slate-700">{t.name}</span>
              <span className="font-mono">({Object.entries(t.args).map(([k, v]) => `${k}=${JSON.stringify(v)}`).join(", ")})</span>
              <div className="text-slate-500">{t.summary}</div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const stripDrafts = (m: Msg[]) => m.map((x) => (x.proposals?.length ? { ...x, proposals: undefined } : x));

export function CoraChat({ asOf }: { asOf: string }) {
  // Remembered for this browser tab (cleared on logout and by "New chat"). Draft cards are not restored, so they can't be confirmed twice.
  const [msgs, setMsgs] = useSessionState<Msg[]>(CHAT_KEYS.cora, [], stripDrafts);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [demo, setDemo] = useState<number | null>(null); // index of the next guided-demo step
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs, busy]);

  const send = async (text: string) => {
    if (!text.trim() || busy) return;
    const next: Msg[] = [...msgs, { role: "user", content: text.trim() }];
    setMsgs(next);
    setInput("");
    setBusy(true);
    try {
      const r = await api<{ reply: string; trace: ToolTrace[]; proposals: Proposal[]; model: string }>("/api/copilot", "POST", {
        asOf,
        messages: next.map((m) => ({ role: m.role, content: m.content })),
      });
      setMsgs([...next, { role: "assistant", content: r.reply, trace: r.trace, proposals: r.proposals, model: r.model }]);
    } catch (e) {
      setMsgs([...next, { role: "assistant", content: (e as Error).message, error: true }]);
    } finally {
      setBusy(false);
    }
  };

  const runStep = (i: number) => {
    setDemo(i + 1);
    send(DEMO[i].q);
  };

  return (
    <>
      <div className="flex items-center justify-between border-b border-line px-4 py-1.5 text-[11px] text-muted">
        <span>Live data as of {asOf} (end of day IST)</span>
        {msgs.length > 0 && (
          <button onClick={() => { setMsgs([]); setDemo(null); }} className="rounded px-2 py-0.5 hover:bg-slate-100">
            New chat
          </button>
        )}
      </div>
        <div className="scroll-thin flex-1 space-y-3 overflow-y-auto p-4 text-sm">
          {msgs.length === 0 && (
            <div className="space-y-3">
              <p className="text-muted">
                I&apos;m Cora, the team&apos;s growth copilot. I query the same engine as the dashboard (tool calls, not memory), show my evidence, separate facts from assumptions, and say so when the data can&apos;t answer. I can draft tasks or campaign changes for you to confirm.
              </p>
              <button onClick={() => runStep(0)} className="flex w-full items-center justify-between rounded-lg bg-slate-900 px-3 py-2.5 text-left text-xs font-medium text-white hover:bg-slate-800">
                <span>Guided demo: diagnose → act → limits</span>
                <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px]">{DEMO.length} steps</span>
              </button>
              <div className="space-y-1.5">
                {SUGGESTIONS.map((s) => (
                  <button key={s} onClick={() => send(s)} className="block w-full rounded-lg border border-line px-3 py-2 text-left text-xs hover:border-indigo-300 hover:bg-indigo-50/40">
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}
          {msgs.map((m, i) => (
            <div key={i} className={clsx("flex", m.role === "user" ? "justify-end" : "justify-start")}>
              <div className={clsx("max-w-[92%] rounded-xl px-3 py-2", m.role === "user" ? "bg-brand text-white" : m.error ? "border border-rose-200 bg-rose-50 text-rose-900" : "border border-line bg-white")}>
                {m.role === "assistant" ? <Markdownish text={m.content} /> : m.content}
                {m.trace && <Trace trace={m.trace} />}
                {m.proposals && m.proposals.length > 0 && (
                  <div className="mt-2 space-y-2">
                    {m.proposals.map((p) => (
                      <ProposalCard key={p.id} p={p} onDone={() => {}} />
                    ))}
                  </div>
                )}
                {m.model && <div className="mt-1 text-[10px] text-slate-400">{m.model}</div>}
              </div>
            </div>
          ))}
          {busy && (
            <div className="flex items-center gap-2 text-xs text-muted">
              <Loader2 size={14} className="animate-spin" /> Querying campaign data…
            </div>
          )}
          {demo !== null && !busy && (
            <div className="rounded-lg border border-indigo-100 bg-indigo-50/60 p-2.5 text-xs">
              {demo < DEMO.length ? (
                <>
                  <div className="mb-1.5 flex items-center justify-between text-[11px] text-indigo-900/70">
                    <span>
                      Step {demo + 1} of {DEMO.length} · {DEMO[demo].label}
                    </span>
                    {DEMO[demo - 1]?.label === "Act" && <span>Confirm the draft above first</span>}
                    <button onClick={() => setDemo(null)} className="hover:text-indigo-900">
                      End demo
                    </button>
                  </div>
                  <button onClick={() => runStep(demo)} className="w-full rounded-md bg-white px-2.5 py-2 text-left font-medium text-indigo-950 ring-1 ring-indigo-200 hover:bg-indigo-50">
                    {DEMO[demo].q}
                  </button>
                </>
              ) : (
                <div className="flex items-center justify-between text-indigo-900">
                  <span>Demo complete. The confirmed task is on the Tasks board.</span>
                  <button onClick={() => setDemo(null)} className="font-medium hover:underline">
                    Close
                  </button>
                </div>
              )}
            </div>
          )}
          <div ref={endRef} />
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
          className="flex gap-2 border-t border-line p-3"
        >
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask about performance, bottlenecks, what to do next…" className="flex-1 rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-indigo-400" />
          <button disabled={busy} className="rounded-lg bg-brand px-3 text-white disabled:opacity-50">
            <Send size={16} />
          </button>
        </form>
    </>
  );
}
