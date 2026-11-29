# CampusFest Growth Center: RISA Growth APM case study (Attendee Growth)

**Author:** Aryaman Pillai · **Challenge:** A, Attendee Growth · **City:** Mumbai · **Host:** IIT Bombay · **Fest:** CampusFest 2027 (2 days, 10–11 April 2027)

**Live app:** https://risa-campusfest-2027.vercel.app · **Code:** https://github.com/Aryaman253/risa-growth-casestudy

## ▶ Start here (for judges)

**Open https://risa-campusfest-2027.vercel.app on a phone or a laptop.** The whole product is responsive and was tested on phones (320–412 px wide, iPhone and Android) and desktops: phones get a bottom navigation island and card layouts; desktops get a sidebar and full tables.

| Who | Email | Password |
|---|---|---|
| Staff (Growth Center) | `aryaman@campusfest.team` | `campusfest2027` |
| Student (attendee portal) | `demo.student@iitb.ac.in` | `cupa2027` |

The login page also has a **Fill demo credentials** button. Staff sign in through **I'm on the fest team** on the home page, or the **Staff** tab on the sign-in page.

**A 5-minute tour**
1. **Home page:** the orange mascot is **Cupa**, the visitor help bot. Ask it anything a visitor would ("how much does it cost?").
2. **Sign in as staff** → **Overview**: the attendee funnel for the 2025 data. The **Data as of** date (top bar) replays any day; earlier dates never see later outcomes.
3. **Campaigns → Decisions**: scale / change / stop verdicts with visible thresholds, a budget what-if, and drag-and-drop to record a team decision.
4. **Bets**: the five ranked 2027 ideas (Slides 2 and 3) with live early signals and a 2025 back-test.
5. **Cora** (purple mascot, bottom-right) → **Guided demo**: diagnose → follow-up → what-if → bet signal → task drafted and confirmed → a question the data can't answer.
6. **Tasks**: drag cards between columns; filter by owner, overdue, priority or AI-created.
7. **2027 Plan**: the Slide 1 model (audiences, funnel, capacity, bottom-up P&L), every input editable. **Sponsorship**: the Challenge B pipeline in the same app.
8. **Data & Audit → Reset** restores the original dataset at any time.


This repo holds the working product: an analytics dashboard, a campaign and task manager, the embedded staff copilot **Cora**, and the visitor help bot **Cupa**. It also holds the research and the model behind the 3‑slide strategy.

| Folder | What |
|---|---|
| `web/` | Next.js app (deploy this folder to Vercel) |
| `datasets/` | The original xlsx files supplied with the assignment, untouched |
| `web/data/attendee_2025.json` | The same attendee dataset converted 1:1 to JSON (every row kept, including import‑retry duplicates). It is used to seed and reset the database |
| `scripts/convert_attendee.py` | Conversion script (xlsx → JSON) |
| `notes/` | Assignment understanding, interview decisions, research log |

---

## 0. Why Mumbai (Tier 1 city)

| Reason | Evidence |
|---|---|
| Biggest student pool within commute | University of Mumbai: 781 affiliated colleges, 5–7 lakh students (mu.ac.in; Britannica / THE estimates) |
| Artists and creators based here | Most of India’s artists, music labels and creators are in Mumbai: lower artist travel costs and easy creator content |
| Reachable | Central‑line rail (Kanjurmarg) and the Powai road network put most colleges within ~90 minutes |
| Sponsor access | India's media and brand capital: most sponsor HQs and agencies are in the city (feeds the sponsorship line in the P&L) |

Delhi and Chennai (IIT Delhi, IIT Madras) were compared in research; Mumbai wins on the combination of student density within commute and an IIT campus with fest infrastructure.

---

## 1. Deploy it yourself (free tier only)

**Supabase (free)**
1. Create a project at supabase.com and pick the Mumbai (ap-south-1) region.
2. Go to **Project Settings → Database → Connection string** and choose the **Transaction pooler** URI (port **6543**). Vercel serverless needs this one: the direct connection is IPv6‑only on the free plan. Replace `[YOUR-PASSWORD]` with your password.

**Gemini (free)**
3. Create an API key at https://aistudio.google.com/apikey.

**Vercel (Hobby, free)**
4. Import the GitHub repo as project **`risa-campusfest-2027`** and set **Root Directory = `web`**. Next.js is detected automatically.
5. Add environment variables `DATABASE_URL` (step 2) and `GEMINI_API_KEY` (step 3). Then deploy.
6. Open the site, log in as staff (see §2), go to **Data & Audit → Initialise database**, and wait about 10 s while it creates the tables and loads the original dataset.
7. Optional: turn on **Analytics** (Web Analytics) in the Vercel project. The app already includes `@vercel/analytics`.

Until step 6 is done, the app runs **read‑only** on the bundled source data, so the dashboard always works.

Local development:

```bash
cd web
npm install
cp .env.example .env.local   # fill DATABASE_URL (any Postgres) + GEMINI_API_KEY
npm run dev                  # then Data & Audit → Initialise database
npx vitest run               # engine + copilot tool tests (DB integration test runs when DATABASE_URL is set)
```

---

## 2. Site map and demo logins

| Area | URL | Who |
|---|---|---|
| Landing page, events, FAQ (**Cupa** mascot bottom‑right) | `/`, `/events`, `/help` | Everyone |
| Attendee portal: QR passes, night‑concert / VIP add‑ons, accommodation, profile | `/me` | Attendee login or sign‑up at `/signup` |
| **Growth Center**: attendee dashboard, campaigns, decisions, **bets**; **sponsorship** overview and pipeline; tasks, 2027 plan, data & audit; **Cora** mascot bottom‑right | `/staff` | Staff login |

**Demo accounts** (also shown on the login page):
- **Staff:** `aryaman@campusfest.team` / `campusfest2027`. Every team member (`meera@`, `arjun@`, `nisha@`, `dev@`, `riya@`, `kabir@campusfest.team`) uses the same password.
- **Student:** `demo.student@iitb.ac.in` / `cupa2027`.

Passwords are stored as scrypt hashes, and sessions use a signed, httpOnly cookie. Every staff API requires a staff session, and the audit log records the logged‑in person. Demo purchases and bookings never take a payment.

---

## 3. What the product does (mapped to the brief)

| Brief | Where |
|---|---|
| **Measure**: full funnel, campaign KPIs, targets vs actuals, conversion, budget, projections | **Overview** (KPIs vs the active target version, person‑level funnel, cumulative chart vs goal, projection with stated assumptions, budget pacing) and **Campaigns** (anonymous activity → identified → registrants → confirmed → verified attendees, ₹/registrant, ₹/attendee) |
| **Diagnose**: winners, laggards, bottlenecks, what changed | Per‑campaign verdict with an **impact‑weighted bottleneck** (the stage losing the most attendees compared with portfolio rates), last‑7 vs prior‑7 momentum, and stage conversion vs portfolio |
| **Support decisions**: scale / change / stop | **Decisions** board with fixed, visible thresholds, plus a **budget‑reallocation what‑if** (diminishing‑returns assumption) |
| **Slides 2 and 3 inside the product**: five ranked ideas, early signals, thresholds, next action | **Bets** page (`/staff/bets`): the five 2027 bets ranked by ICE, each with owner, budget, contribution (from the plan model), timeline, test, KPIs, risks, dependencies, a **live leading indicator** read against scale / change / stop thresholds at the selected date, the playbook action, a one‑click task, and a **2025 back‑test** (what the signal said on 1 Mar 2025 vs how it ended). Plus the ideas we chose not to fund |
| **Manage execution**: campaigns, tasks, owners, deadlines; edits update analytics | Create and edit campaigns (status, budget cap, owner). Add, edit and delete daily spend and platform rows. Version targets. Append registration status changes. **Tasks** board. Every write goes to Postgres and the **audit log**, and every chart recomputes |
| **AI Growth Analyst & Copilot** | **Cora**, a drawer available on every page (see §4). It can also explain itself and answer anything a visitor would ask Cupa |
| Extra | **2027 Plan**, the Slide 1 model, now with **"what the base case hinges on"** (each input 10% worse → visitors lost) and **Why Mumbai**: audience segments × funnel rates → unique visitors, per‑day visits, night‑concert crowd vs capacity, gate lanes, ₹10L allocation, P&L. **Cupa**, the visitor help bot at `/help`: FAQ‑only, escalates unanswered questions as tasks, and has a code‑level guardrail so internal entry arrangements are never discussed |

The **as‑of date picker** (top bar) recomputes everything at the end of any IST day. Earlier dates never see later outcomes: before the event, show rate and attendance are hidden and replaced by a labelled projection.

---

## 3b. Sponsorship module (Challenge B data, inside the same Growth Center)

The sponsor dataset is also loaded untouched (`web/data/sponsor_2025.json`, converted by `scripts/convert_sponsor.py`) and resets together with the attendee data.

- **Sponsorship overview (`/staff/sponsors`)** shows:
  - qualified brands and confirmed partnerships against the versioned targets
  - confirmed value split into **cash and in‑kind**
  - **cash collected**, from payments recorded in the app (the source has no bank data), next to an *expected cash by fest* assumption
  - open and weighted pipeline (assumed stage win rates), and the win rate
  - the brand funnel and per‑campaign verdicts with evidence
  - owner workload, weekly activity, and sponsor → attendee‑campaign activations
- **Pipeline (`/staff/sponsors/pipeline`)** is a kanban board of every opportunity at its as‑of stage, flagging deals stalled for more than 21 days.
  - **Update stage** appends a new full‑state history version.
  - **Record payment** feeds cash collected.
  - Both are audited and recompute every metric.
- **Cora** has `get_sponsor_overview`, `get_sponsor_campaigns`, `list_opportunities` and `propose_opportunity_update` (applied only after you confirm).

Verified against pandas (20 Apr 2025):
- **Duplicates removed:** 3 interactions, 1 qualification row and 2 history rows
- **Brands:** 180 contacted; 60 qualified against a goal of 55
- **Partnerships:** 24 confirmed against a goal of 28
- **Value:** ₹22.4L confirmed (₹20.0L cash, ₹2.4L in‑kind) and ₹14.4L open pipeline
- **Channels:** cold email, LinkedIn and revival touched 148 brands with 0 confirmed deals; warm intros, creator referrals and the inbound form produced all the value

## 4. How the data traps are handled (all unit‑tested)

| Source rule | Implementation |
|---|---|
| Import‑retry copies share a stable ID | Deduplicated by ID: 2 daily rows, 4 history rows and 20 check‑ins removed |
| Full‑state histories | Registration status = latest version with `effective_at ≤ cutoff`. Never summed |
| Targets change over time | Active target = latest version effective on or before the cutoff (launch plan → revised plan on 15 Mar) |
| Only external verified admissions count | `result=admitted AND verification=verified`, `person_type=external`, distinct `person_id` across both days. Denied, pending and unverified records are excluded, as are internal (20), staff (10) and test (10) admissions |
| Manual and scanner records overlap | Counted once per person |
| Walk‑ins | Verified external visitors with no registration (125). Shown as unattributed |
| Anonymous activity | Impressions, clicks, reach, sessions and form starts are never treated as people |
| Spend | Net ledger (debits − credits). Vendor credits are negative |
| Attribution | Registration's recorded `campaign_id`. Labelled as a source relationship, not causal impact |

Verified final numbers (20 Apr 2025), which match an independent pandas calculation:
- 3,625 identified external people
- 2,800 external registrants
- 2,500 confirmed
- **2,050 unique verified external visitors** (1,430 on Day 1, 1,345 on Day 2, 725 both days), against a goal of 2,200
- ₹2,74,000 net spend, against a ₹3,00,000 budget

| Campaign | Registrants | Confirmed | Attended | Show rate (attended ÷ confirmed) | ₹/attendee |
|---|---|---|---|---|---|
| Student Referrals | 350 | 320 | 275 | 86% | **69** |
| Organic Search | 250 | 225 | 195 | 87% | 72 |
| College Partnerships | 450 | 420 | 385 | **92%** | 81 |
| Community Groups | 200 | 185 | 165 | 89% | 97 |
| Campus Ambassadors | 520 | 480 | 390 | 81% | 108 |
| Paid Social | 680 | 580 | 340 | **59%** | **274** |
| Creator Partners | 350 | 290 | 175 | **60%** | **337** |
| Portfolio | 2,800 | 2,500 | 1,925 (+125 walk‑ins) | 77% | 142 (attributed) |

---|---|---|---|---|
| Student Referrals | 350 | 275 | 79% (of registrants) | **69** |
| Organic Search | 250 | 195 | 78% | 72 |
| College Partnerships | 450 | 385 | 86% | 81 |
| Community Groups | 200 | 165 | 83% | 97 |
| Campus Ambassadors | 520 | 390 | 75% | 108 |
| Paid Social | 680 | 340 | 59% of confirmed | **274** |
| Creator Partners | 350 | 175 | ~60% of confirmed | **337** |

---

## 5. Cora (staff copilot) and Cupa (visitor bot)

- **Grounding:** Gemini function calling. The model has **no data in its prompt**. It must call tools that run the *same engine* as the dashboard:
  - `get_overview`, `get_campaign_metrics`, `query_records` (flexible exact counts and group‑bys over the deduplicated records, for unfamiliar questions), `compare_periods`, `simulate_budget_shift`, `get_targets`, `list_tasks`, `get_plan_2027`, `get_bets` (the five ranked bets with live leading‑indicator verdicts and the 2025 back‑test), `query_sponsor_records` (flexible counts over the sponsor dataset: brands by industry or owner, outreach by week or outcome, opportunities by stage with values), `get_cupa_info` (Cupa's FAQ and escalated visitor questions) and `get_definitions`
  - `calculate`, a safe arithmetic parser with no `eval`
- **Execution:** `propose_task` and `propose_campaign_change` only create **drafts**. The user clicks **Confirm** in the chat, which writes to the database, logs it in the audit log and refreshes the analytics.
- **Uncertainty:**
  - The system prompt requires Data / Assumption / Recommendation labels and the as‑of date on every answer.
  - `get_definitions` lists what the data **cannot** answer: college, city, age, revenue, no‑show reasons, causal uplift and other fests.
  - Tools return errors for impossible requests, e.g. "daily_marketing has anonymous counts only".
- **Transparency:** every answer shows an expandable **evidence trace** (tool name, arguments and a result summary) and the model used.
- **Reliability on free tiers:**
  - Model fallback chain (`gemini-3.5-flash-lite` → `gemini-3.1-flash-lite` → `gemini-3.5-flash`; on the free key the full Flash models timed out in testing while Flash-Lite answered in about 1 s), configurable via `GEMINI_MODELS`. Staff can check which models the key can use at `/api/admin/ai-check`.
  - Groq fallback for both Cora and Cupa (`openai/gpt-oss-120b`, OpenAI-compatible API) when `GROQ_API_KEY` is set.
  - Friendly messages on rate limits.
- **Follow‑ups:** the conversation history is sent each turn, and tools are re‑queried for numbers.
- **Clarifying questions:** when a question could mean the 2025 fest (data) or the 2027 plan, or attendees vs sponsorship, Cora asks one short question first (e.g. "what is the footfall?"). Cupa does the same for ambiguous visitor questions (e.g. "how much does it cost?").
- **One complete workflow, one click:** Cora's empty state has a **Guided demo** (6 steps): diagnose the worst campaign → follow‑up on cost vs quality → what‑if budget shift → which 2027 bet is failing its early signal (`get_bets`) → draft a task for its owner (the user confirms it, and it appears on the Tasks board) → a question the data can't answer (attendees by city).

---

## 6. Strategy model (CampusFest 2027): summary

**Unit:** unique verified external visitors, the same definition as the dashboard. Per‑day visits = unique × (1 + both‑days share) / 2.

| | Base | Stretch |
|---|---|---|
| Unique verified external visitors | ~36.9k | ~70.5k |
| Per day | ~24.9k | ~47.6k |
| Night concert (Gymkhana, safe capacity ~23k) | ~10k (43%) | ~19k (83%) |
| Main Gate lanes, day peak (only campus entry; 8 entries/min/lane) | 7 | 14 |
| Gymkhana general entry points, needed / open (10‑point set‑up = 8 general + VIP + internal; extended 14‑point = 12 general + VIP + internal; ~12 entries/min per point; gates open 2 h early) | 6 / 8 | 11 / 12 |
| Concert artist fees (₹2–5L per act per night) | ₹13L | ₹17L |
| Profit (bottom-up P&L below) | ~₹6.6L | ~₹19.5L |

**P&L, rebuilt bottom-up (every line is units × price; see the 2027 Plan page for each basis).**

| | Base | Stretch |
|---|---|---|
| Sponsorship cash | ₹41L: title ₹8L, 2 co-sponsors × ₹4L, 4 associates × ₹2.5L, 25 category/event partners × ₹60k (32 deals) | ₹66.5L (44 deals) |
| Non-student night passes | 3,000 × ₹599 (₹497 net of 18% GST and fees) = ₹14.9L | held at 3,000 → ₹14.9L |
| VIP passes | 500 × ₹999 (₹830 net) = ₹4.2L | 1,000 → ₹8.3L |
| Accommodation | 1,200 beds × ₹900 for 2 nights = ₹10.8L (April: hostels are occupied) | 2,000 → ₹18L |
| Stalls | 30 food × ₹15k + 20 flea × ₹8k = ₹6.1L | ₹9.2L |
| Workshops, merchandise | ₹3.8L + ₹3L | ₹6.3L + ₹5L |
| **Revenue** | **₹83.8L** | **₹1.28 Cr** |
| Costs | artists ₹13L + riders ₹2L, production ₹16L, security ₹8L, marketing ₹10L, accommodation ops ₹8L, operations ₹9L, programme ₹5L, permissions, workshops, 5% contingency | same lines, scaled |
| **Costs total** | **₹77.2L** | **₹1.09 Cr** |
| **Profit** | **₹6.6L (8%)** | **₹19.5L (15%)** |

Benchmarks: IIT (ISM) Srijan's sponsorship rate card (30k footfall) lists title ₹15L, platinum ₹12L, gold ₹9L, silver ₹6L and associates ₹3–6L; we take roughly half, because sponsors usually pay 30–50% below rate cards. The 2025 dataset averaged ₹93k per deal (24 deals); brand platforms report about ₹1L per college deal. Mood Indigo charges ₹3,499 for 5 nights of accommodation. Paid non-student passes are held at 3,000 even in the stretch case: a bigger crowd does not mean more paying adults.

**The programme is more than the concerts.** It also includes competitions (dance, music, drama, fashion, quizzing, debate), workshops and talks, live wall art, stand‑up, open mic, informals and gaming, and a food court, flea market and brand stalls. Artists for the non‑concert events come at their own expense; only prizes, hospitality and materials are budgeted. **Entry:** the campus is entered only through the IIT Bombay Main Gate. The Gymkhana concert ground normally has 10 entry points, extendable to 14. Each is one orderly queue, and they include a paid VIP lane and an unpublicised entry for invited guests.

**A key insight from the model:** the headliner upgrade is the cheapest lever. It costs only about ₹4L more but drives most of the stretch, so it is a gated bet with an early signal (the registration spike after the line‑up announcement).

**Segments:**
- **Mumbai‑region college students.** University of Mumbai has 781 affiliated colleges, with enrolment estimated at 5–7 lakh.
- **Outstation contingents** through a contingent‑leader programme.
- **Non‑student young adults** with a paid night pass.
- **Walk‑ins.**

**Rates anchored on 2025 data:**
- Confirmed rate 89%
- Show rate 77% of confirmed (86–92% for referral, organic, college and community channels; 59–60% for paid social and creators)
- Both‑days share 35%
- Walk‑ins 6.5%

All other inputs are editable assumptions on the **2027 Plan** page, each with its basis.

---

## 6b. Where we place our bets (Slide 2) and how we know they're working (Slide 3)

**Framework: ICE** (Impact × Confidence × Ease, each 1–10). Impact = expected incremental unique visitors; Confidence = strength of 2025 evidence; Ease = cost, effort and dependencies. Contribution is computed from the plan model (channel budget ÷ ₹ per attendee), so the page, Cora and the slides agree.

| # | Bet | ICE | Budget | +Visitors (base) | Leading indicator | Scale | Stop | 1 Mar 2025 → final |
|---|---|---|---|---|---|---|---|---|
| 1 | Campus network: ambassadors + contingent leaders | 9·9·6 = 486 | ₹3.8L | +6,333 | Network ₹/confirmed ÷ portfolio | ≤ 0.8× | ≥ 1.5× | Change 0.88× → Scale 0.70× |
| 2 | Verified‑arrival referral rewards | 6·8·9 = 432 | ₹1.5L | +3,333 | Referrals ₹/confirmed ÷ portfolio | ≤ 0.8× | ≥ 1.5× | Change 1.38× → Scale 0.52× |
| 3 | Show‑rate protection: reminders, WhatsApp, QR pass | 5·7·9 = 315 | ₹1.0L | +2,162 (+5 pts show) | Portfolio confirm rate | ≥ 88% | < 80% | Change 82% → Change 77% show |
| 4 | Headliner line‑up reveal (gated stretch bet) | 10·4·5 = 200 | ₹4L extra artist fee (not marketing) | up to +14,578 | Registrations last 7 d vs prior 7 | ≥ +30% | < 0% | Stop −12% → (pre‑event gate) |
| 5 | Creators reworked with commitment nudges (capped test) | 4·4·7 = 112 | ₹1.7L (₹50k pilot) | +1,214 | Creator confirm rate + cost index | ≥ 88% and ≤ 1.0× | < 80% or ≥ 1.5× | **Stop 72% · 2.11× → Stop 60% show · 2.52×** |

**Why show‑rate is third, not second:** its direct gain (+2.2k) is smaller than referrals (+3.3k), so its impact scores 5; it stays in the top three because it is cheap (₹1L), has no dependencies and protects every other bet.

**Not funded:** broad paid‑social prospecting (2025: ₹274/attendee, 59% show; kept only for retargeting and paid adult passes), reach‑led email blasts (opens don't prove attendance), more daytime OAT events (hard capacity cap).

**Why the leading indicators are credible:** in 2025 the confirm rate six weeks out separated the channels that later showed up (≥ 85% confirmed → 81–92% show) from those that didn't (Creators 70–77% confirmed → 60% show; Paid Social 76–83% → 59%). The Creators signal fired on 1 Mar 2025 and the outcome matched. Numbers on the Bets page recompute from live data, so changing campaign data or the as‑of date changes every reading.

---

## 7. Research sources

- Mood Indigo, IIT Bombay: [Wikipedia](https://en.wikipedia.org/wiki/Mood_Indigo_(festival)), [CL portal](https://my.moodi.org/cl), [Dec 2025 gate closure](https://news.careers360.com/iit-bombay-cancels-mood-indigo-pre-registrations-stops-entry-outsiders-crowd-chaos-seedhe-maut-concert-sonu-nigam-vicky-kaushal)
- Rendezvous, IIT Delhi: [site](https://www.rendezvousiitd.org/), [2025 sponsors](https://monumentum.in/blog/rendezvous-iit-delhi-sponsors). Saarang, IIT Madras: [IITM press](https://www.iitm.ac.in/happenings/press-releases-and-coverages/saarang-returns-iit-madras-8-12-jan-2026-new-experiences), [The Fifth Estate on proshow funding](https://www.t5eiitm.org/response-to-a-different-take-on-saarang/)
- No‑show benchmarks: [Pheedloop Event Data Lab #05](https://pheedloop.com/blog/event-data-lab-report-5), [#06](https://pheedloop.com/blog/event-data-lab-report-06)
- Crowd density planning (0.5 m²/person outdoor; above 4/m² is unstable): [Stockton event guide](https://stockton.gov.uk/2i-crowd-dynamics), [East Herts crowd plan](https://democracy.eastherts.gov.uk/documents/s70465/Appendix%20E%20Crowd%20Management%20Plan.pdf)
- University of Mumbai: [mu.ac.in](https://mu.ac.in/?p=51768) (781 affiliated colleges), [Britannica](https://www.britannica.com/topic/University-of-Mumbai)
- Sponsorship price points: [ICFAI brochure](https://ifheindia.org/thrithi/Brochure.pdf), [SIIB proposal](https://siib.ac.in/wp-content/uploads/2025/01/Official-Sponsorship-Proposal-Ignisense-2025.pdf), [fest sponsors list](https://monumentum.in/blog/college-fest-sponsors-india)
- Gemini free tier and plans: [Google AI plans](https://ai.google.dev/gemini-api/docs/google-ai-plans)

User insight (IIT‑B student, the author):
- ~25k external visitors a day is a good day and 50k a day is the aspiration.
- Campus residents add 1–2k.
- About 10k people attend the night concert.
- The Gymkhana ground holds up to ~30k standing. A desk check put this at ~22–25k safe.
- The OAT has a hard cap.
- The Main Gate is the only campus entry. The Gymkhana has multiple entry points, including VIP and an internal guest lane.
- Concert acts charge ₹2–5L per night; artists for the other events come at their own expense.

---

## 8. Tools used

- Next.js 15 (App Router, TypeScript), Tailwind CSS 4, Recharts, lucide-react, zod, qrcode
- `postgres` (postgres.js), `@google/genai`, Vitest
- Hosting: Supabase Postgres (free) and Vercel Hobby (free), with Vercel Web Analytics (free tier)
- Photos: Unsplash (free licence, no attribution required), bundled under `web/public/img`
- Python with pandas for the independent verification of the dataset numbers and the xlsx → JSON conversion
- Built with Claude Code as a pair programmer. All metric logic was verified against an independent pandas calculation, and the tests are in the repo.

## 8b. Testing and verification

- **Metric engine vs an independent calculation.** Every headline number (2,050 verified visitors, 2,800 registrants, ₹2.74L net spend; 60 qualified brands, 24 confirmed, ₹22.4L confirmed value) was recomputed in pandas from the raw xlsx and matches the engine.
- **Unit tests (Vitest, 27 passing):** as‑of snapshots with no leakage of later data, de‑duplication by stable ID, latest full‑state history versions, versioned targets, the sponsor engine, Cora's tools and calculator, the typo layer, and the Bets ranking and 2025 back‑test. A database integration test runs when `DATABASE_URL` is set.
- **Live checks on the deployed app:** login and logout flows, every page at phone (320–412 px) and desktop widths, and a scripted run of Cora's six‑step guided demo (diagnose → follow‑up → what‑if → bet signal → task drafted and confirmed → a question the data cannot answer).
- **Chatbot evaluations:** typos and slang, small talk, follow‑ups, questions outside the data (Cora says so), and Cupa's guard against internal entry topics.

## 9. Known limitations

- **Demo authentication.** The staff demo password is public so reviewers can get in, which means anyone can edit data. **Data & Audit → Reset** restores the original dataset. College‑ID upload and payments are simulated.
- **The 2027 plan, P&L (apart from the artist‑fee range from the author) and visitor‑FAQ policies are planning assumptions,** not sourced facts. Each is labelled in the UI.
- **Pre‑event projections rest on a labelled assumption:** a 72% show rate (benchmark) and a straight‑line registration pace. They deliberately don't use 2025 outcomes, to avoid leakage.
- **The reallocation what‑if is directional.** Attribution isn't causal, and diminishing returns are assumed.
- **Free‑tier LLM quotas can rate‑limit the copilot.** The dashboard is unaffected.
- **Bets use 2025 campaigns as proxies** for the 2027 ideas; the headliner bet has no 2025 equivalent, so its reading is the portfolio's weekly registration momentum. ICE scores are judgement, stated openly.
- **The Tier‑1 city rationale** is research and author input, not verified by the dataset.
- **The biggest assumption in the target:** about 63% of base‑case visitors (23.8k) come through IIT Bombay's own pull, word of mouth and organic search rather than paid channels. The sensitivity panel on the 2027 Plan page shows what a miss costs.
- **P&L benchmarks are proxies:** sponsorship rates come from another IIT fest's rate card (taken at about half), and stall prices are assumptions; no published IIT Bombay stall rate was found.
- **The backup model (Groq, for both Cora and Cupa) runs only when `GROQ_API_KEY` is set** in the deployment; without it, a Gemini rate limit shows a friendly "try again" message.
