import { z } from "zod";
import { createTask } from "@/lib/db/repo";
import { handle } from "@/lib/route";

const S = z.object({ question: z.string().min(3).max(1000), contact: z.string().max(120).optional() });

/** Visitor question the FAQ could not answer → task for the fest team (owner: growth lead, triage). */
export async function POST(req: Request) {
  return handle(async () => {
    const b = S.parse(await req.json());
    const due = new Date(Date.now() + 2 * 86400000 + 5.5 * 3600000).toISOString().slice(0, 10);
    const id = await createTask(
      {
        title: `Visitor question: ${b.question.slice(0, 120)}`,
        description: `${b.question}${b.contact ? `\n\nContact: ${b.contact}` : ""}\n\nIf this is a common question, add it to the public FAQ.`,
        owner_id: "T00",
        due_date: due,
        priority: "medium",
        source: "visitor_bot",
        evidence: "Escalated by the visitor help bot because the FAQ did not cover it.",
      },
      "visitor help bot",
    );
    return { ok: true, id };
  });
}
