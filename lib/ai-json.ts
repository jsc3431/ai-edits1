export const AI_MODEL = "google/gemini-2.5-flash";

export function extractJson<T = unknown>(text: string): T | null {
  const fenced = /```(?:json)?\s*([\s\S]*?)```/.exec(text);
  const body = fenced ? fenced[1] : text;
  const start = body.indexOf("{");
  const end = body.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    return JSON.parse(body.slice(start, end + 1)) as T;
  } catch {
    return null;
  }
}

export const NOTATION_RULES = `簡譜文字格式（務必遵守）：
- 小節以 | 分隔；每小節內每「拍」以空白分隔，拍數必須等於拍號分子（4/4 即每小節 4 個拍位）。
- 拍內多音以底線連接：1_2 為同一拍兩個八分音，1_2_3 為三連音，1_2_3_4 為四個十六分音（最多 4 個）。
- 音高 1-7，0 為休止；高八度加 '（5'），低八度加 ,（5,），可疊加；附點加 .（5.）；增時線 - 表示延長一拍（獨立一拍位寫 -）。
- 升降還原：#4、b7、n4。
- 反覆與跳轉用小節內標籤：<rs>反覆開始 <re>反覆結束 <v1>第一房 <v2>第二房 <v3>第三房 <v4>第四房 <v1_3>第1~3房 <x3>反覆3次 <dc> <ds> <segno> <tocoda> <coda> <fine>，例如 "<rs> 1 2 3 4 | 5 - - - <re>"。也可使用 |: 與 :|。
範例（4/4）：1 1 5 5 | 6 6 5 - | 4 4 3 3 | 2 2 1 -`;
