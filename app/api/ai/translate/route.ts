import { generateText } from "ai";
import { AI_MODEL, extractJson } from "@/lib/ai-json";
import { LANGUAGES } from "@/lib/music/catalog";

export const maxDuration = 60;

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { lang?: string; dict?: Record<string, unknown> } | null;
  const lang = LANGUAGES.find((l) => l.code === body?.lang);
  if (!lang || !body?.dict || typeof body.dict !== "object") {
    return Response.json({ error: "bad request" }, { status: 400 });
  }
  const entries = Object.entries(body.dict).filter(([, v]) => typeof v === "string" && (v as string).length < 400);
  if (entries.length === 0 || entries.length > 120) return Response.json({ error: "bad request" }, { status: 400 });
  const source = Object.fromEntries(entries);

  const { text } = await generateText({
    model: AI_MODEL,
    prompt: `Translate the values of this JSON object into ${lang.name} (${lang.code}). Keep keys unchanged, keep symbols such as π and ·, keep it concise for mobile UI. Return only the JSON object.\n\n${JSON.stringify(source)}`,
  });
  const out = extractJson<Record<string, string>>(text);
  if (!out) return Response.json({ error: "translation failed" }, { status: 502 });
  const safe: Record<string, string> = {};
  for (const k of Object.keys(source)) if (typeof out[k] === "string") safe[k] = out[k];
  return Response.json(safe);
}
