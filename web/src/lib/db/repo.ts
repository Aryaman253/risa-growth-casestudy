import { db, hasDb, withTimeout } from "./client";
import { DATA_TABLES, SCHEMA_SQL } from "./schema";
import { DEFAULT_TEAM, normalize, type RawTables } from "../engine/normalize";
import { loadSourcePack } from "../engine/source";
import type { RawData } from "../engine/types";
import type { Scenario } from "../plan";
import { normalizeSponsor, type SponsorRaw, type SponsorTables } from "../sponsor/engine";
import { loadSponsorPack } from "../sponsor/source";

type Row = Record<string, unknown>;

export class DbNotConfigured extends Error {
  constructor() {
    super("Database not configured (DATABASE_URL missing). Running read-only on the original source pack.");
  }
}

function requireDb() {
  if (!hasDb()) throw new DbNotConfigured();
  return db();
}

export async function ensureSchema() {
  const sql = requireDb();
  await sql.unsafe(SCHEMA_SQL);
}

export async function getMeta<T = unknown>(key: string): Promise<T | null> {
  const sql = requireDb();
  const r = await sql`select value from app_meta where key = ${key}`;
  return r.length ? (r[0].value as T) : null;
}

export async function setMeta(key: string, value: unknown) {
  const sql = requireDb();
  await sql`insert into app_meta (key, value) values (${key}, ${sql.json(value as never)})
            on conflict (key) do update set value = excluded.value`;
}

export async function dbStatus(): Promise<{ configured: boolean; initialized: boolean; seededAt: string | null; error?: string }> {
  if (!hasDb()) return { configured: false, initialized: false, seededAt: null };
  try {
    const sql = db();
    const t = await withTimeout(sql`select to_regclass('public.app_meta') as t`, 15000, "status");
    if (!t[0].t) return { configured: true, initialized: false, seededAt: null };
    const seeded = await withTimeout(getMeta<string>("seeded_at"), 15000, "seeded_at");
    return { configured: true, initialized: !!seeded, seededAt: seeded };
  } catch (e) {
    return { configured: true, initialized: false, seededAt: null, error: (e as Error).message };
  }
}

async function bumpVersion() {
  const sql = requireDb();
  await sql`insert into app_meta (key, value) values ('data_version', '1'::jsonb)
            on conflict (key) do update set value = to_jsonb((app_meta.value)::text::bigint + 1)`;
  cache = null;
}

export async function audit(actor: string | null, action: string, entity: string, entityId: string | null, detail: unknown) {
  const sql = requireDb();
  await sql`insert into audit_log (actor, action, entity, entity_id, detail)
            values (${actor}, ${action}, ${entity}, ${entityId}, ${sql.json((detail ?? {}) as never)})`;
}

async function insertBatched(table: string, rows: Row[]) {
  const sql = requireDb();
  if (!rows.length) return;
  const cols = Object.keys(rows[0]);
  for (let i = 0; i < rows.length; i += 1000) {
    const chunk = rows.slice(i, i + 1000);
    await sql`insert into ${sql(table)} ${sql(chunk as never, cols as never)}`;
  }
}

const STARTER_TASKS = [
  {
    title: "Retro: why did Paid Social and Creator Partners turn only ~50% of registrants (≈60% of confirmed) into attendees?",
    description: "Pull no-show sample, compare reminder/nurture exposure vs College Partnerships (86% show). Feed into 2027 commitment-device design.",
    campaign_id: "C02", owner_id: "T04", due_date: "2026-12-12", status: "todo", priority: "high",
  },
  {
    title: "Design 2027 college-contingent programme (CL perks tiered by verified arrivals, not sign-ups)",
    description: "Model on Mood Indigo CL incentives: perks unlock on verified gate admissions of the contingent.",
    campaign_id: "C04", owner_id: "T03", due_date: "2026-12-20", status: "in_progress", priority: "high",
  },
  {
    title: "Set up college-email + ID verification flow for free student passes",
    description: "Student entry is free after verifying college email and ID online; adults pay for night concerts.",
    campaign_id: null, owner_id: "T00", due_date: "2027-01-10", status: "todo", priority: "medium",
  },
];

/** Drop all data rows and reload the untouched source pack. Tasks are kept unless resetTasks. */
export async function seedFromSource(actor: string, resetTasks = false) {
  const sql = requireDb();
  await ensureSchema();
  const pack = await loadSourcePack();
  const t = pack.tables as unknown as Record<string, Row[]>;
  await sql.unsafe(`truncate ${DATA_TABLES.join(", ")} restart identity`);
  spEnsured = false;
  if (resetTasks) await sql.unsafe("truncate tasks restart identity");
  const strip = (rows: Row[], drop: string[] = []) => rows.map((r) => Object.fromEntries(Object.entries(r).filter(([k]) => !drop.includes(k))));
  await insertBatched("event", strip(t.event));
  await insertBatched("targets", t.targets);
  await insertBatched("team", DEFAULT_TEAM as unknown as Row[]);
  await insertBatched("campaigns", t.campaigns);
  await insertBatched("daily_marketing", t.daily_marketing);
  await insertBatched("people", t.people);
  await insertBatched("interactions", t.interactions);
  await insertBatched("registrations", t.registrations);
  await insertBatched("registration_history", t.registration_history);
  await insertBatched("checkins", t.checkins);
  const sp = (await loadSponsorPack()).tables as unknown as Record<string, Row[]>;
  await insertBatched("sp_targets", sp.targets);
  await insertBatched("sp_brands", sp.brands);
  await insertBatched("sp_contacts", sp.contacts);
  await insertBatched("sp_campaigns", sp.campaigns);
  await insertBatched("sp_interactions", sp.interactions);
  await insertBatched("sp_qualification", sp.qualification);
  await insertBatched("sp_opportunities", sp.opportunities);
  await insertBatched("sp_opp_history", sp.opportunity_history);
  await insertBatched("sp_activations", sp.activations);
  const taskCount = await sql`select count(*)::int as n from tasks`;
  if (taskCount[0].n === 0) for (const st of STARTER_TASKS) await sql`insert into tasks ${sql({ ...st, source: "seed" } as never)}`;
  await setMeta("seeded_at", new Date().toISOString());
  await audit(actor, "reset_to_source", "dataset", null, { source_files: [pack.source_file, "Sponsor Dataset.xlsx"], resetTasks });
  await bumpVersion();
}

// ---------- Read path (cached by data_version) ----------
let cache: { version: string; raw: RawData } | null = null;
let sourceCache: RawData | null = null;

let inflight: Promise<RawData> | null = null;
let lastDbError: string | null = null;
export function getLastDbError() {
  return lastDbError;
}

let decisionColumnReady = false;
/** Older databases predate the Decision board override column: add it once. */
async function ensureDecisionColumn(sql: ReturnType<typeof db>) {
  if (decisionColumnReady) return;
  await sql`alter table campaigns add column if not exists decision text`;
  decisionColumnReady = true;
}

async function loadFromDb(sql: ReturnType<typeof db>): Promise<RawData> {
  const q = <T,>(label: string, p: Promise<T>) => withTimeout(p, 25000, label);
  // Sequential on purpose: one query at a time through the transaction pooler.
  const event = await q("event", sql`select * from event`);
  const targets = await q("targets", sql`select * from targets order by effective_at, row_id`);
  const team = await q("team", sql`select * from team order by owner_id`);
  await ensureDecisionColumn(sql);
  const campaigns = await q("campaigns", sql`select * from campaigns order by campaign_id`);
  const daily = await q("daily_marketing", sql`select row_id, activity_id, campaign_id, campaign_name, owner_id, activity_date::text as activity_date, impressions, clicks, reported_reach, landing_page_sessions, registration_starts, marketing_spend_inr, platform, origin from daily_marketing order by row_id`);
  const people = await q("people", sql`select person_id, person_name, person_type, first_seen_at, first_touch_source, first_campaign_id, first_campaign_name, owner_id from people order by row_id`);
  const interactions = await q("interactions", sql`select interaction_id, person_id, campaign_id, occurred_at, event_type from interactions order by row_id`);
  const registrations = await q("registrations", sql`select registration_id, person_id, campaign_id, registered_at from registrations order by row_id`);
  const history = await q("registration_history", sql`select history_id, registration_id, person_id, campaign_id, effective_at, status from registration_history order by row_id`);
  const checkins = await q("checkins", sql`select event_id, person_id, registration_id, campaign_id, occurred_at, result, verification, source from checkins order by row_id`);
  const d = (v: unknown) => (v instanceof Date ? v.toISOString().slice(0, 10) : String(v));
  const tables: RawTables = {
    event: [...event].map((e) => ({ ...e, history_start: d(e.history_start), history_end: d(e.history_end) })),
    targets: [...targets], team: [...team], campaigns: [...campaigns], daily_marketing: [...daily], people: [...people],
    interactions: [...interactions], registrations: [...registrations], registration_history: [...history], checkins: [...checkins],
  };
  return normalize(tables);
}

async function sourceRaw() {
  if (!sourceCache) sourceCache = normalize((await loadSourcePack()).tables);
  return sourceCache;
}

export async function getRaw(): Promise<{ raw: RawData; mode: "database" | "source-readonly"; error?: string }> {
  if (!hasDb()) return { raw: await sourceRaw(), mode: "source-readonly" };
  try {
    const st = await dbStatus();
    if (!st.initialized) return { raw: await sourceRaw(), mode: "source-readonly", error: st.error };
    const sql = db();
    const v = String((await withTimeout(getMeta("data_version"), 15000, "data_version")) ?? "0");
    if (cache && cache.version === v) return { raw: cache.raw, mode: "database" };
    // Share one load between concurrent requests in this instance.
    if (!inflight) inflight = loadFromDb(sql).finally(() => (inflight = null));
    const raw = await inflight;
    cache = { version: v, raw };
    lastDbError = null;
    return { raw, mode: "database" };
  } catch (e) {
    lastDbError = (e as Error).message;
    console.error("getRaw failed, serving read-only source:", lastDbError);
    return { raw: await sourceRaw(), mode: "source-readonly", error: lastDbError };
  }
}

// ---------- Write path ----------
export interface TaskInput {
  title: string;
  description?: string | null;
  campaign_id?: string | null;
  owner_id?: string | null;
  due_date?: string | null;
  status?: string;
  priority?: string;
  source?: string;
  evidence?: string | null;
}

export async function listTasks() {
  if (!hasDb() || !(await dbStatus()).initialized) return [];
  const sql = db();
  return sql`select id, title, description, campaign_id, owner_id, to_char(due_date, 'YYYY-MM-DD') as due_date, status, priority, source, evidence, created_at, updated_at from tasks order by
    case status when 'blocked' then 0 when 'in_progress' then 1 when 'todo' then 2 else 3 end, due_date nulls last, id`;
}

export async function createTask(t: TaskInput, actor: string) {
  const sql = requireDb();
  const row = {
    title: t.title, description: t.description ?? null, campaign_id: t.campaign_id || null, owner_id: t.owner_id || null,
    due_date: t.due_date || null, status: t.status ?? "todo", priority: t.priority ?? "medium", source: t.source ?? "manual", evidence: t.evidence ?? null,
  };
  const r = await sql`insert into tasks ${sql(row as never)} returning id`;
  await audit(actor, "create", "task", String(r[0].id), row);
  return r[0].id as number;
}

const TASK_FIELDS = ["title", "description", "campaign_id", "owner_id", "due_date", "status", "priority", "evidence"];
export async function updateTask(id: number, patch: Partial<TaskInput>, actor: string) {
  const sql = requireDb();
  const p = Object.fromEntries(Object.entries(patch).filter(([k]) => TASK_FIELDS.includes(k)).map(([k, v]) => [k, v === "" ? null : v]));
  if (!Object.keys(p).length) return;
  await sql`update tasks set ${sql(p as never)}, updated_at = now() where id = ${id}`;
  await audit(actor, "update", "task", String(id), p);
}

export async function deleteTask(id: number, actor: string) {
  const sql = requireDb();
  await sql`delete from tasks where id = ${id}`;
  await audit(actor, "delete", "task", String(id), {});
}

const CAMPAIGN_FIELDS = ["campaign_name", "channel", "target_audience", "objective", "owner_id", "planned_start_at", "planned_end_at", "status", "budget_inr", "notes", "decision"];
export async function upsertCampaign(c: Row, actor: string) {
  const sql = requireDb();
  await ensureDecisionColumn(sql);
  const p: Row = Object.fromEntries(Object.entries(c).filter(([k]) => CAMPAIGN_FIELDS.includes(k)).map(([k, v]) => [k, v === "" ? null : v]));
  if (p.owner_id) {
    const o = await sql`select owner_name from team where owner_id = ${p.owner_id as string}`;
    p.owner_name = o[0]?.owner_name ?? null;
  }
  if (c.campaign_id) {
    await sql`update campaigns set ${sql(p as never)} where campaign_id = ${c.campaign_id as string}`;
    if (p.campaign_name) for (const t of ["daily_marketing", "interactions", "registrations", "registration_history", "checkins"])
      await sql`update ${sql(t)} set campaign_name = ${p.campaign_name as string} where campaign_id = ${c.campaign_id as string}`;
    await audit(actor, "update", "campaign", c.campaign_id as string, p);
    await bumpVersion();
    return c.campaign_id as string;
  }
  const n = await sql`select coalesce(max(substring(campaign_id from 2)::int), 0) + 1 as n from campaigns where campaign_id ~ '^C[0-9]+$'`;
  const id = `C${String(n[0].n).padStart(2, "0")}`;
  await sql`insert into campaigns ${sql({ ...p, campaign_id: id, campaign_name: p.campaign_name ?? id, created_at: new Date() } as never)}`;
  await audit(actor, "create", "campaign", id, p);
  await bumpVersion();
  return id;
}

export interface DailyInput {
  campaign_id: string;
  activity_date: string;
  impressions?: number;
  clicks?: number;
  reported_reach?: number;
  landing_page_sessions?: number;
  registration_starts?: number;
  marketing_spend_inr?: number;
  platform?: string;
}
export async function addDaily(d: DailyInput, actor: string) {
  const sql = requireDb();
  const c = await sql`select campaign_name, owner_id, owner_name from campaigns where campaign_id = ${d.campaign_id}`;
  if (!c.length) throw new Error(`Unknown campaign ${d.campaign_id}`);
  const activity_id = `GC-${d.campaign_id}-${d.activity_date.replaceAll("-", "")}-${Date.now().toString(36)}`;
  const row = {
    activity_id, campaign_id: d.campaign_id, campaign_name: c[0].campaign_name, owner_id: c[0].owner_id, owner_name: c[0].owner_name,
    activity_date: d.activity_date, impressions: d.impressions ?? 0, clicks: d.clicks ?? 0, reported_reach: d.reported_reach ?? 0,
    landing_page_sessions: d.landing_page_sessions ?? 0, registration_starts: d.registration_starts ?? 0,
    marketing_spend_inr: Math.round(d.marketing_spend_inr ?? 0), platform: d.platform ?? "growth center entry", origin: "growth_center",
  };
  await sql`insert into daily_marketing ${sql(row as never)}`;
  await audit(actor, "create", "daily_marketing", activity_id, row);
  await bumpVersion();
  return activity_id;
}

const DAILY_FIELDS = ["impressions", "clicks", "reported_reach", "landing_page_sessions", "registration_starts", "marketing_spend_inr", "activity_date"];
export async function updateDaily(rowId: number, patch: Row, actor: string) {
  const sql = requireDb();
  const p = Object.fromEntries(Object.entries(patch).filter(([k]) => DAILY_FIELDS.includes(k)));
  if (!Object.keys(p).length) return;
  // Import-retry copies share an activity_id: edit every copy so dedup stays consistent.
  const cur = await sql`select activity_id from daily_marketing where row_id = ${rowId}`;
  if (!cur.length) throw new Error("Row not found");
  await sql`update daily_marketing set ${sql(p as never)} where activity_id = ${cur[0].activity_id as string}`;
  await audit(actor, "update", "daily_marketing", cur[0].activity_id as string, p);
  await bumpVersion();
}

export async function deleteDaily(rowId: number, actor: string) {
  const sql = requireDb();
  const cur = await sql`select activity_id from daily_marketing where row_id = ${rowId}`;
  if (!cur.length) return;
  await sql`delete from daily_marketing where activity_id = ${cur[0].activity_id as string}`;
  await audit(actor, "delete", "daily_marketing", cur[0].activity_id as string, {});
  await bumpVersion();
}

export async function listDaily(campaignId?: string) {
  const sql = requireDb();
  return campaignId
    ? sql`select distinct on (activity_id) row_id, activity_id, campaign_id, campaign_name, activity_date::text as activity_date, impressions, clicks, reported_reach, landing_page_sessions, registration_starts, marketing_spend_inr, platform, origin from daily_marketing where campaign_id = ${campaignId} order by activity_id, row_id`
    : sql`select distinct on (activity_id) row_id, activity_id, campaign_id, campaign_name, activity_date::text as activity_date, impressions, clicks, reported_reach, landing_page_sessions, registration_starts, marketing_spend_inr, platform, origin from daily_marketing order by activity_id, row_id`;
}

export async function addTargetVersion(t: Row, actor: string) {
  const sql = requireDb();
  const row = {
    effective_at: t.effective_at ? new Date(String(t.effective_at)) : new Date(),
    identified_external_people_goal: t.identified_external_people_goal ?? null,
    registration_goal: t.registration_goal ?? null,
    unique_external_visitors_goal: t.unique_external_visitors_goal ?? null,
    marketing_budget_inr: t.marketing_budget_inr ?? null,
    target_version: t.target_version ?? "Growth Center revision",
  };
  await sql`insert into targets ${sql(row as never)}`;
  await audit(actor, "create", "targets", null, row);
  await bumpVersion();
}

export async function setRegistrationStatus(registrationId: string, status: string, effectiveAt: string, actor: string) {
  const sql = requireDb();
  const reg = await sql`select * from registrations where registration_id = ${registrationId} limit 1`;
  if (!reg.length) throw new Error(`Unknown registration ${registrationId}`);
  const r = reg[0];
  const history_id = `GC-RH-${Date.now().toString(36)}`;
  await sql`insert into registration_history ${sql({
    history_id, registration_id: registrationId, person_id: r.person_id, person_name: r.person_name, campaign_id: r.campaign_id,
    campaign_name: r.campaign_name, owner_id: r.owner_id, owner_name: r.owner_name, effective_at: new Date(effectiveAt), status,
  } as never)}`;
  await audit(actor, "create", "registration_history", history_id, { registrationId, status, effectiveAt });
  await bumpVersion();
}

export async function listAudit(limit = 50) {
  if (!hasDb() || !(await dbStatus()).initialized) return [];
  const sql = db();
  return sql`select id, at, actor, action, entity, entity_id, detail from audit_log order by id desc limit ${limit}`;
}

// ---------- 2027 plan (assumptions persisted as JSON) ----------
export async function getSavedPlan(): Promise<{ base: Scenario; stretch: Scenario } | null> {
  if (!hasDb() || !(await dbStatus()).initialized) return null;
  return getMeta<{ base: Scenario; stretch: Scenario }>("plan_2027");
}
export async function savePlan(plan: { base: Scenario; stretch: Scenario }, actor: string) {
  await setMeta("plan_2027", plan);
  await audit(actor, "update", "plan_2027", null, { base: plan.base.name, stretch: plan.stretch.name });
}


// ---------- Sponsorship ----------
let spCache: { version: string; raw: SponsorRaw } | null = null;
let spSource: SponsorRaw | null = null;
let spInflight: Promise<SponsorRaw> | null = null;

async function sponsorFromSource() {
  if (!spSource) spSource = normalizeSponsor((await loadSponsorPack()).tables);
  return spSource;
}

async function loadSponsorFromDb(sql: ReturnType<typeof db>): Promise<SponsorRaw> {
  const q = <T,>(label: string, p: Promise<T>) => withTimeout(p, 25000, label);
  const exists = await q("sp check", sql`select to_regclass('public.sp_brands') as t, (select count(*)::int from information_schema.tables where table_name = 'sp_brands') as n`);
  if (!exists[0].t) return sponsorFromSource();
  const nBrands = await q("sp count", sql`select count(*)::int as n from sp_brands`);
  if (!nBrands[0].n) return sponsorFromSource();
  const event = await q("event", sql`select * from event`);
  const t: SponsorTables = {
    event: [...event],
    targets: [...(await q("sp_targets", sql`select * from sp_targets order by effective_at, row_id`))],
    brands: [...(await q("sp_brands", sql`select * from sp_brands`))],
    contacts: [...(await q("sp_contacts", sql`select contact_id from sp_contacts`))],
    campaigns: [...(await q("sp_campaigns", sql`select * from sp_campaigns order by sponsor_campaign_id`))],
    interactions: [...(await q("sp_interactions", sql`select interaction_id, attempt_id, origin_interaction_id, brand_id, contact_id, sponsor_campaign_id, event_type, outcome, occurred_at from sp_interactions order by row_id`))],
    qualification: [...(await q("sp_qualification", sql`select history_id, brand_id, qualification_status, reason, sponsor_campaign_id, effective_at from sp_qualification order by row_id`))],
    opportunities: [...(await q("sp_opportunities", sql`select * from sp_opportunities`))],
    opportunity_history: [...(await q("sp_opp_history", sql`select * from sp_opp_history order by row_id`))],
    activations: [...(await q("sp_activations", sql`select * from sp_activations`))],
    payments: [...(await q("sp_payments", sql`select id, opportunity_id, amount_inr, received_on::text as received_on, method, note from sp_payments order by id`))],
  };
  return normalizeSponsor(t);
}

export async function getSponsorRaw(): Promise<{ raw: SponsorRaw; mode: "database" | "source-readonly"; error?: string }> {
  if (!hasDb()) return { raw: await sponsorFromSource(), mode: "source-readonly" };
  try {
    const st = await dbStatus();
    if (!st.initialized) return { raw: await sponsorFromSource(), mode: "source-readonly" };
    const sql = db();
    const v = String((await withTimeout(getMeta("data_version"), 15000, "data_version")) ?? "0");
    if (spCache && spCache.version === v) return { raw: spCache.raw, mode: "database" };
    if (!spInflight) spInflight = loadSponsorFromDb(sql).finally(() => (spInflight = null));
    const raw = await spInflight;
    spCache = { version: v, raw };
    return { raw, mode: "database" };
  } catch (e) {
    return { raw: await sponsorFromSource(), mode: "source-readonly", error: (e as Error).message };
  }
}

let spEnsured = false;
async function ensureSponsorSeeded() {
  if (spEnsured) return;
  const sql = requireDb();
  await ensureSchema();
  const n = await sql`select count(*)::int as n from sp_brands`;
  if (n[0].n) {
    spEnsured = true;
    return;
  }
  const sp = (await loadSponsorPack()).tables as unknown as Record<string, Row[]>;
  for (const [table, key] of [["sp_targets", "targets"], ["sp_brands", "brands"], ["sp_contacts", "contacts"], ["sp_campaigns", "campaigns"], ["sp_interactions", "interactions"], ["sp_qualification", "qualification"], ["sp_opportunities", "opportunities"], ["sp_opp_history", "opportunity_history"], ["sp_activations", "activations"]] as const)
    await insertBatched(table, sp[key]);
  spEnsured = true;
  await bumpVersion();
}

/** Lazily add sponsorship tables to a database initialised before the sponsorship module existed. */
export async function ensureSponsorData() {
  if (!hasDb() || !(await dbStatus()).initialized) return;
  await ensureSponsorSeeded();
}

export async function addOpportunityVersion(oppId: string, patch: { stage: string; proposed_value_inr?: number | null; confirmed_value_inr?: number | null; effective_at: string; owner_id?: string | null }, actor: string) {
  const sql = requireDb();
  await ensureSponsorSeeded();
  const cur = await sql`select h.*, o.opportunity_name as oname from sp_opp_history h join sp_opportunities o using (opportunity_id) where h.opportunity_id = ${oppId} and h.effective_at <= ${new Date(patch.effective_at)} order by h.effective_at desc, h.row_id desc limit 1`;
  const o = await sql`select * from sp_opportunities where opportunity_id = ${oppId}`;
  if (!o.length) throw new Error(`Unknown opportunity ${oppId}`);
  const prev = cur[0] ?? {};
  let ownerName = prev.owner_name ?? null;
  const ownerId = patch.owner_id ?? prev.owner_id ?? null;
  if (patch.owner_id) ownerName = (await sql`select owner_name from team where owner_id = ${patch.owner_id}`)[0]?.owner_name ?? null;
  const proposed = patch.proposed_value_inr ?? prev.proposed_value_inr ?? 0;
  const confirmedVal = patch.stage === "partner_confirmed" ? patch.confirmed_value_inr ?? prev.confirmed_value_inr ?? proposed : 0;
  const row = {
    history_id: `GC-OH-${Date.now().toString(36)}`, opportunity_id: oppId, opportunity_name: o[0].opportunity_name, brand_name: o[0].brand_name, brand_id: o[0].brand_id,
    stage: patch.stage, proposed_value_inr: proposed, confirmed_value_inr: confirmedVal, owner_id: ownerId, owner_name: ownerName, effective_at: new Date(patch.effective_at),
  };
  await sql`insert into sp_opp_history ${sql(row as never)}`;
  await audit(actor, "create", "sp_opp_history", row.history_id, { ...row, effective_at: patch.effective_at });
  await bumpVersion();
}

export async function recordPayment(p: { opportunity_id: string; amount_inr: number; received_on: string; method?: string; note?: string }, actor: string) {
  const sql = requireDb();
  await ensureSponsorSeeded();
  const o = await sql`select support_type from sp_opportunities where opportunity_id = ${p.opportunity_id}`;
  if (!o.length) throw new Error(`Unknown opportunity ${p.opportunity_id}`);
  if (o[0].support_type === "in_kind") throw new Error("This is an in-kind partnership: there is no cash to record");
  const r = await sql`insert into sp_payments ${sql({ ...p, method: p.method ?? null, note: p.note ?? null, recorded_by: actor } as never)} returning id`;
  await audit(actor, "create", "sp_payment", String(r[0].id), p);
  await bumpVersion();
}

export async function deletePayment(id: number, actor: string) {
  const sql = requireDb();
  await sql`delete from sp_payments where id = ${id}`;
  await audit(actor, "delete", "sp_payment", String(id), {});
  await bumpVersion();
}

export async function addSponsorTarget(t: { effective_at: string; qualified_brands_goal?: number | null; confirmed_partnerships_goal?: number | null; target_version?: string }, actor: string) {
  const sql = requireDb();
  await ensureSponsorSeeded();
  const row = { effective_at: new Date(t.effective_at), qualified_brands_goal: t.qualified_brands_goal ?? null, confirmed_partnerships_goal: t.confirmed_partnerships_goal ?? null, target_version: t.target_version ?? "Growth Center revision" };
  await sql`insert into sp_targets ${sql(row as never)}`;
  await audit(actor, "create", "sp_targets", null, t);
  await bumpVersion();
}

export async function updateSponsorCampaign(id: string, patch: { status?: string; notes?: string | null; owner_id?: string | null }, actor: string) {
  const sql = requireDb();
  await ensureSponsorSeeded();
  const p: Row = {};
  if (patch.status) p.status = patch.status;
  if (patch.notes !== undefined) p.notes = patch.notes;
  if (patch.owner_id) {
    p.owner_id = patch.owner_id;
    p.owner_name = (await sql`select owner_name from team where owner_id = ${patch.owner_id}`)[0]?.owner_name ?? null;
  }
  if (!Object.keys(p).length) return;
  await sql`update sp_campaigns set ${sql(p as never)} where sponsor_campaign_id = ${id}`;
  await audit(actor, "update", "sp_campaign", id, p);
  await bumpVersion();
}
