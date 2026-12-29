import { generateText } from "ai";
import { AI_MODEL, NOTATION_RULES, extractJson } from "@/lib/ai-json";

export const maxDuration = 60;

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { text?: string } | null;
  const text = typeof body?.text === "string" ? body.text.slice(0, 8000) : "";
  if (!text.trim()) return Response.json({ error: "empty" }, { status: 400 });

  const { text: out } = await generateText({
    model: AI_MODEL,
    prompt: `你是簡譜（數字譜）整理專家。以下是使用者貼上的曲譜文字，可能包含雙聲部（上音軌、下音軌）、歌詞、調號與拍號、反覆記號。請判定分軌並轉換成標準格式。

${NOTATION_RULES}

規則：
- 單聲部時主旋律放 lower，upper 留空字串。
- 雙聲部時，較高音或標示為第一聲部者放 upper，主旋律／低聲部放 lower。
- 歌詞放 lyrics：小節以 | 分隔，拍位以空白分隔，沒有字的拍位寫 _。
- 保留所有反覆、跳房子、D.C.、D.S.、segno、coda 標記，不得遺漏。

只回傳 JSON：{"key":"C","timeSig":"4/4","bpm":100,"upper":"","lower":"","lyrics":""}

使用者曲譜：
${text}`,
  });
  const json = extractJson(out);
  if (!json) return Response.json({ error: "parse failed" }, { status: 502 });
  return Response.json(json);
}
