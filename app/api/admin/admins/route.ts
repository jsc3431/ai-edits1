import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdmin, hasAdminHeader, hashPassword, logAction } from "@/lib/server/admin-auth";
import { ensureSchema, getSql } from "@/lib/server/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    await ensureSchema();
    const sql = getSql();
    const items = await sql`SELECT id, email, role, created_at FROM admins ORDER BY id`;
    return NextResponse.json({ items });
  } catch {
    return NextResponse.json({ error: "server" }, { status: 500 });
  }
}

const addSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(200),
  password: z.string().min(10).max(200),
});

export async function POST(request: Request) {
  if (!hasAdminHeader(request)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (admin.role !== "chief") return NextResponse.json({ error: "chief-only" }, { status: 403 });
  const parsed = addSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  try {
    const sql = getSql();
    const inserted = (await sql`INSERT INTO admins (email, password_hash, role) VALUES (${parsed.data.email}, ${hashPassword(parsed.data.password)}, 'admin') ON CONFLICT (email) DO NOTHING RETURNING id`) as { id: number }[];
    if (inserted.length === 0) return NextResponse.json({ error: "exists" }, { status: 409 });
    await logAction(admin.email, "admin-add", parsed.data.email);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "server" }, { status: 500 });
  }
}

const removeSchema = z.object({ id: z.number().int().positive() });

export async function DELETE(request: Request) {
  if (!hasAdminHeader(request)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (admin.role !== "chief") return NextResponse.json({ error: "chief-only" }, { status: 403 });
  const parsed = removeSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  try {
    const sql = getSql();
    const removed = (await sql`DELETE FROM admins WHERE id = ${parsed.data.id} AND role <> 'chief' RETURNING email`) as { email: string }[];
    if (removed.length === 0) return NextResponse.json({ error: "not-found" }, { status: 404 });
    await sql`DELETE FROM admin_sessions WHERE admin_id = ${parsed.data.id}`;
    await logAction(admin.email, "admin-remove", removed[0].email);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "server" }, { status: 500 });
  }
}
