# RISA Growth APM Assignment: My Understanding (working notes)

## 1. What is being asked

A growth case study about running a major college fest in a Tier‑1 Indian city, on **one** of two tracks:

- **A. Attendee Growth.** Maximise people who *actually attend*, meaning verified admissions, not registrations.
- **B. Sponsorship Growth.** Maximise sponsorship *cash collected* before the fest. Confirmed value and signed deals don't count as cash.

### Deliverables
| # | Deliverable | Weight | Notes |
|---|---|---|---|
| 1 | **3‑slide PDF**, with my name on slide 1 | 55% (20+20+15) | S1 target and quant model (base + stretch). S2 five ranked bets, with a framework, incremental contribution, budget, timeline, test and KPIs. S3 critical variables, early signals, scale/change/stop thresholds, actions, and how the dashboard and AI support each decision |
| 2 | **Working product** at a public link | 40% (20+20) | Dashboard (measure + diagnose), decision support, execution manager (campaigns, tasks, owners, deadlines that persist and update analytics), embedded AI analyst |
| 3 | **README** (brownie points) | 5% plus credibility | Research, assumptions, calculations, sources, framework, setup, tools, limitations, and what was reused, modified or verified |

City choice also needs a short justification.

### How it will be tested (read literally)
- Graders will **change campaign data or constraints** and ask us to respond. The product must recompute rather than hardcode.
- The chatbot will get **unfamiliar questions, changed data, calculations, and questions it shouldn't answer**. It has to be grounded in live app data, show its evidence, and say "the data can't tell us that."
- "A polished UI or a big projected number alone will not score." Reasoning quality matters more than the tech.
- The original dataset must stay available for chatbot testing.

## 2. The datasets: both are deliberately trap-laden

Shared design: CampusFest 2025 (fictional), 12–13 Apr 2025, history from 15 Jan to 20 Apr 2025, all times in IST. Several rules are stated in the Read‑me:
- **As‑of snapshots.** "Selected date" means end of that day in IST. Use the *latest full‑state version ≤ cutoff*, and no future outcome may leak into an earlier snapshot.
- **Import‑retry duplicates.** Rows that repeat the same stable ID count once.
- **Targets change mid‑campaign.** The plan was revised on 15 Mar 2025.
- **Names aren't keys.** Join on IDs.
- **Attribution is a recorded relationship, not causation.** Summed reach ≠ unique people.

### A. Attendee dataset (7 campaigns, 3,685 people, 11.6k interactions, 2,840 regs, 3,390 check‑ins)
Traps I found and verified: 2 duplicate daily rows, 4 duplicate history rows, 20 duplicate check‑ins. There are negative spend rows (vendor credits, plus ledger adjustments after the event). person_type includes internal (40), staff (10) and test (10), and only **external** people count. Check‑ins can be admitted, denied or pending, verified or unverified, and scanner or manual, which overlap. A verified visitor is **admitted + verified**, counted once per person. There are 125 **walk‑ins**: external visitors with no campaign and no registration.

| Metric (final, 20 Apr) | Actual | Revised goal | Status |
|---|---|---|---|
| Identified external people | 3,625 | 3,600 | ✅ 101% |
| External registrants | 2,800 | 3,200 | ❌ 87.5% |
| Unique verified external visitors | **2,050** | **2,200** | ❌ 93% |
| Marketing spend (net) | ₹2.74L | ₹3.00L budget | under budget |

Final registration status: 2,540 confirmed, 183 cancelled, 88 waitlisted, 29 still "interested". **Only confirmed registrants attended** (77% show rate). Day 1 had 1,430 unique visitors and Day 2 had 1,345.

| Campaign | Regs | Attended | Show% | Spend | ₹/attendee |
|---|---|---|---|---|---|
| Student Referrals | 350 | 275 | 79% | 19k | **69** |
| Organic Search | 250 | 195 | 78% | 14k | 72 |
| College Partnerships | 450 | 385 | **86%** | 31k | 81 |
| Community Groups | 200 | 165 | 83% | 16k | 97 |
| Campus Ambassadors | 520 | 390 | 75% | 42k | 108 |
| Paid Social | 680 | 340 | **50%** | 93k | **274** |
| Creator Partners | 350 | 175 | **50%** | 59k | **337** |

**Story:** paid social and creators bought registrations that didn't show up. Peer and group channels (referrals, college partnerships) were 3–5× cheaper per *actual* attendee. The registration goal was missed, but the bigger lever is show rate.

### B. Sponsor dataset (6 campaigns, 180 brands, 270 contacts, 953 interactions, 58 opportunities)
Traps: duplicate interaction and history rows, outreach attempts vs brands vs contacts, qualification vs opportunity stage, cash vs in‑kind. **There is no cash‑receipt data**, so "cash collected" has to be modelled or simulated and labelled as such.

| Metric | Actual | Revised goal |
|---|---|---|
| Qualified brands | 60 | 55 ✅ |
| Confirmed partnerships | 24 | 28 ❌ |
| Confirmed value | ₹22.4L (₹20.0L cash + ₹2.4L in‑kind) | n/a |
| Open pipeline left at the end | ₹14.4L (prospecting to negotiating) | n/a |

**Story:** warm channels (Warm Intros 8/9 opps confirmed, Creator Referrals 9/9, Inbound Form 7/7) produced **100% of confirmed value**. Cold email (91 brands, 224 attempts), LinkedIn (37 brands) and Revival produced **zero** confirmed deals. One owner (Kabir Shah) holds 126 of 180 brands, which concentrates the workload. Three activations link sponsors to attendee campaigns, which is the only bridge between the two datasets.

## 3. Research: how this works at IIT‑B, IIT‑D, IIT‑M and peers (sourced)

**Scale and format**
- Mood Indigo (IIT Bombay): claims more than 1.46 lakh footfall from 2,000+ colleges, with ~1.63 lakh cited for 2025. Registration is free for students. You collect your **band** at check‑in and it acts as your pass. ([Wikipedia](https://en.wikipedia.org/wiki/Mood_Indigo_(festival)), [guide](https://iitianvibes.com/blog/mood-indigo-2026-iit-bombay-complete-guide/))
- Rendezvous (IIT Delhi): claims 1.6–2 lakh footfall. In 2026 there was an **online entry pass plus a matching govt ID**, and the **pronite pass is separate**. Spinny was title sponsor in 2025, Coca‑Cola associate title, with 61 sponsors in total. ([rendezvousiitd.org](https://www.rendezvousiitd.org/), [Monumentum](https://monumentum.in/blog/rendezvous-iit-delhi-sponsors))
- Saarang (IIT Madras): officially "80,000+ expected footfall". Proshows are ticketed and **built to self‑fund at average turnout**. Proshows historically brought **~75% of sponsorship** money. ([IITM press](https://www.iitm.ac.in/happenings/press-releases-and-coverages/saarang-returns-iit-madras-8-12-jan-2026-new-experiences), [The Fifth Estate](https://www.t5eiitm.org/response-to-a-different-take-on-saarang/))
- Footfall numbers are organiser claims and unaudited. That's a good point to make: our metric is *verified unique admissions*.

**Attendee funnel in practice**
- Outstation reach runs through a **Contingent Leader / College Connect** ambassador network. At Mood Indigo, a CL who brings 30+ participants gets free accommodation, and 100+ gets free ACL accommodation. ([my.moodi.org](https://my.moodi.org/cl))
- Flow: online registration → (paid) accommodation → band or QR pass → gate verification with ID → pronite or proshow gating.
- **Cautionary case, Mood Indigo, Dec 2025.** Thousands of people at the gate caused JVLR traffic jams, and IIT‑B **cancelled all pre‑registrations and stopped outsider entry** for two days. Registrants who held bands were turned away. ([Careers360](https://news.careers360.com/iit-bombay-cancels-mood-indigo-pre-registrations-stops-entry-outsiders-crowd-chaos-seedhe-maut-concert-sonu-nigam-vicky-kaushal), [IIT Bombay on X](https://x.com/iitbombay/status/2001173958419464672)) So **capacity and admission throughput are binding constraints**, and "maximise attendance" can't just mean maximising registrations.
- No‑show benchmarks: free events run a median **~28% no‑show**, paid events ~17%. The gap comes from pricing, not form friction. ([Pheedloop](https://pheedloop.com/blog/event-data-lab-report-5), [Report #06](https://pheedloop.com/blog/event-data-lab-report-06)) Our data shows 23% no‑show among confirmed registrants and 50% for paid social and creators.
- Tooling: Townscript (used by Mood Indigo and Antaragni), KonfHub QR check‑in, and DU colleges with one‑time QR entry. ([Townscript](https://www.townscript.com/organize/college-fest-management-software), [HT City](https://pressreader.com/india/ht-city/20240413/281749864390613))

**Sponsorship in practice**
- Tiers: title ₹3–10L at mid‑tier fests, associate ₹1–3L, and IIT‑tier titles higher. Typical items are a cultural‑night slot (~₹5L) and stalls (₹50k). ([ICFAI brochure](https://ifheindia.org/thrithi/Brochure.pdf), [SIIB proposal](https://siib.ac.in/wp-content/uploads/2025/01/Official-Sponsorship-Proposal-Ignisense-2025.pdf))
- Recurring sponsors: NPCI (title at Kshitij and Techkriti 2026), Coca‑Cola, Nykaa, GAIL, Sony. ([Monumentum](https://monumentum.in/blog/college-fest-sponsors-india))
- What drives sponsors: the college's reputation, fest scale, **alumni ties**, sampling and app installs, and media value. ([DNA](https://dnaindia.com/mumbai/report-brands-rule-at-iit-bombay-fest-1140945)) This matches our data, where warm and alumni channels won.
- Historic budgets: Rendezvous ~₹1 Cr (2013), Techfest ~₹2 Cr (2015, Jio title).

**Competitive intel.** At least one public submission for this exact assignment exists (`ykk3008/risa-growth-center`). It took Challenge B in Mumbai with a ₹54L base and ₹1.27 Cr stretch, a Next.js + Supabase + Gemini stack with 18 tools, Monte Carlo, and evals. That's a high bar. If we pick B we have to beat it, and if we pick A we're on less crowded ground.

**About RISA.** The tagline is "Making Institutions Win". I couldn't find a public product page. The likely reading is a B2B product for educational institutions, which would make an attendee or enrollment‑style funnel close to their core business. **This needs confirming with you.**

## 4. Goal, constraints, scope, risks

**Real goal:** show APM judgement. That means an ambitious but defensible number, deliberate bets, leading indicators with kill thresholds, and a product that turns data into action. The tech isn't the point.

**Constraints:** limited time, budget and team. The historical data is a baseline, not a ceiling. Facts and assumptions must be kept visibly separate.

**In scope:** the 3 slides, the deployed app (dashboard, campaign and task manager with persistence, grounded AI copilot), the README, and simulated or enriched data that is clearly labelled.

**Out of scope:** real payments, ticketing or bank integrations, real scanners, auth beyond basics, and the other track except where it supports ours (e.g. sponsor activations).

**Risks:**
- Wrong metric definitions. The traps are the test.
- A chatbot that hallucinates or does maths in the LLM.
- A hardcoded dashboard that breaks when data changes.
- An inflated target with no evidence behind it.
- Running out of time on the product versus the slides.
- Cost of the LLM API and keys on a public demo.
- Looking like the existing public submission.

## 5. Interview agenda (to settle assumptions)
Track A or B · city · fest identity (which college, real or fictional, edition year, dates, capacity) · baseline framing (2025 data = our fest's last year?) · budget and team size · timeline and deadline · stack and hosting · LLM provider and keys · ambition style · RISA context · your background and strengths · submission format · authentication · what "persistent" should demonstrate · the one complete chatbot workflow to demo.

## 6. Decision log (from interview)
- **Q1/Q2 Track:** Attendee Growth (Challenge A) is the primary track and is built to the max first. Sponsorship (B) gets built afterwards as a second module. The 3 slides cover the primary track.
- **Q3 City / host:** Mumbai, with **IIT Bombay** as host. The user is an IIT‑B student, so they bring insider knowledge (campus geography, gates, Mood Indigo norms) as a differentiator. The Dec 2025 Mood Indigo gate incident is treated as a one‑off, not as the story. Capacity and gate throughput still appear in the model as planning constraints, not as headline risk.
- **Repo / infra:** Work on `main`. main → Vercel (Hobby) for deploys, with Supabase (free) as the DB. **Everything must be free tier.**
- **Q4 Fest identity:** **CampusFest 2027** at IIT Bombay, 2 days in April 2027. The campaign window (mid‑Jan to Apr) mirrors the 2025 dataset 1:1. The 2025 dataset is "last year's edition" and stays untouched as the historical baseline.
- **Assignment reading:** the slides use our own audience sizing (sourced, with assumptions labelled), with dataset rates as evidence. The product loads the original dataset unmodified for grader tests, and the 2027 plan and simulated data are layered on top and labelled.
- **Q5 Scale & capacity (user, IIT‑B insider):**
  - Good benchmark is ~25k external visitors/day, with an aspiration of 50k/day. IIT‑B's own campus adds ~1–2k/day, which is excluded from the target, consistent with the dataset's "external" definition.
  - 2 days.
  - No hard cap at the main gate. The OAT has a hard cap. The Gymkhana grounds host the night concerts, with ~10k actually attending at night, and a user‑estimated standing capacity of ~30k.
  - **Guesstimate check (my assumptions, to verify):** ground ≈ 15–18k m² gross, minus ~30% for stage, front‑of‑house, barricades and lanes, leaves ≈ 10.5–12.6k m² usable. At the 2 p/m² outdoor planning density (Event Safety Guide 0.5 m²/person) that gives ≈ 21–25k safe, and at 2.5 p/m² ≈ 26–31k, so 30k is the dense upper bound. Above 4 p/m² a crowd is unstable. The real binding constraint is **gate throughput**: at ~6–10 entries/min per lane, a 25k/day fest with ~40% arriving in a 3‑hr pre‑concert peak needs ~6–9 lanes, and 50k/day needs ~12–18 lanes.
  - **Metric note:** the dataset counts *unique* visitors across the fest. In 2025, Day 1 had 1,430 and Day 2 had 1,345, but there were 2,050 unique, so ~35% came on both days. On that basis, 25k/day ≈ 32–37k unique.
- **Q6 Budget/levers/team:** ₹10L marketing budget, justified channel by channel from 2025 cost per *actual* attendee. Headline artists are a lever. **Profitability is a goal**, so there's a simple P&L. The team is the shared T01–T06 dictionary (attendee: T03 Meera, T04 Arjun, T05 Nisha, T06 Dev), plus a college ambassador network. Multiple ground entry points, some reserved for VIPs.
- **Q7 Pricing:** students nationwide get in **free**, after verifying college email + college ID online. Adults who aren't students pay a small fee for the night concerts, and everything else is free for them. VIP lanes, on‑campus accommodation and extras are paid. Sponsor and stall revenue count toward the P&L.
- **Q8 AI:** Gemini free tier, with a model fallback chain, optional Groq fallback, and all maths in code. Google AI plan gives no API benefit. **Two bots:** (1) staff Growth Copilot (graded, built first), (2) a visitor help bot scoped to a public FAQ, which escalates unanswered concerns into staff tasks.
- **Q9 Timeline:** build fast. First a deployable, standout product on Vercel, then depth, then the slides.
- **Q10 Name on slide 1:** Aryaman Pillai.

## 7. Final brief (what I'd tell a grader)
**CampusFest 2027 at IIT Bombay, Mumbai. 2 days, April 2027. Challenge A: Attendee Growth.**
- North‑star: **unique verified external visitors**, meaning admitted + verified + external, counted once per person across both days. Per‑day footfall is reported alongside. The aspiration is 25k/day, with a stretch of 50k/day.
- Evidence base: the CampusFest 2025 dataset, treated as last year's edition, gives funnel rates, show rates and cost per actual attendee by channel. IIT‑B and Mumbai sizing comes from sources plus the user's insider knowledge. Every assumption is labelled.
- Constraints: ₹10L marketing, 6‑person core team plus ambassadors, gate‑lane throughput, a Gymkhana safe planning capacity of ~22–25k at night, OAT hard cap, profitability.
- Product: a Next.js app on Vercel with Supabase Postgres. The original 2025 data is seeded unmodified, and the 2027 plan is layered on top. It includes an as‑of funnel dashboard, diagnostics, a scale/change/stop decision board, campaign and task manager writes that recompute the analytics, a grounded Gemini staff copilot with tool‑calling (task creation needs confirmation), and a visitor help bot.
- Then the sponsorship module, then the 3‑slide PDF and README.
