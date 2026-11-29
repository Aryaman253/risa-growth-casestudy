import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db, hasDb } from "./db/client";

export type Role = "staff" | "attendee";
export interface Session {
  uid: number;
  role: Role;
  name: string;
  email: string;
  ownerId: string | null;
  exp: number;
}

const COOKIE = "cf_session";
const DAY = 86400;

/** Demo staff password (shown on the login page so reviewers can get in). Override with STAFF_DEMO_PASSWORD. */
export const STAFF_DEMO_PASSWORD = process.env.STAFF_DEMO_PASSWORD ?? "campusfest2027";
export const STAFF_ACCOUNTS = [
  { owner_id: "T00", name: "Aryaman Pillai", email: "demo@campusfest.team", title: "Growth lead" },
  { owner_id: "T01", name: "Riya Kapoor", email: "riya@campusfest.team", title: "Sponsorship" },
  { owner_id: "T02", name: "Kabir Shah", email: "kabir@campusfest.team", title: "Sponsorship" },
  { owner_id: "T03", name: "Meera Iyer", email: "meera@campusfest.team", title: "Ambassadors & college partnerships" },
  { owner_id: "T04", name: "Arjun Verma", email: "arjun@campusfest.team", title: "Paid social & organic" },
  { owner_id: "T05", name: "Nisha Rao", email: "nisha@campusfest.team", title: "Creators & community" },
  { owner_id: "T06", name: "Dev Malhotra", email: "dev@campusfest.team", title: "Referrals" },
];
export const ATTENDEE_DEMO = { email: "demo.student@iitb.ac.in", password: "cupa2027", name: "Ananya Desai" };

function secret() {
  const s = process.env.AUTH_SECRET ?? process.env.DATABASE_URL ?? "local-dev-secret";
  return createHash("sha256").update(`cf-auth:${s}`).digest();
}

export function hashPassword(pw: string): string {
  const salt = randomBytes(16);
  const h = scryptSync(pw, salt, 32);
  return `scrypt$${salt.toString("hex")}$${h.toString("hex")}`;
}

export function verifyPassword(pw: string, stored: string): boolean {
  const [alg, saltHex, hashHex] = stored.split("$");
  if (alg !== "scrypt" || !saltHex || !hashHex) return false;
  const h = scryptSync(pw, Buffer.from(saltHex, "hex"), 32);
  const expected = Buffer.from(hashHex, "hex");
  return expected.length === h.length && timingSafeEqual(expected, h);
}

function sign(payload: string) {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

export function encodeSession(s: Session): string {
  const body = Buffer.from(JSON.stringify(s)).toString("base64url");
  return `${body}.${sign(body)}`;
}

export function decodeSession(token: string | undefined): Session | null {
  if (!token) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = sign(body);
  if (expected.length !== sig.length || !timingSafeEqual(Buffer.from(expected), Buffer.from(sig))) return null;
  try {
    const s = JSON.parse(Buffer.from(body, "base64url").toString()) as Session;
    return s.exp > Date.now() / 1000 ? s : null;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<Session | null> {
  const c = await cookies();
  return decodeSession(c.get(COOKIE)?.value);
}

export async function setSession(s: Omit<Session, "exp">) {
  const c = await cookies();
  const exp = Math.floor(Date.now() / 1000) + 7 * DAY;
  c.set(COOKIE, encodeSession({ ...s, exp }), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 7 * DAY });
}

export async function clearSession() {
  const c = await cookies();
  c.delete(COOKIE);
}

/** For server pages: redirect to the right login if the role doesn't match. */
export async function requirePageRole(role: Role, next: string): Promise<Session> {
  const s = await getSession();
  if (!s || s.role !== role) redirect(`/login?role=${role}&next=${encodeURIComponent(next)}`);
  return s;
}

export class AuthError extends Error {
  status = 401;
}

/** For API routes. */
export async function requireApiRole(role: Role): Promise<Session> {
  const s = await getSession();
  if (!s || s.role !== role) throw new AuthError(role === "staff" ? "Staff login required" : "Please log in as an attendee");
  return s;
}

// ---------- tables (created lazily, idempotent) ----------
export const AUTH_SCHEMA_SQL = `
create table if not exists app_users (
  id bigserial primary key,
  email text not null unique,
  password_hash text not null,
  role text not null check (role in ('staff','attendee')),
  name text not null,
  owner_id text,
  attendee_type text,            -- 'student' | 'adult'
  college text,
  college_email text,
  city text,
  phone text,
  verification text not null default 'not_required', -- 'verified' | 'pending' | 'not_required'
  created_at timestamptz not null default now()
);
create table if not exists passes (
  id bigserial primary key,
  user_id bigint not null references app_users(id) on delete cascade,
  kind text not null,             -- 'student_entry' | 'day_entry' | 'night_concert' | 'vip'
  code text not null unique,
  status text not null default 'active',
  amount_inr integer not null default 0,
  created_at timestamptz not null default now()
);
create table if not exists accommodation_bookings (
  id bigserial primary key,
  user_id bigint not null references app_users(id) on delete cascade,
  nights integer not null default 2,
  check_in date not null default '2027-04-10',
  amount_inr integer not null default 900,
  status text not null default 'confirmed',
  allocation text,
  created_at timestamptz not null default now()
);
do $$ declare t text; begin
  foreach t in array array['app_users','passes','accommodation_bookings'] loop
    execute format('alter table %I enable row level security', t);
  end loop;
end $$;
`;

let ensured = false;
/** Creates auth tables and demo accounts once. After the first run this is a single cheap query. */
export async function ensureAuthTables() {
  if (ensured || !hasDb()) return;
  const sql = db();
  const ready = await sql`select to_regclass('public.app_users') is not null as t`;
  if (ready[0].t) {
    const n = await sql`select count(*) filter (where role = 'staff')::int as staff, count(*) filter (where email = ${ATTENDEE_DEMO.email})::int as demo, count(*) filter (where email = ${STAFF_ACCOUNTS[0].email})::int as lead from app_users`;
    if (n[0].staff >= STAFF_ACCOUNTS.length && n[0].demo > 0 && n[0].lead > 0) {
      ensured = true;
      return;
    }
  }
  await sql.unsafe(AUTH_SCHEMA_SQL);
  // The demo staff login moved from aryaman@ to demo@: rename the existing account (same owner_id and history).
  await sql`update app_users set email = ${STAFF_ACCOUNTS[0].email} where email = 'aryaman@campusfest.team' and not exists (select 1 from app_users where email = ${STAFF_ACCOUNTS[0].email})`;
  const staffHash = hashPassword(STAFF_DEMO_PASSWORD);
  for (const a of STAFF_ACCOUNTS)
    await sql`insert into app_users (email, password_hash, role, name, owner_id) values (${a.email}, ${staffHash}, 'staff', ${a.name}, ${a.owner_id}) on conflict (email) do nothing`;
  const demo = await sql`select id from app_users where email = ${ATTENDEE_DEMO.email}`;
  if (!demo.length) {
    const r = await sql`insert into app_users (email, password_hash, role, name, attendee_type, college, college_email, city, verification)
      values (${ATTENDEE_DEMO.email}, ${hashPassword(ATTENDEE_DEMO.password)}, 'attendee', ${ATTENDEE_DEMO.name}, 'student', 'IIT Bombay', ${ATTENDEE_DEMO.email}, 'Mumbai', 'verified') returning id`;
    await sql`insert into passes (user_id, kind, code) values (${r[0].id}, 'student_entry', ${passCode()})`;
  }
  ensured = true;
}

export function passCode(): string {
  const raw = randomBytes(6).toString("hex").toUpperCase();
  return `CF27-${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`;
}

/** Signed payload encoded in the QR so a gate scanner can verify it offline. */
export function passQrPayload(code: string, uid: number) {
  return `${code}.${uid}.${sign(`${code}.${uid}`).slice(0, 16)}`;
}

const ACADEMIC = /\.(ac\.in|edu\.in|edu|ac\.uk|edu\.au)$/i;
export function isAcademicEmail(email: string) {
  return ACADEMIC.test(email.trim().split("@")[1] ?? "");
}
