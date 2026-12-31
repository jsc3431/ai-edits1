import { NextResponse } from "next/server";
import { del } from "@vercel/blob";
import { z } from "zod";
import { getAdmin, hasAdminHeader, logAction } from "@/lib/server/admin-auth";
import { ensureSchema, getSql } from "@/lib/server/db";
import { isPhotoKind } from "@/lib/instrument-photos";

export const dynamic = "force-dynamic";

const BLOB_HOST_SUFFIX = ".public.blob.vercel-storage.com";

const setSchema = z.object({
  kind: z.string().max(40),
  url: z.string().url().max(600),
  pathname: z.string().max(300),
});

function isOwnBlobUrl(url: string, pathname: string): boolean {
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === "https:" &&
      parsed.hostname.endsWith(BLOB_HOST_SUFFIX) &&
      decodeURIComponent(parsed.pathname.slice(1)) === pathname
    );
  } catch {
    return false;
  }
}

async function removeBlob(url: string | undefined) {
  if (!url) return;
  try {
    await del(url);
  } catch {
    // The row is already updated; a leftover file is harmless.
  }
}

export async function POST(request: Request) {
  if (!hasAdminHeader(request)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const parsed = setSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const { kind, url, pathname } = parsed.data;
  if (!isPhotoKind(kind) || !pathname.startsWith(`instruments/${kind}-`) || !isOwnBlobUrl(url, pathname)) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }
  try {
    await ensureSchema();
    const sql = getSql();
    const previous = (await sql`SELECT url FROM instrument_photos WHERE kind = ${kind}`) as { url: string }[];
    await sql`INSERT INTO instrument_photos (kind, url, pathname, updated_at) VALUES (${kind}, ${url}, ${pathname}, now())
      ON CONFLICT (kind) DO UPDATE SET url = EXCLUDED.url, pathname = EXCLUDED.pathname, updated_at = now()`;
    await logAction(admin.email, "photo-set", kind);
    if (previous[0]?.url && previous[0].url !== url) await removeBlob(previous[0].url);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "server" }, { status: 500 });
  }
}

const removeSchema = z.object({ kind: z.string().max(40) });

export async function DELETE(request: Request) {
  if (!hasAdminHeader(request)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const parsed = removeSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success || !isPhotoKind(parsed.data.kind)) return NextResponse.json({ error: "invalid" }, { status: 400 });
  try {
    await ensureSchema();
    const sql = getSql();
    const removed = (await sql`DELETE FROM instrument_photos WHERE kind = ${parsed.data.kind} RETURNING url`) as { url: string }[];
    await logAction(admin.email, "photo-reset", parsed.data.kind);
    await removeBlob(removed[0]?.url);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "server" }, { status: 500 });
  }
}
