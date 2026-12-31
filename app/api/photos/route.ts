import { NextResponse } from "next/server";
import { ensureSchema, getSql } from "@/lib/server/db";

export const dynamic = "force-dynamic";

// Public on purpose: instrument photos are not secret. Any failure returns an empty map so
// the app falls back to the bundled compressed photos.
export async function GET() {
  try {
    await ensureSchema();
    const sql = getSql();
    const rows = (await sql`SELECT kind, url FROM instrument_photos`) as { kind: string; url: string }[];
    const map: Record<string, string> = {};
    for (const row of rows) map[row.kind] = row.url;
    return NextResponse.json(map, {
      headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" },
    });
  } catch {
    return NextResponse.json({}, { headers: { "Cache-Control": "no-store" } });
  }
}
