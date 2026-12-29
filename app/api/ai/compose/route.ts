import { generateText } from "ai";
import { AI_MODEL, NOTATION_RULES, extractJson } from "@/lib/ai-json";
import { INSTRUMENTS, PACKS } from "@/lib/music/catalog";

export const maxDuration = 120;

interface Body {
  mode?: "lyrics" | "scene";
  text?: string;
  pack?: string;
  key?: string;
  timeSig?: string;
  bpm?: number;
  dance?: string;
  vocal?: boolean;
}

export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) as Body | null;
  const text = typeof b?.text === "string" ? b.text.slice(0, 4000) : "";
  if (!b || !text.trim() || (b.mode !== "lyrics" && b.mode !== "scene")) {
    return Response.json({ error: "bad request" }, { status: 400 });
  }
  const pack = PACKS.find((p) => p.id === b.pack) ?? PACKS[2];
  const names = INSTRUMENTS.filter(pack.filter)
    .filter((i) => i.voice !== "perc")
    .map((i) => i.id)
    .join("、");
  const key = ["C", "D", "E", "F", "G", "A", "B"].includes(b.key ?? "") ? b.key : "C";
  const timeSig = /^\d{1,2}\/\d{1,2}$/.test(b.timeSig ?? "") ? b.timeSig : "4/4";
  const bpm = Math.min(220, Math.max(50, Number(b.bpm) || 100));
  const wantLyrics = b.mode === "lyrics" || b.vocal !== false;

  const task =
    b.mode === "lyrics"
      ? `使用者提供歌詞，請依歌詞自動完成整首簡譜與編曲：\n${text}`
      : wantLyrics
        ? `使用者提供情境描述與演奏方式，請同時創作歌詞與樂曲，完成一首完整歌曲：\n${text}`
        : `使用者提供情境描述與演奏方式，請創作一首耐聽的多聲部純演奏樂曲（lyrics 留空字串）：\n${text}`;

  const { text: out } = await generateText({
    model: AI_MODEL,
    prompt: `你是專業的簡譜作曲與編曲家。${task}

調性 1=${key}，拍號 ${timeSig}，速度約 ${bpm} BPM${b.dance ? `，舞步節奏 ${b.dance}` : ""}。
可用樂器（只能從中選）：${names}

${NOTATION_RULES}

語言規則：使用者輸入可能是世界上任何一種語言。歌詞一律保留使用者原本的語言與文字，不要翻成中文；情境成曲時，歌詞與歌名使用使用者描述所用的語言。樂器名稱必須從可用清單選取。

結構需包含：前奏(intro)、主歌(A)、導歌(B)、副歌(C)、間奏(inter)、橋段(D)、尾奏(outro)。每段 4~8 小節。
lower 為主旋律線；upper 為對位或副旋律線（可為空字串）。每段可指定 upperInst 與 lowerInst（各 1~3 個樂器）。
歌詞 lyrics：小節以 | 分隔，拍位以空白分隔，無字拍位寫 _，與 lower 的小節數對齊。

只回傳 JSON：
{"title":"歌名","key":"${key}","timeSig":"${timeSig}","bpm":${bpm},
 "sections":[{"id":"intro","lower":"...","upper":"...","lyrics":"","upperInst":["長笛"],"lowerInst":["鋼琴"]}]}
section id 只能是 intro A B C inter D outro。`,
  });
  const json = extractJson(out);
  if (!json) return Response.json({ error: "parse failed" }, { status: 502 });
  return Response.json(json);
}
