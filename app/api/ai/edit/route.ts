import { generateText } from "ai";
import { AI_MODEL, NOTATION_RULES, extractJson } from "@/lib/ai-json";
import { INSTRUMENTS, PACKS } from "@/lib/music/catalog";

export const maxDuration = 120;

interface Section {
  id?: unknown;
  lower?: unknown;
  upper?: unknown;
  lyrics?: unknown;
  upperInst?: unknown;
  lowerInst?: unknown;
}
interface Body {
  instruction?: unknown;
  pack?: unknown;
  current?: { title?: unknown; key?: unknown; timeSig?: unknown; bpm?: unknown; sections?: unknown };
}

const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
const strList = (v: unknown) =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, 3).map((x) => x.slice(0, 20)) : [];

export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) as Body | null;
  const instruction = str(b?.instruction, 1000).trim();
  const rawSections = Array.isArray(b?.current?.sections) ? (b!.current!.sections as Section[]).slice(0, 12) : [];
  if (!b || !instruction || rawSections.length === 0) {
    return Response.json({ error: "bad request" }, { status: 400 });
  }

  const sections = rawSections.map((s) => ({
    id: str(s.id, 8),
    lower: str(s.lower, 3000),
    upper: str(s.upper, 3000),
    lyrics: str(s.lyrics, 3000),
    upperInst: strList(s.upperInst),
    lowerInst: strList(s.lowerInst),
  }));
  const key = ["C", "D", "E", "F", "G", "A", "B"].includes(str(b.current?.key, 2)) ? str(b.current?.key, 2) : "C";
  const timeSig = /^\d{1,2}\/\d{1,2}$/.test(str(b.current?.timeSig, 6)) ? str(b.current?.timeSig, 6) : "4/4";
  const bpm = Math.min(220, Math.max(50, Number(b.current?.bpm) || 100));
  const pack = PACKS.find((p) => p.id === b.pack) ?? PACKS[2];
  const names = INSTRUMENTS.filter(pack.filter)
    .filter((i) => i.voice !== "perc")
    .map((i) => i.id)
    .join("、");

  const { text: out } = await generateText({
    model: AI_MODEL,
    prompt: `你是專業的簡譜作曲與編曲家。使用者用語音下了修改指令，請依指令修改下面這首曲子，沒被提到的部分保持原樣。

使用者指令（可能是世界上任何一種語言，也可能夾雜多種語言，並可能有語音辨識錯字，請依語意理解；樂器名稱、調名與速度請對應到下面可用清單與規則）：
${instruction}

目前曲子（調性 1=${key}，拍號 ${timeSig}，速度 ${bpm} BPM）：
${JSON.stringify({ title: str(b.current?.title, 40), sections })}

可用樂器（只能從中選）：${names}

${NOTATION_RULES}

規則：
- 保持原有的段落順序與 id；使用者要求新增或刪除段落時才改動，id 只能是 intro A B C inter D outro 或空字串。
- 每個小節的拍位數必須等於拍號分子；歌詞用 _ 表示無字拍位，小節數與 lower 對齊。
- 使用者要求改調、改速度時，回傳新的 key 與 bpm；要求換樂器時改 upperInst 與 lowerInst。
- 回傳完整的曲子，不是只回傳修改的部分。

只回傳 JSON：
{"title":"歌名","key":"${key}","timeSig":"${timeSig}","bpm":${bpm},"sections":[{"id":"A","lower":"...","upper":"...","lyrics":"","upperInst":[],"lowerInst":[]}]}`,
  });
  const json = extractJson(out);
  if (!json) return Response.json({ error: "parse failed" }, { status: 502 });
  return Response.json(json);
}
