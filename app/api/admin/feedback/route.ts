import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdmin, hasAdminHeader, logAction } from "@/lib/server/admin-auth";
import { ensureSchema, getSql } from "@/lib/server/db";

export const dynamic = "force-dynamic";

const RETENTION_DAYS = 180;

export async function GET() {
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    await ensureSchema();
    const sql = getSql();
    await sql`DELETE FROM feedback WHERE created_at < now() - ${`${RETENTION_DAYS} days`}::interval`;
    const items = await sql`SELECT id, username, message, contact_email, is_read, replied_at, created_at FROM feedback ORDER BY created_at DESC LIMIT 200`;
    return NextResponse.json({ items });
  } catch {
    return NextResponse.json({ error: "server" }, { status: 500 });
  }
}

const readSchema = z.object({ id: z.number().int().positive(), read: z.boolean() });

export async function PATCH(request: Request) {
  if (!hasAdminHeader(request)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const parsed = readSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  try {
    const sql = getSql();
    await sql`UPDATE feedback SET is_read = ${parsed.data.read} WHERE id = ${parsed.data.id}`;
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "server" }, { status: 500 });
  }
}

const replySchema = z.object({ id: z.number().int().positive(), text: z.string().trim().min(1).max(4000) });

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);
}

export async function POST(request: Request) {
  if (!hasAdminHeader(request)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const parsed = replySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });

  const key = process.env.RESEND_KEY;
  if (!key) return NextResponse.json({ error: "mail-config" }, { status: 503 });

  try {
    const sql = getSql();
    const rows = (await sql`SELECT contact_email FROM feedback WHERE id = ${parsed.data.id}`) as { contact_email: string | null }[];
    const to = rows[0]?.contact_email;
    if (!to) return NextResponse.json({ error: "no-email" }, { status: 422 });

    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.RESEND_FROM_EMAIL || "Jsc343 AI Edits <onboarding@resend.dev>",
        to: [to],
        subject: "Jsc343 AI Edits - 回覆您的反饋",
        html: `<p style="white-space:pre-wrap">${escapeHtml(parsed.data.text)}</p>`,
      }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) return NextResponse.json({ error: "mail-failed" }, { status: 502 });

    await sql`UPDATE feedback SET replied_at = now(), is_read = true WHERE id = ${parsed.data.id}`;
    await logAction(admin.email, "feedback-reply", `feedback ${parsed.data.id}`);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "server" }, { status: 500 });
  }
}
