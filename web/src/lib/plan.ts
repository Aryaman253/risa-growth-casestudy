/**
 * CampusFest 2027 (IIT Bombay, 2 days, April 2027): attendee growth model.
 * Every input is labelled as SOURCED (with reference), DATA (measured in the 2025 dataset) or ASSUMPTION.
 * The same function powers the Plan page, the copilot and the Slide 1 numbers.
 */

export type Basis = "sourced" | "data-2025" | "assumption" | "user-insight";

export interface SegmentInput {
  key: string;
  name: string;
  why: string;
  addressable: number;
  addressableBasis: string;
  reach: number; // share of addressable who see the campaign
  register: number; // reached → verified registration
  confirm: number; // registration → confirmed (college email + ID verified / ticket paid)
  show: number; // confirmed → verified admission
  basis: string;
}

export interface Scenario {
  name: string;
  segments: SegmentInput[];
  walkInShare: number; // walk-ins as share of pre-registered attendees
  repeatShare: number; // share of unique visitors who come both days
  nightShare: number; // share of a day's visitors who stay for the night concert
  gymkhanaSafeCapacity: number;
  laneThroughputPerMin: number;
  peakArrivalShare: number; // share of a day's arrivals in the peak window
  peakWindowMin: number;
  marketingBudget: number;
  channels: { name: string; budget: number; costPerAttendee: number; basis: string }[];
  revenue: { name: string; units: number; price: number; basis: string }[];
  costs: { name: string; amount: number; basis: string }[];
  /** Night-concert entry: share of the night crowd arriving inside the window */
  nightArrivalShare?: number;
  nightArrivalWindowMin?: number;
  /** Entry points around the Gymkhana grounds (campus entry itself is only via the IIT Bombay Main Gate). */
  gymkhanaEntryPoints?: { name: string; lanes: number; public: boolean; note: string }[];
  /** entries per minute through one Gymkhana entry point (QR scan + bag check; ID already verified at the Main Gate) */
  gymkhanaPointThroughputPerMin?: number;
  /** Full two-day programme: concerts are one part of it. */
  programme?: { name: string; when: string; where: string; artistFee: string; why: string; blurb?: string }[];
}

// `lanes` = number of entry points of that type (each point is one orderly queue).
// Normal set-up: 10 entry points around the Gymkhana (8 general + VIP + VVIP), extendable to 14 (12 general + VIP + VVIP).
export const ENTRY_POINTS: NonNullable<Scenario["gymkhanaEntryPoints"]> = [
  { name: "General entry points", lanes: 8, public: true, note: "One orderly queue each: QR scan + bag check (ID already checked at the Main Gate)" },
  { name: "VIP lane (paid VIP pass)", lanes: 1, public: true, note: "Fast-track + front zone" },
  { name: "VVIP entry (crew families, directors/deans, staff guests)", lanes: 1, public: false, note: "INTERNAL ONLY: never published or mentioned to visitors" },
];
export const ENTRY_POINTS_EXTENDED: NonNullable<Scenario["gymkhanaEntryPoints"]> = ENTRY_POINTS.map((e) => (e.name.startsWith("General") ? { ...e, lanes: 12 } : e));


export const PROGRAMME: NonNullable<Scenario["programme"]> = [
  { name: "Night concerts (2 nights)", blurb: "Two nights of live music at the Gymkhana grounds: an opener, then the headliner.", when: "Day 1 & Day 2, ~19:00-22:30", where: "Gymkhana grounds", artistFee: "₹2-5L per act per night (paid)", why: "Peak draw; drives registrations and paid adult passes" },
  { name: "Competitions: dance, music, drama, fashion, quizzing, debate", blurb: "Bring your crew and compete with colleges from across India. Prizes for every category.", when: "Both days, daytime", where: "Convocation Hall, LT/LCH, SAC, OAT (hard cap)", artistFee: "Participants self-funded; prize pool sponsored", why: "Brings college contingents (the CL programme) and their supporters" },
  { name: "Workshops & talks", blurb: "Hands-on sessions and talks by artists, creators and builders.", when: "Both days", where: "Lecture halls", artistFee: "Speakers/artists at their own expense", why: "Daytime reason to come; registrations from serious-interest students" },
  { name: "Wall art & live art installations", blurb: "Watch artists paint the campus live: and find the best photo spots.", when: "Both days", where: "Around SAC / main walkways", artistFee: "Artists at their own expense (materials budgeted)", why: "Instagrammable campus; creator content; walk-in pull" },
  { name: "Stand-up, open mic, informals & gaming", blurb: "Comedy, open mic and fun informal games to fill your afternoons.", when: "Both days, afternoon", where: "OAT / SAC lawns", artistFee: "Performers at their own expense", why: "Keeps day visitors on campus until the concert" },
  { name: "Food court, flea market & brand stalls", blurb: "Street food, indie stalls and brand pop-ups between events.", when: "Both days", where: "Near Gymkhana / SAC", artistFee: "n/a: stall rental revenue", why: "Revenue + sponsor activation; dwell time" },
];

const SEG_COMMON = {
  confirmBasis: "2025 data: 89% of external registrants ended confirmed (2,500 / 2,800)",
};

export const BASE: Scenario = {
  name: "Base case",
  segments: [
    {
      key: "mmr",
      name: "Mumbai-region college students (≤90 min commute)",
      why: "Largest pool within commute; free verified student entry; peer channels convert best (2025 show rate 86-92% of confirmed vs 59-60% for paid social/creators).",
      addressable: 600000,
      addressableBasis: "Sourced: University of Mumbai: 781 affiliated colleges (mu.ac.in); enrolment estimates 5-7 lakh (Britannica 2.5L+, THE 7L+). Midpoint used.",
      reach: 0.5,
      register: 0.13,
      confirm: 0.89,
      show: 0.78,
      basis: `Reach: assumption (ambassadors in ~200 colleges + creators). Register: assumption. Confirm: ${SEG_COMMON.confirmBasis}. Show: 2025 confirmed→attended 77%.`,
    },
    {
      key: "outstation",
      name: "Outstation college contingents (Pune, Nashik, Gujarat, rest of India)",
      why: "Contingent leaders bring groups; paid accommodation is a commitment device → high show rate; also accommodation revenue.",
      addressable: 250,
      addressableBasis: "Assumption: 250 colleges approached through the contingent-leader programme (Mood Indigo runs a CL network at 2,000+ colleges).",
      reach: 0.6, // colleges that sign up a CL
      register: 40, // avg contingent size per signed college
      confirm: 0.92,
      show: 0.88,
      basis: "Contingent mechanics modelled on Mood Indigo CL programme (perks at 30+ / 100+ participants). Show 88% assumption: travel + paid stay; 2025 College Partnerships showed 92% of confirmed.",
    },
    {
      key: "adults",
      name: "Young adults, non-students (paid night-concert pass)",
      why: "Monetisable audience for headliners; paid events have lower no-shows (~17% vs ~28% free).",
      addressable: 3000,
      addressableBasis: "Assumption: ticket allocation, not a population: capped by night-concert capacity.",
      reach: 1,
      register: 1,
      confirm: 1,
      show: 0.9,
      basis: "Show 90%: paid-event median no-show ~17% (Pheedloop), rounded favourable for a headline concert.",
    },
  ],
  walkInShare: 0.065,
  repeatShare: 0.35,
  nightShare: 0.4,
  gymkhanaSafeCapacity: 23000,
  laneThroughputPerMin: 8,
  peakArrivalShare: 0.4,
  peakWindowMin: 180,
  marketingBudget: 1000000,
  channels: [
    { name: "Campus ambassadors + college partnerships (incl. contingent perks)", budget: 380000, costPerAttendee: 60, basis: "2025: ₹81-108/attendee; perks paid only on verified arrivals → assume ₹60 at scale" },
    { name: "Student referrals (verified-arrival rewards)", budget: 150000, costPerAttendee: 45, basis: "2025: ₹69/attendee, lowest of all channels" },
    { name: "Creators: reworked with commitment nudges", budget: 170000, costPerAttendee: 140, basis: "2025: ₹337/attendee, only 50% of registrants attended; assume commitment nudges lift that to ~75% → ~₹140 (to be tested)" },
    { name: "Paid social: retargeting + adult ticket sales only", budget: 150000, costPerAttendee: 150, basis: "2025: ₹274/attendee; restrict to retargeting & paid passes" },
    { name: "Organic search / content / PR", budget: 50000, costPerAttendee: 30, basis: "2025: ₹72/attendee" },
    { name: "Reminders, WhatsApp, gate-pass QR (show-rate ops)", budget: 100000, costPerAttendee: 0, basis: "Protects show rate across all channels; no direct attendees" },
  ],
  // Revenue: bottom-up, every line units × price. Ticket prices are net of 18% GST (tickets above ₹500) and ~2% payment fees.
  revenue: [
    { name: "Title sponsor (1 × ₹8L)", units: 1, price: 800000, basis: "Benchmark: IIT (ISM) Srijan rate card (30k footfall): title ₹15L. Halved: a first-edition fest, and sponsors typically pay 30–50% below rate cards (Unifesto)." },
    { name: "Co-sponsors (2 × ₹4L)", units: 2, price: 400000, basis: "Srijan rate card: platinum ₹12L, gold ₹9L, silver ₹6L. Taken at about a third." },
    { name: "Associate sponsors (4 × ₹2.5L)", units: 4, price: 250000, basis: "Srijan rate card: associate ₹3–6L. Taken below the range." },
    { name: "Category and event partners (25 × ₹60k)", units: 25, price: 60000, basis: "2025 dataset: 24 deals averaging ₹93k; brand platforms report ~₹1L per college deal. ₹60k is below both." },
    { name: "Non-student night passes (₹599; ₹497 net)", units: 3000, price: 497, basis: "Same count as the adult segment. ₹599 gross, less 18% GST and 2% gateway fee." },
    { name: "VIP fast-lane passes (₹999; ₹830 net)", units: 500, price: 830, basis: "~5% of the ~10k night crowd. ₹999 gross, less GST and fees." },
    { name: "Accommodation (1,200 beds × 2 nights, ₹900)", units: 1200, price: 900, basis: "April: hostels are occupied (end-semester), so only ~1,200 temporary beds. Mood Indigo charges ₹3,499 for 5 nights (~₹700/night); ₹450/night here." },
    { name: "Food stalls (30 × ₹15k)", units: 30, price: 15000, basis: "Assumption: 2-day food stall at a high-footfall campus fest; small expos charge ₹3–10k for a stall." },
    { name: "Flea and merch stalls (20 × ₹8k)", units: 20, price: 8000, basis: "Assumption: within the ₹3–10k small-expo range." },
    { name: "Workshop seats (1,500 × ₹299; ₹253 net)", units: 1500, price: 253, basis: "Workshops ₹200–800 per session at IIT fests; priced at the low end, net of GST." },
    { name: "Fest merchandise margin (1,500 × ₹200)", units: 1500, price: 200, basis: "Assumption: ₹499 T-shirt with ~₹200 margin." },
  ],
  nightArrivalShare: 0.8,
  nightArrivalWindowMin: 120,
  gymkhanaEntryPoints: ENTRY_POINTS,
  gymkhanaPointThroughputPerMin: 12,
  programme: PROGRAMME,
  costs: [
    { name: "Concert artists (2 nights × headliner ₹4L + opener ₹2.5L)", amount: 1300000, basis: "Author insight (IIT Bombay): concert acts charge ₹2–5L per night. Other events' artists come at their own expense." },
    { name: "Artist riders, travel and hospitality", amount: 200000, basis: "Assumption: ~15% of artist fees." },
    { name: "Stage, sound, lights, LED, power (2 concert nights + day venues)", amount: 1600000, basis: "Assumption: ~₹6L per concert night for a 10k-crowd rig, plus ~₹4L for daytime stages." },
    { name: "Security, barricades, gate scanners, medical", amount: 800000, basis: "~120 guards/day × 2 days × ₹1,400, barricading for 10 Gymkhana entry points, QR scanners, ambulance and medical posts." },
    { name: "Permissions, police liaison, insurance", amount: 150000, basis: "Assumption." },
    { name: "Marketing", amount: 1000000, basis: "Given: ₹10L." },
    { name: "Programme: prizes, judges, materials (net of prize sponsors)", amount: 500000, basis: "Assumption: ₹8L programme, ₹3L of prizes covered by prize sponsors." },
    { name: "Accommodation ops (beds, cleaning, water, night security)", amount: 800000, basis: "Assumption: ~₹670 per bed for 2 nights." },
    { name: "Operations: sanitation, water, shuttles from Kanjurmarg, volunteer meals", amount: 900000, basis: "Assumption: for ~25k visitors a day." },
    { name: "Workshop materials", amount: 100000, basis: "Assumption." },
    { name: "Contingency (5% of costs)", amount: 370000, basis: "5% of the lines above." },
  ],
};

export const STRETCH: Scenario = {
  ...BASE,
  name: "Stretch",
  segments: [
    { ...BASE.segments[0], reach: 0.65, register: 0.2, show: 0.8, basis: BASE.segments[0].basis + " Stretch: bigger Day-2 headliner + creator push lift reach and registration; show improved by commitment nudges." },
    { ...BASE.segments[1], reach: 0.7, register: 50 },
    { ...BASE.segments[2], addressable: 3000, basis: BASE.segments[2].basis + " Stretch keeps 3,000 passes: a bigger crowd, not more paying adults." },
  ],
  walkInShare: 0.08,
  gymkhanaEntryPoints: ENTRY_POINTS_EXTENDED,
  revenue: [
    { name: "Title sponsor (1 × ₹12L)", units: 1, price: 1200000, basis: "Bigger headliner and ~2× crowd; still below Srijan's ₹15L rate card." },
    { name: "Co-sponsors (2 × ₹6L)", units: 2, price: 600000, basis: "Srijan silver tier ₹6L." },
    { name: "Associate sponsors (6 × ₹3L)", units: 6, price: 300000, basis: "Bottom of Srijan's ₹3–6L associate range." },
    { name: "Category and event partners (35 × ₹70k)", units: 35, price: 70000, basis: "Still below the 2025 average of ₹93k per deal." },
    { name: "Non-student night passes (₹599; ₹497 net)", units: 3000, price: 497, basis: "Held at 3,000 even in stretch: paying non-students are the hardest audience to grow." },
    { name: "VIP fast-lane passes (₹999; ₹830 net)", units: 1000, price: 830, basis: "~5% of the ~20k night crowd." },
    { name: "Accommodation (2,000 beds × 2 nights, ₹900)", units: 2000, price: 900, basis: "More temporary beds (halls, lecture complexes)." },
    { name: "Food stalls (45 × ₹15k)", units: 45, price: 15000, basis: "Assumption." },
    { name: "Flea and merch stalls (30 × ₹8k)", units: 30, price: 8000, basis: "Assumption." },
    { name: "Workshop seats (2,500 × ₹299; ₹253 net)", units: 2500, price: 253, basis: "Assumption." },
    { name: "Fest merchandise margin (2,500 × ₹200)", units: 2500, price: 200, basis: "Assumption." },
  ],
  costs: [
    { name: "Concert artists (2 nights × headliner ₹5.5L + opener ₹3L)", amount: 1700000, basis: "Bigger headliner at the top of the ₹2–5L band." },
    { name: "Artist riders, travel and hospitality", amount: 300000, basis: "Assumption." },
    { name: "Stage, sound, lights, LED, power (2 concert nights + day venues)", amount: 2200000, basis: "Assumption: bigger rig for a 20k crowd." },
    { name: "Security, barricades, gate scanners, medical", amount: 1400000, basis: "~240 guards/day, 14 Gymkhana entry points." },
    { name: "Permissions, police liaison, insurance", amount: 200000, basis: "Assumption." },
    { name: "Marketing", amount: 1000000, basis: "Given: ₹10L." },
    { name: "Programme: prizes, judges, materials (net of prize sponsors)", amount: 600000, basis: "Assumption." },
    { name: "Accommodation ops (beds, cleaning, water, night security)", amount: 1300000, basis: "Assumption." },
    { name: "Operations: sanitation, water, shuttles from Kanjurmarg, volunteer meals", amount: 1500000, basis: "Assumption: for ~50k visitors a day." },
    { name: "Workshop materials", amount: 150000, basis: "Assumption." },
    { name: "Contingency (5% of costs)", amount: 520000, basis: "5% of the lines above." },
  ],
};

export interface SegmentResult {
  key: string;
  name: string;
  reached: number;
  registered: number;
  confirmed: number;
  attendees: number;
}

export interface PlanResult {
  scenario: string;
  segments: SegmentResult[];
  preRegisteredAttendees: number;
  walkIns: number;
  uniqueVisitors: number;
  visitsPerDay: number;
  nightCrowd: number;
  nightUtilisation: number;
  peakArrivalsPerMin: number;
  /** lanes needed at the IIT Bombay Main Gate (only campus entry) in the daytime peak */
  lanesNeeded: number;
  nightArrivalsPerMin: number;
  gymkhanaLanesNeeded: number;
  gymkhanaLanesPlanned: number;
  marketing: { attributableAttendees: number; blendedCostPerAttendee: number; organicShare: number };
  revenue: number;
  cost: number;
  profit: number;
  warnings: string[];
}

export function runPlan(s: Scenario): PlanResult {
  const segs: SegmentResult[] = s.segments.map((g) => {
    const reached = g.key === "outstation" ? g.addressable * g.reach : g.addressable * g.reach;
    const registered = g.key === "outstation" ? reached * g.register : reached * g.register;
    const confirmed = registered * g.confirm;
    return { key: g.key, name: g.name, reached, registered, confirmed, attendees: confirmed * g.show };
  });
  const pre = segs.reduce((a, x) => a + x.attendees, 0);
  const walkIns = pre * s.walkInShare;
  const unique = pre + walkIns;
  const visitsPerDay = (unique * (1 + s.repeatShare)) / 2;
  const night = visitsPerDay * s.nightShare;
  const peak = (visitsPerDay * s.peakArrivalShare) / s.peakWindowMin;
  const lanes = Math.ceil(peak / s.laneThroughputPerMin);
  const nightPerMin = (night * (s.nightArrivalShare ?? 0.8)) / (s.nightArrivalWindowMin ?? 120);
  // Capacity check on the general entry points only (VIP / VVIP serve small, separate flows).
  const gymNeeded = Math.ceil(nightPerMin / (s.gymkhanaPointThroughputPerMin ?? 12));
  const gymPlanned = (s.gymkhanaEntryPoints ?? ENTRY_POINTS).filter((e) => e.name.startsWith("General")).reduce((a, e) => a + e.lanes, 0);
  const mkAtt = s.channels.reduce((a, c) => a + (c.costPerAttendee > 0 ? c.budget / c.costPerAttendee : 0), 0);
  const mkSpend = s.channels.reduce((a, c) => a + c.budget, 0);
  const revenue = s.revenue.reduce((a, r) => a + r.units * r.price, 0);
  const cost = s.costs.reduce((a, c) => a + c.amount, 0);
  const warnings: string[] = [];
  if (night > s.gymkhanaSafeCapacity) warnings.push(`Night crowd ${Math.round(night)} exceeds the Gymkhana safe planning capacity (${s.gymkhanaSafeCapacity}). Needs timed entry or a second screen zone.`);
  if (gymPlanned < gymNeeded) warnings.push(`Gymkhana has ${gymPlanned} general entry points but the night peak needs ~${gymNeeded}. Extend towards 14 points, open the ground earlier, or stagger entry.`);
  if (gymNeeded > 12) warnings.push(`Night peak needs ${gymNeeded} general entry points: more than the 14-point maximum set-up allows (12 general). Open gates earlier or cap night entry.`);
  if (mkSpend > s.marketingBudget) warnings.push(`Channel budgets (₹${mkSpend}) exceed the marketing budget (₹${s.marketingBudget}).`);
  const adult = s.segments.find((x) => x.key === "adults");
  if (adult && adult.addressable > night * 0.5) warnings.push("Adult passes exceed half of the expected night crowd: check the concert mix.");
  return {
    scenario: s.name,
    segments: segs,
    preRegisteredAttendees: pre,
    walkIns,
    uniqueVisitors: unique,
    visitsPerDay,
    nightCrowd: night,
    nightUtilisation: night / s.gymkhanaSafeCapacity,
    peakArrivalsPerMin: peak,
    lanesNeeded: lanes,
    nightArrivalsPerMin: nightPerMin,
    gymkhanaLanesNeeded: gymNeeded,
    gymkhanaLanesPlanned: gymPlanned,
    marketing: { attributableAttendees: mkAtt, blendedCostPerAttendee: mkSpend / unique, organicShare: Math.max(0, 1 - mkAtt / unique) },
    revenue,
    cost,
    profit: revenue - cost,
    warnings,
  };
}

/** "Why believe the number": each key input made 10% worse, and how many unique visitors that costs. */
export function sensitivity(s: Scenario, worse = 0.1): { input: string; basis: string; delta: number }[] {
  const base = runPlan(s).uniqueVisitors;
  const seg = (key: string, field: keyof SegmentInput) => (sc: Scenario) => {
    const g = sc.segments.find((x) => x.key === key) as unknown as Record<string, number> | undefined;
    if (g) g[field] = g[field] * (1 - worse);
  };
  // Rates inside a segment multiply, so a 10% miss on any one of them costs the same: one line per segment.
  const cases: { input: string; basis: string; apply: (sc: Scenario) => void }[] = [
    { input: "Mumbai student funnel (any one of reach, register, confirm, show)", basis: "half 2025 data", apply: seg("mmr", "reach") },
    { input: "Outstation contingents (colleges signed or group size)", basis: "assumption", apply: seg("outstation", "reach") },
    { input: "Adult night passes sold", basis: "assumption", apply: seg("adults", "addressable") },
    { input: "Walk-in share", basis: "2025 data", apply: (sc) => (sc.walkInShare *= 1 - worse) },
  ];
  return cases
    .map((c) => {
      const sc = structuredClone(s);
      c.apply(sc);
      return { input: c.input, basis: c.basis, delta: Math.round(runPlan(sc).uniqueVisitors - base) };
    })
    .sort((a, b) => a.delta - b.delta);
}

export const WHY_MUMBAI = [
  { k: "Biggest student pool", v: "University of Mumbai alone has 781 affiliated colleges and 5-7 lakh students within commute." },
  { k: "Artists and creators based here", v: "Most of India's artists, music labels and creators are in Mumbai: lower artist travel costs and easy creator content." },
  { k: "Reachable", v: "Central-line rail (Kanjurmarg) and the Powai road network put most colleges within 90 minutes." },
  { k: "Sponsors nearby", v: "India's media and brand capital: most sponsor HQs and agencies are in the city." },
];
