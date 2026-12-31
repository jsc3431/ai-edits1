import { NextResponse } from "next/server";
import { z } from "zod";
import { ensureSchema, getSql } from "@/lib/server/db";

export const dynamic = "force-dynamic";

const schema = z.object({
  username: z.string().trim().max(100).optional(),
  message: z.string().trim().min(1).max(2000),
  contactEmail: z.string().trim().email().max(200).optional().or(z.literal("")),
});

const MAX_PER_HOUR = 5;

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const { username, message, contactEmail } = parsed.data;
  const author = username || "anonymous";

  try {
    await ensureSchema();
    const sql = getSql();
    const recent = (await sql`SELECT COUNT(*)::int AS n FROM feedback WHERE username = ${author} AND created_at > now() - interval '1 hour'`) as { n: number }[];
    if ((recent[0]?.n ?? 0) >= MAX_PER_HOUR) return NextResponse.json({ error: "rate" }, { status: 429 });
    await sql`INSERT INTO feedback (username, message, contact_email) VALUES (${author}, ${message}, ${contactEmail || null})`;
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "server" }, { status: 500 });
  }
}
