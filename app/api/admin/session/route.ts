import { NextResponse } from "next/server";
import { z } from "zod";
import {
  clearAttempts,
  endSession,
  getAdmin,
  hasAdminHeader,
  hashPassword,
  isLockedOut,
  logAction,
  recordFailedAttempt,
  safeEqual,
  startSession,
  verifyPassword,
} from "@/lib/server/admin-auth";
import { CHIEF_EMAIL, ensureSchema, getSql } from "@/lib/server/db";

export const dynamic = "force-dynamic";

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(200),
  password: z.string().min(10).max(200),
  setupCode: z.string().max(200).optional(),
});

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
    const parsed = loginSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
    var { email, password, setupCode } = parsed.data;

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
      await startSession(created[0].id);
      await logAction(email, "setup", "chief admin created");
      return NextResponse.json({ ok: true, role: "chief" });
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
    await startSession(row.id);
    await logAction(email, "login");
    return NextResponse.json({ ok: true, role: row.role });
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
    await endSession();
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "server" }, { status: 500 });
  }
}
