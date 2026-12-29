import { generateText } from "ai";
import { AI_MODEL } from "@/lib/ai-json";
import { APP_GUIDE } from "@/lib/music/app-guide";

export const maxDuration = 60;

interface Turn {
  role?: unknown;
  text?: unknown;
}

const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");

export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) as { question?: unknown; history?: unknown; project?: unknown } | null;
  const question = str(b?.question, 600).trim();
  if (!question) return Response.json({ error: "bad request" }, { status: 400 });

  const history = (Array.isArray(b?.history) ? (b!.history as Turn[]) : [])
    .slice(-6)
    .map((t) => `${t.role === "user" ? "使用者" : "助理"}：${str(t.text, 400)}`)
    .join("\n");

  const { text } = await generateText({
    model: AI_MODEL,
    prompt: `你是 Jsc343 AI Edits 的教學助理，用來回答使用者「如何使用這個 app」的問題，並一步一步引導編輯。

回答規則：
- 使用者問題用哪種語言，就用同一種語言回答；中英夾雜時用主要語言。語音辨識可能有錯字，請依語意理解。
- 只根據下面的功能說明回答，沒有的功能不要編造；不確定時直接說這個 app 目前沒有，並提供最接近的做法。
- 回答要短、口語、適合手機閱讀與朗讀：最多 6 句，操作步驟用「第一步、第二步」逐步說明，不要用表格或程式符號。
- 結尾用一句話問使用者下一步想做什麼，或提示下一步可以怎麼說。

${APP_GUIDE}

目前曲子：${JSON.stringify(b?.project ?? {}).slice(0, 400)}

${history ? `先前對話：\n${history}\n` : ""}使用者問題：${question}`,
  });
  return Response.json({ answer: text.trim() });
}
