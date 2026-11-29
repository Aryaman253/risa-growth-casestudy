/**
 * Public FAQ for the visitor help bot. These are CampusFest 2027 planning policies (assumptions agreed with the
 * growth lead), not facts about any real event. The bot may ONLY answer from this list.
 */
export const FAQ: { q: string; a: string }[] = [
  { q: "When and where is CampusFest 2027?", a: "Saturday 10 and Sunday 11 April 2027 at IIT Bombay, Powai, Mumbai. Daytime events from 10:00; night concerts at the Gymkhana grounds from about 19:30 (entry points open 17:30)." },
  { q: "Is entry free for students?", a: "Yes. Entry, all daytime events and both night concerts are free for college students from anywhere in India after online verification: sign up with your college email and upload a photo of your college ID. You then get a QR pass." },
  { q: "How do I sign up / get my pass?", a: "Tap 'Get your free pass' (or Attendee login, then 'Create your pass'). Choose college student or non-student, fill in your details and submit. Your QR pass appears under My pass." },
  { q: "How long does verification take?", a: "College emails on academic domains (like .ac.in or .edu) are verified instantly. Others are reviewed manually within 24-48 hours. If your college email can't receive mail, contact the team through this chat." },
  { q: "What do I need to bring on the day?", a: "Your QR pass (phone or printout), your physical college ID card if you are a student, and a government photo ID. The name on the pass must match your ID." },
  { q: "I am not a student. Can I attend?", a: "Yes, if you are 18 or older. Daytime entry is free with a government photo ID. Night concerts need a paid night-concert pass for non-students." },
  { q: "How much is the night-concert pass and how do I buy it?", a: "₹599 per night for non-students. Log in, open My pass, and under Add-ons tap 'Buy' on the night-concert pass. Students with a verified pass don't pay for concerts." },
  { q: "How do I book a VIP pass?", a: "Log in, open My pass, and under Add-ons tap 'Upgrade' on the VIP pass (₹999). It adds a dedicated VIP entry lane at the Gymkhana and access to the front zone at the concerts. Both students and non-students can buy it." },
  { q: "Is accommodation available and how do I book it?", a: "Yes, for verified college students from outside Mumbai: ₹900 for two nights (check in 10 April, check out 12 April) in IIT Bombay hostels. Log in, open the Stay tab (Accommodation) and tap 'Book'. Check in at the Student Activity Centre (SAC) from 09:00 on 10 April." },
  { q: "How do college groups / contingents register?", a: "Each college can nominate a contingent leader who registers the group, books accommodation together and gets perks once members are verified at the gate." },
  { q: "How do I get to IIT Bombay?", a: "IIT Bombay is in Powai. The nearest suburban railway stations are Kanjurmarg and Vikhroli on the Central line; take an auto or bus to the IIT Main Gate. Parking is very limited during the fest, so public transport is best." },
  { q: "Which gate do I enter campus from?", a: "Only through the IIT Bombay Main Gate (Powai). Show your QR pass and ID there; scanning lanes run all day." },
  { q: "How do I get to the Gymkhana grounds?", a: "Enter through the Main Gate and follow the CampusFest signage and volunteers to the Gymkhana grounds, where the night concerts happen. Allow about 15 minutes on foot from the gate at peak time." },
  { q: "How do I enter the night concerts?", a: "The Gymkhana grounds have several entry points; the one for you is shown on your pass and signposted on campus. VIP pass holders use the VIP lane. Entry points open at 17:30 and entry closes when the ground reaches its safe capacity, so arrive early." },
  { q: "What events are there apart from the concerts?", a: "Competitions (dance, music, drama, fashion, quiz, debate), workshops and talks, live wall art, stand-up and open mic, informals and gaming, and a food court and flea market. See What's On for timings." },
  { q: "Can I take part in competitions?", a: "Yes, competitions are open to verified college students. Register for each competition from the event page; some have preliminary rounds and limited slots." },
  { q: "Can I enter both days with one pass?", a: "Yes. One verified pass works on both days; you scan in each day. Re-entry on the same day is allowed with the same pass." },
  { q: "Can I bring a friend who has not registered?", a: "Everyone needs their own pass. A walk-in student can verify at the help desk with a college ID, but signing up online first is much faster." },
  { q: "What items are not allowed?", a: "No alcohol, drugs, weapons, glass bottles, large bags or pets. Bags are checked at entry. Carry a water bottle; April is hot." },
  { q: "Can I cancel or get a refund?", a: "Free passes can be cancelled anytime from My pass, which frees your spot for someone on the waitlist. Paid add-ons (night-concert, VIP, accommodation) can be cancelled until 3 April 2027 for a full refund." },
  { q: "I lost my pass or can't open it.", a: "Your QR pass is always in My pass after you log in, so just log in again on any phone. If you can't log in, go to the help desk at the Main Gate with your ID." },
  { q: "Is there food and how do I pay?", a: "Yes, a food court and flea market run all day near the Gymkhana. Most stalls accept UPI and cards; keep some cash as backup." },
  { q: "Is there medical help on campus?", a: "Yes. A medical desk and ambulance are on standby near the Gymkhana grounds and at the Main Gate. Ask any volunteer in a CampusFest T-shirt." },
  { q: "Is the fest accessible?", a: "Yes. Accessible entry and a viewing area are available at the night concerts. Let us know in advance through this chat so volunteers can assist you." },
  { q: "How do I contact the fest team?", a: "Ask here first. If I can't answer, tap 'Send my question to the team' and they will get back to you, usually within a day." },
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
export const INTERNAL_TOPIC_REPLY = "I can only help with general entry and the VIP lane: please follow the signage and the entry point shown on your pass. For anything else, you can send your question to the fest team.";
