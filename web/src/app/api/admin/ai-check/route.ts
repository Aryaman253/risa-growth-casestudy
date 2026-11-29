import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { handle, staffActor } from "@/lib/route";

export const maxDuration = 60;

/** Backup provider status. With ?groq, sends one tiny request to confirm the key and model answer. */
async function checkGroq(probe: boolean) {
  const model = process.env.GROQ_MODEL ?? "openai/gpt-oss-120b";
  if (!process.env.GROQ_API_KEY) return { configured: false, model };
  if (!probe) return { configured: true, model };
  const t0 = Date.now();
  try {
    const r = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${process.env.GROQ_API_KEY}` },
      body: JSON.stringify({ model, messages: [{ role: "user", content: "Reply with the word ok." }], max_tokens: 20 }),
      signal: AbortSignal.timeout(20000),
    });
    const body = await r.text();
    return { configured: true, model, status: r.status, ms: Date.now() - t0, reply: body.slice(0, 160) };
  } catch (e) {
    return { configured: true, model, error: String((e as Error).message).slice(0, 200) };
  }
}

/** Staff-only: which Gemini models this key can use, and whether each one in the fallback chain answers. */
export async function GET(req: Request) {
  return handle(async () => {
    await staffActor();
    const groq = await checkGroq(new URL(req.url).searchParams.get("groq") !== null);
    if (!process.env.GEMINI_API_KEY) return { configured: false, groq };
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const names: string[] = [];
    try {
      const pager = await ai.models.list({ config: { pageSize: 100 } });
      for await (const m of pager) {
        const n = String(m.name ?? "").replace(/^models\//, "");
        if (/gemini/i.test(n) && (m.supportedActions ?? []).includes("generateContent")) names.push(n);
        if (names.length > 80) break;
      }
    } catch (e) {
      names.push(`list failed: ${(e as Error).message.slice(0, 200)}`);
    }
    const probe = new URL(req.url).searchParams.get("probe");
    const results: Record<string, string> = {};
    if (probe) {
      for (const model of probe.split(",")) {
        const t0 = Date.now();
        try {
          const r = await ai.models.generateContent({ model, contents: "Reply with the word ok.", config: { httpOptions: { timeout: 20000 }, thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } } });
          results[model] = `ok ${Date.now() - t0} ms: ${(r.text ?? "").slice(0, 20)}`;
        } catch (e) {
          results[model] = `error ${Date.now() - t0} ms: ${String((e as Error).message).slice(0, 220)}`;
        }
      }
    }
    return { available_generate_models: names.sort(), probe: results, groq };
  });
}
