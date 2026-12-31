import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { headers } from "next/headers";
import { ensureSchema, getSql } from "@/lib/server/db";

const SESSION_HOURS = 12;
const MAX_FAILED_ATTEMPTS = 5;

export interface AdminRow {
  id: number;
  email: string;
  role: "chief" | "admin";
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const expected = Buffer.from(hash, "hex");
  const actual = scryptSync(password, salt, expected.length);
  return timingSafeEqual(expected, actual);
}

export function safeEqual(a: string, b: string): boolean {
  const left = createHash("sha256").update(a).digest();
  const right = createHash("sha256").update(b).digest();
  return timingSafeEqual(left, right);
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function isLockedOut(email: string): Promise<boolean> {
  await ensureSchema();
  const sql = getSql();
  const rows = (await sql`SELECT COUNT(*)::int AS n FROM login_attempts WHERE email = ${email} AND at > now() - interval '15 minutes'`) as { n: number }[];
  return (rows[0]?.n ?? 0) >= MAX_FAILED_ATTEMPTS;
}

export async function recordFailedAttempt(email: string) {
  await ensureSchema();
  const sql = getSql();
  await sql`INSERT INTO login_attempts (email) VALUES (${email})`;
}

export async function clearAttempts(email: string) {
  const sql = getSql();
  await sql`DELETE FROM login_attempts WHERE email = ${email}`;
}

export async function startSession(adminId: number): Promise<string> {
  const sql = getSql();
  const token = randomBytes(32).toString("hex");
  await sql`INSERT INTO admin_sessions (token_hash, admin_id, expires_at) VALUES (${hashToken(token)}, ${adminId}, now() + ${`${SESSION_HOURS} hours`}::interval)`;
  return token;
}

export async function readBearerToken(): Promise<string | null> {
  const header = (await headers()).get("authorization") ?? "";
  const match = /^Bearer ([a-f0-9]{64})$/.exec(header);
  return match ? match[1] : null;
}

export async function endSession(token: string) {
  const sql = getSql();
  await sql`DELETE FROM admin_sessions WHERE token_hash = ${hashToken(token)}`;
}

export async function getAdmin(): Promise<AdminRow | null> {
  const token = await readBearerToken();
  return token ? getAdminByToken(token) : null;
}

export async function getAdminByToken(token: string): Promise<AdminRow | null> {
  if (!/^[a-f0-9]{64}$/.test(token)) return null;
  await ensureSchema();
  const sql = getSql();
  const rows = (await sql`SELECT a.id, a.email, a.role FROM admin_sessions s JOIN admins a ON a.id = s.admin_id WHERE s.token_hash = ${hashToken(token)} AND s.expires_at > now()`) as AdminRow[];
  return rows[0] ?? null;
}

// Mutations must carry this header; a cross-site form post cannot set it.
export function hasAdminHeader(request: Request): boolean {
  return request.headers.get("x-admin-request") === "1";
}

export async function logAction(adminEmail: string, action: string, detail?: string) {
  const sql = getSql();
  await sql`INSERT INTO audit_log (admin_email, action, detail) VALUES (${adminEmail}, ${action}, ${detail ?? null})`;
}
