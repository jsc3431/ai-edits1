import { generateText } from "ai";
import { AI_MODEL, extractJson } from "@/lib/ai-json";
import { LANGUAGES } from "@/lib/music/catalog";

export const maxDuration = 60;

const MAX_ITEMS = 60;
const MAX_LENGTH = 300;

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { lang?: string; texts?: unknown } | null;
  const lang = LANGUAGES.find((l) => l.code === body?.lang);
  if (!lang || !Array.isArray(body?.texts)) {
    return Response.json({ error: "bad request" }, { status: 400 });
  }
  const texts = body.texts as unknown[];
  if (texts.length === 0 || texts.length > MAX_ITEMS || texts.some((t) => typeof t !== "string" || t.length === 0 || t.length > MAX_LENGTH)) {
    return Response.json({ error: "bad request" }, { status: 400 });
  }
  const source = Object.fromEntries((texts as string[]).map((t, i) => [String(i), t]));

  const { text } = await generateText({
    model: AI_MODEL,
    prompt: `Translate the values of this JSON object from Traditional Chinese into ${lang.name} (${lang.code}). Keep keys unchanged. Keep placeholders like {1} {2}, numbers, symbols such as π and ·, and musical terms short and natural for a mobile music app. Return only the JSON object.\n\n${JSON.stringify(source)}`,
  });
  const out = extractJson<Record<string, string>>(text);
  if (!out) return Response.json({ error: "translation failed" }, { status: 502 });
  const result = (texts as string[]).map((t, i) => (typeof out[String(i)] === "string" ? out[String(i)] : t));
  return Response.json({ out: result });
}
