/**
 * Public FAQ for the visitor help bot. These are CampusFest 2027 planning policies (assumptions agreed with the
 * growth lead), not facts about any real event. The bot may ONLY answer from this list.
 */
export const FAQ: { q: string; a: string }[] = [
  { q: "When and where is CampusFest 2027?", a: "CampusFest 2027 runs for two days, Saturday 10 and Sunday 11 April 2027, at IIT Bombay, Powai, Mumbai. Day programme from 10:00; night concerts at the Gymkhana grounds from about 19:00." },
  { q: "Is entry free for students?", a: "Yes. Entry is free for college students from anywhere in India after online verification: sign up with your college email address and upload a photo of your college ID card. Once verified you get a QR pass." },
  { q: "How long does verification take?", a: "Usually within 24–48 hours of uploading your college ID. If your college email cannot receive mail, use the 'contact the team' option and we will verify manually." },
  { q: "What do I need to bring on the day?", a: "Your QR pass (phone or printout), your physical college ID card, and a government photo ID. The name on the pass must match your ID." },
  { q: "I am not a student. Can I attend?", a: "Yes. Non-students (18+) can register for free daytime access with a government photo ID. The night concerts need a paid night-concert pass for non-students." },
  { q: "How much is the night-concert pass for non-students?", a: "The non-student night-concert pass is planned at ₹599 per night. Students with a verified pass do not pay for the night concerts." },
  { q: "Are there VIP or fast-track passes?", a: "Yes. A paid VIP pass gives a dedicated fast-track entry lane and a front zone at the night concerts. Pricing is announced with ticket sales." },
  { q: "Is accommodation available?", a: "Yes, paid on-campus accommodation is available for outstation students (planned at ₹900 for two nights). Book it after your student pass is verified; outstation college groups book through their contingent leader." },
  { q: "How do college groups / contingents register?", a: "Each college can nominate a contingent leader who registers the group, handles accommodation and gets perks once the group's members are verified at the gate." },
  { q: "Which gate do I enter campus from?", a: "Entry to the IIT Bombay campus is only through the IIT Bombay Main Gate (Powai). Show your QR pass and ID there; scanning lanes run all day." },
  { q: "How do I enter the night concerts?", a: "The night concerts are at the Gymkhana grounds, which have several entry points — the one for you is shown on your pass and signposted on campus. VIP pass holders use the dedicated VIP lane." },
  { q: "What events are there apart from the concerts?", a: "Lots! Competitions (dance, music, drama, fashion, quizzing, debate), workshops and talks, live wall art and art installations, stand-up, open mic, informals and gaming, plus a food court, flea market and brand stalls. Concerts run both nights at the Gymkhana grounds." },
  { q: "Can I take part in competitions?", a: "Yes — competitions are open to verified college students. Register for each competition from your pass page; some events have preliminary rounds and limited slots." },
  { q: "Can I enter both days with one pass?", a: "Yes. One verified pass works on both days; you scan in each day." },
  { q: "Can I bring a friend who has not registered?", a: "Every visitor needs their own pass. Walk-in students can verify on the spot at the help desk with a college ID, but pre-registering is much faster." },
  { q: "What items are not allowed?", a: "No alcohol, drugs, weapons, glass bottles, or large bags. Bags are checked at the gate." },
  { q: "What if the night concert is full?", a: "Night-concert entry is capped for safety. Entry closes when the ground reaches its safe capacity, so arrive early." },
  { q: "Can I cancel my registration?", a: "Yes, from your pass page. Cancelling frees your spot for someone on the waitlist." },
];

/** What Cupa is, for Cora and the UI. */
export const CUPA_PROFILE = {
  name: "Cupa",
  audience: "Visitors and students (public page /help)",
  purpose: "Answers visitor questions about CampusFest 2027 strictly from the public FAQ; escalates anything it cannot answer to the fest team as a task (owner T00, source visitor_bot).",
  never_discloses: ["internal/VVIP or staff entry arrangements", "analytics, budgets, targets, staff details", "anything not in the public FAQ"],
};

/** Deterministic guardrail: internal entry arrangements are never discussed with visitors. */
export const INTERNAL_TOPICS = /\b(vvip|v\.v\.i\.p|staff (entry|gate|lane)|crew (family|entry)|family (entry|lane)|director'?s? (entry|lane|gate)|dean'?s? (entry|lane|gate)|backstage|secret (gate|entry|lane)|special (entry|gate|lane))\b/i;
export const INTERNAL_TOPIC_REPLY = "I can only help with general entry and the VIP lane — please follow the signage and the entry point shown on your pass. For anything else, you can send your question to the fest team.";
