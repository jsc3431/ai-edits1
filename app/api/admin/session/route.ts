import { NextResponse } from "next/server";
import {
  clearAttempts,
  endSession,
  getAdmin,
  hasAdminHeader,
  hashPassword,
  isLockedOut,
  logAction,
  readBearerToken,
  recordFailedAttempt,
  safeEqual,
  startSession,
  verifyPassword,
} from "@/lib/server/admin-auth";
import { CHIEF_EMAIL, ensureSchema, getSql } from "@/lib/server/db";

export const dynamic = "force-dynamic";

function parseLogin(body: unknown): { email: string; password: string; setupCode?: string } | null {
  if (!body || typeof body !== "object") return null;
  const { email, password, setupCode } = body as Record<string, unknown>;
  if (typeof email !== "string" || typeof password !== "string") return null;
  const cleanEmail = email.trim().toLowerCase();
  if (cleanEmail.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) return null;
  if (password.length < 10 || password.length > 200) return null;
  if (setupCode !== undefined && (typeof setupCode !== "string" || setupCode.length > 200)) return null;
  return { email: cleanEmail, password, setupCode };
}

export async function GET() {
  try {
    const admin = await getAdmin();
    return NextResponse.json({ admin: admin ? { email: admin.email, role: admin.role } : null });
  } catch {
    return NextResponse.json({ error: "server" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  let stage = "init";
  try {
    if (!hasAdminHeader(request)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
    const parsed = parseLogin(await request.json().catch(() => null));
    if (!parsed) return NextResponse.json({ error: "invalid" }, { status: 400 });
    const { email, password, setupCode } = parsed;

    stage = "env";
    const sql = getSql();
    stage = "schema";
    await ensureSchema();
    stage = "lock";
    if (await isLockedOut(email)) return NextResponse.json({ error: "locked" }, { status: 429 });

    stage = "query";
    const existing = (await sql`SELECT COUNT(*)::int AS n FROM admins`) as { n: number }[];
    stage = "setup";
    if ((existing[0]?.n ?? 0) === 0) {
      const expectedCode = process.env.ADMIN_SETUP_CODE;
      if (!expectedCode || email !== CHIEF_EMAIL || !setupCode || !safeEqual(setupCode, expectedCode)) {
        await recordFailedAttempt(email);
        return NextResponse.json({ error: "setup" }, { status: 401 });
      }
      const created = (await sql`INSERT INTO admins (email, password_hash, role) VALUES (${email}, ${hashPassword(password)}, 'chief') RETURNING id`) as { id: number }[];
      const token = await startSession(created[0].id);
      await logAction(email, "setup", "chief admin created");
      return NextResponse.json({ ok: true, role: "chief", token });
    }

    const rows = (await sql`SELECT id, password_hash, role FROM admins WHERE email = ${email}`) as {
      id: number;
      password_hash: string;
      role: string;
    }[];
    const row = rows[0];
    if (!row || !verifyPassword(password, row.password_hash)) {
      await recordFailedAttempt(email);
      return NextResponse.json({ error: "credentials" }, { status: 401 });
    }
    await clearAttempts(email);
    const token = await startSession(row.id);
    await logAction(email, "login");
    return NextResponse.json({ ok: true, role: row.role, token });
  } catch (error) {
    console.log("[v0] admin login failed:", error instanceof Error ? `${error.name}: ${error.message}` : String(error));
    console.log("[v0] DATABASE_URL present:", Boolean(process.env.DATABASE_URL));
    return NextResponse.json(
      { error: "server", stage, detail: error instanceof Error ? error.name : "unknown" },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request) {
  if (!hasAdminHeader(request)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  try {
    const token = await readBearerToken();
    if (token) await endSession(token);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "server" }, { status: 500 });
  }
}
