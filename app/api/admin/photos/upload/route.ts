import { NextResponse } from "next/server";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { getAdminByToken } from "@/lib/server/admin-auth";
import { isPhotoKind } from "@/lib/instrument-photos";

export const dynamic = "force-dynamic";

const MAX_BYTES = 15 * 1024 * 1024;

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as HandleUploadBody | null;
  if (!body) return NextResponse.json({ error: "invalid" }, { status: 400 });

  try {
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        let payload: { kind?: unknown; token?: unknown } = {};
        try {
          payload = JSON.parse(clientPayload ?? "{}");
        } catch {
          throw new Error("invalid");
        }
        const admin = typeof payload.token === "string" ? await getAdminByToken(payload.token) : null;
        if (!admin) throw new Error("unauthorized");
        const kind = typeof payload.kind === "string" ? payload.kind : "";
        if (!isPhotoKind(kind) || !pathname.startsWith(`instruments/${kind}-`)) throw new Error("invalid");
        return {
          allowedContentTypes: ["image/jpeg", "image/png", "image/webp"],
          maximumSizeInBytes: MAX_BYTES,
          addRandomSuffix: true,
        };
      },
      onUploadCompleted: async () => {},
    });
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "rejected" }, { status: 400 });
  }
}
