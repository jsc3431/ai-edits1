import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/server/admin-auth";
import { ensureSchema, getSql } from "@/lib/server/db";

export const dynamic = "force-dynamic";

export async function GET() {
  let admin: Awaited<ReturnType<typeof getAdmin>> = null;
  try {
    admin = await getAdmin();
  } catch (error) {
    const message = error instanceof Error ? error.message.slice(0, 160) : "unknown";
    return NextResponse.json({ error: `auth-check-failed: ${message}` }, { status: 500 });
  }
  if (!admin) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const report = {
    databaseUrlSet: Boolean(process.env.DATABASE_URL),
    databaseReachable: false,
    tablesReady: false,
    blobTokenSet: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
    resendKeySet: Boolean(process.env.RESEND_KEY),
    counts: null as null | Record<string, number>,
    error: null as string | null,
  };

  try {
    const sql = getSql();
    await sql`SELECT 1`;
    report.databaseReachable = true;
    await ensureSchema();
    report.tablesReady = true;
    const rows = (await sql`SELECT
      (SELECT count(*) FROM members) AS members,
      (SELECT count(*) FROM members WHERE trial_ends_at > now() AND (member_until IS NULL OR member_until <= now())) AS trial,
      (SELECT count(*) FROM members WHERE member_until > now()) AS paid,
      (SELECT count(*) FROM feedback) AS feedback,
      (SELECT count(*) FROM feedback WHERE is_read = false) AS unread,
      (SELECT count(*) FROM admins) AS admins,
      (SELECT count(*) FROM instrument_photos) AS photos,
      (SELECT count(*) FROM audit_log) AS logs`) as Record<string, string | number>[];
    const row = rows[0] ?? {};
    report.counts = Object.fromEntries(Object.entries(row).map(([key, value]) => [key, Number(value)]));
  } catch (error) {
    report.error = error instanceof Error ? error.message.slice(0, 160) : "unknown";
  }

  return NextResponse.json(report, { headers: { "Cache-Control": "no-store" } });
}
