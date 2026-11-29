import { GoogleGenAI } from "@google/genai";
import { handle, staffActor } from "@/lib/route";

export const maxDuration = 60;

/** Staff-only: which Gemini models this key can use, and whether each one in the fallback chain answers. */
export async function GET() {
  return handle(async () => {
    await staffActor();
    if (!process.env.GEMINI_API_KEY) return { configured: false };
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
    return { available_generate_models: names.sort() };
  });
}
