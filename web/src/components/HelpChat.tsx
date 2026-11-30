"use client";

import clsx from "clsx";
import { useState } from "react";
import { CHAT_KEYS, useSessionState } from "@/lib/useSessionState";
import { Loader2, Send } from "lucide-react";

interface M {
  role: "user" | "assistant";
  content: string;
  covered?: boolean;
  question?: string;
}

export function HelpChat({ suggestions, embedded = false }: { suggestions: string[]; embedded?: boolean }) {
  const [msgs, setMsgs] = useSessionState<M[]>(CHAT_KEYS.cupa, []);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<Record<number, boolean>>({});
  const [contact, setContact] = useState("");

  const ask = async (q: string) => {
    if (!q.trim() || busy) return;
    const next: M[] = [...msgs, { role: "user", content: q.trim() }];
    setMsgs(next);
    setInput("");
    setBusy(true);
    try {
      const r = await fetch("/api/help", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ messages: next.map(({ role, content }) => ({ role, content })) }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      setMsgs([...next, { role: "assistant", content: d.answer, covered: d.covered, question: q.trim() }]);
    } catch (e) {
      setMsgs([...next, { role: "assistant", content: `Sorry, I'm unavailable right now (${(e as Error).message}). You can send your question to the team.`, covered: false, question: q.trim() }]);
    } finally {
      setBusy(false);
    }
  };

  const escalate = async (i: number, question: string) => {
    const r = await fetch("/api/help/escalate", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ question, contact: contact || undefined }) });
    if (r.ok) setSent({ ...sent, [i]: true });
    else alert((await r.json()).error ?? "Could not send");
  };

  return (
    <div className={clsx(embedded ? "flex min-h-0 flex-1 flex-col" : "rounded-2xl border border-slate-200 bg-white shadow-sm")}>
      <div className={clsx("space-y-3 overflow-y-auto p-4 text-sm", embedded ? "min-h-0 flex-1" : "max-h-[60vh] min-h-[240px]")}>
        {embedded && msgs.length === 0 && <p className="text-xs text-slate-500">Hi! I&apos;m Cupa. Ask me about passes, verification, entry, events, accommodation or the night concerts.</p>}
        {msgs.length === 0 && (
          <div className="flex flex-wrap gap-2">
            {suggestions.map((s) => (
              <button key={s} onClick={() => ask(s)} className="rounded-full border border-slate-200 px-3 py-1.5 text-xs hover:border-indigo-300 hover:bg-indigo-50">
                {s}
              </button>
            ))}
          </div>
        )}
        {msgs.map((m, i) => (
          <div key={i} className={clsx("flex", m.role === "user" ? "justify-end" : "justify-start")}>
            <div className={clsx("max-w-[85%] rounded-2xl px-3 py-2", m.role === "user" ? "bg-indigo-600 text-white" : "bg-slate-100")}>
              {m.content}
              {m.role === "assistant" && m.covered === false && m.question && (
                <div className="mt-2 border-t border-slate-200 pt-2 text-xs">
                  {sent[i] ? (
                    <span className="text-emerald-700">Sent to the fest team: they&apos;ll follow up.</span>
                  ) : (
                    <div className="space-y-1.5">
                      <input value={contact} onChange={(e) => setContact(e.target.value)} placeholder="Email or phone (optional)" className="w-full rounded border border-slate-300 bg-white px-2 py-1" />
                      <button onClick={() => escalate(i, m.question!)} className="rounded bg-indigo-600 px-2 py-1 font-medium text-white">
                        Send my question to the team
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}
        {busy && (
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Loader2 size={14} className="animate-spin" /> Checking…
          </div>
        )}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(input);
        }}
        className="flex gap-2 border-t border-slate-200 p-3"
      >
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Type your question…" className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-400" />
        <button disabled={busy} className="rounded-lg bg-indigo-600 px-3 text-white disabled:opacity-50">
          <Send size={16} />
        </button>
      </form>
    </div>
  );
}
