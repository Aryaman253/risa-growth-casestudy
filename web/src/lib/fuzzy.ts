/** Typo tolerance for the chatbots: maps misspelled domain words to their canonical form before the LLM sees them. */

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}

/** Ordinary English words that must never be "corrected" into domain terms. */
const COMMON = new Set(
  "the and for are but not you your all any can had her was one our out day get has him his how man new now old see two way who boy did its let put say she too use what when where which while with will would about after again also back been before being both came come could each even first from give good have here into just know like look made make many more most much must name never only other over part people right said same should show some such take taking than that them then there these they thing think this those time under very want well were what work year doing going making getting having being seeing saying telling asking need needs pass".split(" "),
);

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
const allowed = (len: number) => (len <= 3 ? 0 : len <= 5 ? 1 : 2);

/**
 * Finds words (and two-word phrases, also when written as one word like "vippass") that are close to a
 * vocabulary term but not identical, and returns "typed → meant" pairs.
 */
export function typoHints(text: string, vocab: string[]): { typed: string; meant: string }[] {
  const words = norm(text).split(" ").filter(Boolean);
  const terms = vocab.map((v) => ({ v, n: norm(v), compact: norm(v).replace(/ /g, "") }));
  const known = new Set(terms.flatMap((t) => [t.n, ...t.n.split(" ")]));
  const out: { typed: string; meant: string }[] = [];
  const seen = new Set<string>();
  const consider = (cand: string) => {
    const c = cand.replace(/ /g, "");
    if (c.length < 3 || known.has(cand) || seen.has(cand) || COMMON.has(cand)) return;
    let best: { v: string; d: number } | null = null;
    for (const t of terms) {
      const d = Math.min(levenshtein(c, t.compact), levenshtein(cand, t.n));
      if (d > 0 && d <= allowed(t.compact.length) && (!best || d < best.d)) best = { v: t.v, d };
    }
    if (best) {
      seen.add(cand);
      out.push({ typed: cand, meant: best.v });
    }
  };
  for (let i = 0; i < words.length; i++) {
    // phrases: both words must be real candidates (3+ letters, not common words) and not both already correct
    const a = words[i];
    const b = words[i + 1];
    if (b && a.length >= 3 && b.length >= 3 && !COMMON.has(a) && !COMMON.has(b) && !(known.has(a) && known.has(b))) consider(`${a} ${b}`);
    consider(words[i]);
  }
  // drop single-word hints already explained by a phrase hint
  return out.filter((h) => !out.some((o) => o !== h && o.typed.includes(" ") && o.typed.split(" ").includes(h.typed)));
}

/** Best fuzzy match of `q` among `options` (by label), or null if nothing is close enough. */
export function fuzzyPick<T>(q: string, options: T[], label: (o: T) => string[]): T | null {
  const nq = norm(q);
  let best: { o: T; d: number } | null = null;
  for (const o of options)
    for (const l of label(o)) {
      const nl = norm(l);
      if (!nl) continue;
      if (nl === nq || nl.includes(nq) || nq.includes(nl)) return o;
      const d = levenshtein(nq.replace(/ /g, ""), nl.replace(/ /g, ""));
      const limit = Math.max(1, Math.floor(nl.length / 4));
      if (d <= limit && (!best || d < best.d)) best = { o, d };
    }
  return best?.o ?? null;
}

export const CUPA_VOCAB = [
  "vip", "vip pass", "pass", "passes", "night", "night pass", "pronite", "day pass", "student pass", "gymkhana", "gymkhana grounds", "accommodation", "hostel",
  "concert", "concerts", "pronite", "verification", "verify", "college id", "ticket", "tickets", "refund", "cancel", "contingent", "registration",
  "register", "workshop", "workshops", "competition", "competitions", "schedule", "timings", "parking", "station", "kanjurmarg", "entry", "gate",
  "main gate", "student", "college", "wall art", "stand up", "comedy", "food", "flea market", "price", "booking", "book", "payment", "profile",
  "login", "signup", "qr code", "lost", "medical", "cloakroom", "water", "alcohol", "photography", "accessibility", "wheelchair", "volunteer",
];

export const CORA_VOCAB = [
  "campus ambassadors", "ambassadors", "paid social", "creator partners", "creators", "college partnerships", "student referrals", "referrals",
  "organic search", "community groups", "brand discovery email", "warm partner introductions", "brand leader linkedin", "linkedin",
  "partner interest form", "creator network referrals", "past conversation revival", "sponsorship", "sponsors", "pipeline", "negotiating",
  "confirmed", "qualified", "registrants", "registrations", "visitors", "attendees", "attendance", "walk ins", "show rate", "budget", "spend",
  "conversion", "bottleneck", "campaign", "campaigns", "cash", "in kind", "opportunity", "opportunities", "proposal", "targets", "goal",
  "projection", "verdict", "scale", "stop", "tasks", "owner", "workload", "kabir", "riya", "meera", "arjun", "nisha", "dev", "aryaman",
];
