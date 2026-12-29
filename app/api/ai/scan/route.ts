import { generateText } from "ai";
import { NOTATION_RULES, extractJson } from "@/lib/ai-json";
import { formatBeat, parseTokens } from "@/lib/music/notation";

interface MeasuredNote {
  d?: string | number;
  hi?: number;
  lo?: number;
  bars?: number;
  dot?: number;
  tri?: number;
}
interface MeasureLike {
  beats?: { n: string; c: number }[];
  lyrics?: unknown[];
  src?: string;
}
interface ScanLike {
  timeSig?: string;
  upper?: MeasureLike[];
  lower?: MeasureLike[];
}

// 每小節的拍位數必須等於拍號分子，一拍內最多 4 個音；不符就是分節線左右讀錯，會讓後面整行節拍延誤
function measureProblems(json: ScanLike, num: number): string[] {
  const out: string[] = [];
  for (const [line, label] of [
    ["upper", "上旋律"],
    ["lower", "下旋律"],
  ] as const) {
    (json[line] ?? []).forEach((m, i) => {
      const beats = Array.isArray(m.beats) ? m.beats : [];
      if (beats.length !== num) out.push(`${label}第 ${i + 1} 小節有 ${beats.length} 個拍位，應為 ${num} 個`);
  if (typeof m.src === "string" && m.src.trim() !== "") {
  const joined = beats.map((b) => String(b?.n ?? "")).join(" ");
  const tally = (s: string) => ({
  notes: (s.match(/[0-7]/g) ?? []).length,
  dots: (s.match(/\./g) ?? []).length,
  high: (s.match(/'/g) ?? []).length,
  low: (s.match(/,/g) ?? []).length,
  holds: (s.match(/-/g) ?? []).length,
  });
  const a = tally(m.src);
  const b = tally(joined);
  if (a.notes !== b.notes) out.push(`${label}第 ${i + 1} 小節抄寫有 ${a.notes} 個音，拆拍後有 ${b.notes} 個音，音符被漏掉或多出`);
  else if (a.dots !== b.dots) out.push(`${label}第 ${i + 1} 小節抄寫有 ${a.dots} 個附點，拆拍後有 ${b.dots} 個，附點與右邊的音被誤判`);
  else if (a.high !== b.high || a.low !== b.low) out.push(`${label}第 ${i + 1} 小節高低音點數量與抄寫不一致`);
  else if (a.holds !== b.holds) out.push(`${label}第 ${i + 1} 小節增時線數量與抄寫不一致`);
  }
      beats.forEach((b, bi) => {
        const k = String(b?.n ?? "")
          .split("_")
          .filter((s) => s.trim() !== "").length;
        if (k > 4) out.push(`${label}第 ${i + 1} 小節第 ${bi + 1} 拍有 ${k} 個音，一拍最多 4 個`);
      });
    });
  }
  return out;
}

// 最後防線：拍位不足就補空拍、多出的空拍或休止就去掉，讓每小節長度固定，避免整行往後位移
function normalizeMeasures(json: ScanLike, num: number) {
  for (const line of ["upper", "lower"] as const) {
    for (const m of json[line] ?? []) {
      delete m.src;
      if (!Array.isArray(m.beats)) m.beats = [];
      while (m.beats.length > num) {
        const last = String(m.beats[m.beats.length - 1]?.n ?? "").trim();
        if (last !== "" && last !== "0") break;
        m.beats.pop();
        if (Array.isArray(m.lyrics)) m.lyrics.pop();
      }
      while (m.beats.length < num) {
        m.beats.push({ n: "", c: 0.3 });
        if (Array.isArray(m.lyrics)) m.lyrics.push("");
      }
    }
  }
}

// 以「純計數」結果校正高低音點、附點與分拍；數字對不上時只降低信心，不改動音符。
function mergeMeasured(json: ScanLike, measured: { upper?: MeasuredNote[][][]; lower?: MeasuredNote[][][] }) {
  for (const line of ["upper", "lower"] as const) {
    const rows = json[line] ?? [];
    const meas = measured[line] ?? [];
    rows.forEach((m, mi) => {
      (m.beats ?? []).forEach((beat, bi) => {
        const notes = meas[mi]?.[bi];
        if (!Array.isArray(notes)) return;
        const toks = parseTokens(String(beat.n ?? "").replace(/_/g, " "));
        const pitched = toks.filter((t) => t.kind !== "hold");
        const sample = notes.filter((n) => String(n.d) !== "-");
        if (sample.length !== pitched.length) {
          beat.c = Math.min(beat.c ?? 1, 0.5);
          return;
        }
        let changed = false;
        let si = 0;
        const splittable = toks.length >= 2 && toks.length <= 4 && toks.every((t) => t.kind !== "hold");
        if (splittable) {
          const triplet = sample.some((n) => (n.tri ?? 0) > 0);
          const ws = sample.map((n) => {
            const dotted = (n.dot ?? 0) > 0;
            if (triplet && toks.length === 2) return dotted ? 2 : 1;
            const bars = Math.max(0, Math.min(2, Math.round(n.bars ?? 1)));
            const base = bars === 0 ? 8 : bars === 1 ? 4 : 2;
            return dotted ? base * 1.5 : base;
          });
          if (new Set(ws).size > 1) {
            toks.forEach((t, i) => (t.w = ws[i]));
            changed = true;
          } else {
            toks.forEach((t) => delete t.w);
          }
        }
        for (const t of toks) {
          if (t.kind === "hold") continue;
          const n = sample[si++];
          if (t.kind !== "note" || Number(n.d) !== t.degree) continue;
          const oct = Math.max(-2, Math.min(2, (n.hi ?? 0) - (n.lo ?? 0)));
          const dot = (n.dot ?? 0) > 0;
          if (oct !== t.oct || dot !== t.dot) {
            t.oct = oct;
            t.dot = dot;
            changed = true;
          }
        }
        if (changed) {
          beat.n = formatBeat(toks).replace(/ /g, "_");
          beat.c = Math.min(beat.c ?? 1, 0.65);
        }
      });
    });
  }
}

interface LyricLike {
  upper?: { beats?: { n: string }[]; lyrics?: unknown[] }[];
  lower?: { beats?: { n: string }[]; lyrics?: unknown[] }[];
}

const hasText = (cell: unknown) => (Array.isArray(cell) ? cell.some((x) => String(x ?? "").trim()) : String(cell ?? "").trim() !== "");

// 弱起時模型常把第一個字放在第一拍；歌詞應落在第一個有聲音符的那一拍，只在不會丟字時才右移
function alignFirstLyrics(json: LyricLike) {
  for (const line of ["upper", "lower"] as const) {
    const m = json[line]?.[0];
    if (!m?.beats || !Array.isArray(m.lyrics)) continue;
    const firstNote = m.beats.findIndex((b) => {
      const n = String(b.n ?? "").trim();
      return n !== "" && n !== "0" && n !== "-";
    });
    const firstLyric = m.lyrics.findIndex(hasText);
    if (firstNote <= 0 || firstLyric < 0 || firstLyric >= firstNote) continue;
    const shift = firstNote - firstLyric;
    const tail = m.lyrics.slice(m.lyrics.length - shift);
    if (tail.some(hasText)) continue;
    const empty = Array.isArray(m.lyrics[firstLyric]) ? (m.lyrics[firstLyric] as unknown[]).map(() => "") : "";
    m.lyrics = [...Array.from({ length: shift }, () => empty), ...m.lyrics.slice(0, m.lyrics.length - shift)];
  }
}

export const maxDuration = 300;

const SCAN_MODEL = "google/gemini-2.5-pro";
const FAST_MODEL = "google/gemini-2.5-flash";

interface Body {
  image?: string;
  range?: { from?: number; to?: number };
  previous?: unknown;
  recheck?: boolean;
  hints?: unknown;
  pasted?: string;
  structOnly?: boolean;
  strip?: { index?: number; total?: number; timeSig?: string; key?: string };
}

const READING_GUIDE = `數字簡譜讀譜細則（務必逐項遵守）：
1. 高低音點：點「在數字正上方」是高八度，寫成 5'；點「在數字正下方」是低八度，寫成 5,；兩個點疊加寫成 5'' 或 5,,。判斷時以該點與數字的相對位置為準：點若落在數字與下方減時線（底線）之間或底線下方，是低音點；點若在數字上方，是高音點。不要把音符右側的附點誤當成高低音點，也不要把小節線或歌詞筆畫當成音點。同一小節內請對照相鄰音符的點位一致性再確認。
2. 附點：數字「右側偏下、與數字同高度」的小點是附點，代表延長該音一半時值，寫成 6.（例如譜面上的 "6 ." 必須讀成 6.）。附點不得遺漏。跨拍的附點（例如「5 . 6_」，5 佔 1 又 1/2 拍、6_ 佔 1/2 拍）請寫成第一拍 5，第二拍 "-" 與 6_（即 5 的下一拍是增時 - 加 6，各半拍），不要把附點寫在 5 上又讓 6 跟著擠進同一拍。同一拍內的附點（例如 5_ .6_ _ 為 3/4 與 1/4）才用附點寫法。
3. 增時線：數字右側的橫線 - 每一條延長一拍，每一條獨占一個拍位，寫成 -。
4. 減時線：數字下方的底線，一條表示半拍、兩條表示四分之一拍；同一拍內被同一組底線連住的音寫成 1_2、1_2_3、1_2_3_4。
5. 休止符 0 與升降還原 #、b、n 也要讀出。
6. 小節線是定位依據：先找出所有小節線，再逐小節逐拍讀；每小節的拍位數必須等於拍號分子。
7. 插入音串（過門／裝飾音）：譜面上以較小字體、括號、另一行或虛線標示的小音符串，不屬於主旋律，請獨立放進 insert 陣列，對應所屬小節，格式與主旋律相同。主旋律不可混入這些音。
8. 歌詞定位：歌詞每個字必須放在它在譜面上「正下方對齊」的那一拍位，依水平位置對位，不可整排平移、不可只照順序塞入。一拍內有多個音時，該拍的各字以空白隔開。沒有字的拍位給空字串。
9. 多段歌詞（疊字三層等）：音符下方若有多行歌詞（第 1 段、第 2 段、第 3 段…），每一拍的 lyrics 項目必須是一個陣列，依由上而下順序放各段在該拍的字，例如三段歌詞：["我","無","一"]；各段缺字處給空字串，陣列長度等於歌詞段數。只有一段歌詞時也使用長度 1 的陣列。
10. 反覆與跳轉：||: 為 rs，:|| 為 re，跳房子 1. 為 v1、2. 為 v2、3. 為 v3、4. 為 v4；「1~3.」之類合併房寫 v1_3（1~2 寫 v1_2）；譜上寫明反覆次數（例如 ×3、3 次）時加 x3（x2 到 x9）；另有 dc ds segno tocoda coda fine。放進該小節 codes，不得遺漏或併吞。房的編號只在譜上真的有數字時才標，沒有就不要自行加上。
11. 每一拍給 0~1 的辨識信心 c；看不清楚、點位或附點存疑時給低於 0.7 的分數，並盡力猜測。
12. 底線與雙底線（最容易錯，逐拍數線）：先看這一拍底下的線。沒有底線的單音是一整拍；一條底線連住兩個音，每音半拍，寫 a_b；兩條底線（=）連住四個音，每音四分之一拍，寫 a_b_c_d；一條底線連住三個音是三連音，寫 a_b_c。底線連在同一組音上才算同一拍，線在小節線或拍與拍之間斷開就是新的一拍。一拍之內音符個數只能是 1、2、3、4；若數出別的數字，代表分拍錯了，請重數並降低該拍信心 c。
13. 小節線兩側驗證：每個小節的所有拍（含增時線 - 與休止 0 各占一拍位）合計必須剛好等於拍號分子。小節線左右相鄰的兩個音，要確認它們各自屬於哪一個小節，不可跨小節線併拍；小節線上的 ||: 、:|| 、雙線、1. 2. 括號起訖，以小節線位置為準判定屬於哪一小節。
14. 歌詞層數與反覆次數：先數整首譜的歌詞段數 V（音符下方有幾行歌詞，就是幾段）。主樂曲必須演奏 V 遍，每一遍唱一段歌詞，唱完最後一遍才進尾奏。請在輸出中以 verses 欄位回報 V。標示反覆的 ||: 、:|| 與 1. 2. 3. 跳房子要依實際遍數標示：第三、第四遍若是從主樂曲中間某處接入（例如第三遍從副歌開始），請在該接入小節標 rs，並在其前一遍結束處標 re，確保演奏路線正確；最後一遍反覆的結束拍點（跳到尾奏或 Coda 的小節）要明確標示 tocoda、fine 或 coda。跳房子編號要照譜上的數字標 v1、v2、v3、v4，不可全部標成 v2；每個房從標有該數字的小節開始，到該房的 :|| 或下一個房為止的小節都屬於這一房，只需在該房第一個小節標房號即可。多段歌詞的曲子，若每段結束接同一個間奏，間奏和主曲放在同一個 ||: 與 :|| 之間；若末段改接不同的間奏或尾奏，該部分用房號標示。
15. 樂曲階段：判斷整首曲子的結構，以 stages 欄位回報，依序列出連續的段落 {"kind":"intro|main|inter|outro","from":小節編號,"to":小節編號}（小節編號從 1 起算，涵蓋整份譜、不重疊）。intro 為前奏（歌詞開始前的純器樂），main 為主樂曲（有歌詞或主旋律的段落），inter 為間奏（主樂曲段落之間沒有歌詞的器樂段），outro 為結尾或尾奏。譜上有標示「前奏」「間奏」「尾奏」「結尾」「Coda」字樣時以標示為準，否則依有無歌詞判斷。
16. 先定結構、再讀音符（務必依此順序）：
 (a) 先確定拍號（2/4、3/4、4/4、6/8…），每小節拍位數等於分子。
 (b) 找出第一個音符落在第一小節的第幾拍，回報在 startBeat（從第一拍起音則為 1）。若從第 2、3 拍才起音（弱起），第一小節前面的拍位必須輸出空字串 ""，不得自行補音或補休止符；最後一小節若不滿拍也只照譜面，不要補滿。
 (c) 先數總小節數、總拍數，再回報前奏、主曲、間奏各佔幾小節幾拍，以及間奏起於第幾小節第幾拍、共幾小節幾拍、間奏後返回主曲幾次，寫入 structure。
 (d) 逐小節時，先記下小節線左、右兩側的第一個與最後一個音，再把這兩個音精準放入對應小節；最後才檢查分拍底線、附點與高低音點。`;

const FORMAT = `只回傳 JSON：
{"key":"C","timeSig":"4/4","bpm":100,"verses":3,"startBeat":1,
 "structure":{"totalMeasures":28,"totalBeats":112,"intro":{"measures":4,"beats":16},"main":{"measures":16,"beats":64},"inter":{"startMeasure":21,"startBeat":1,"measures":4,"beats":16,"returns":2}},
 "stages":[{"kind":"intro","from":1,"to":4},{"kind":"main","from":5,"to":20},{"kind":"inter","from":21,"to":24},{"kind":"outro","from":25,"to":28}],
 "upper":[{"beats":[{"n":"1","c":0.9}],"codes":[],"lyrics":[["字"]]}],
 "lower":[{"beats":[{"n":"6.","c":0.8},{"n":"3_5_","c":0.9}],"codes":["rs"],"lyrics":[["我","無","一"],["君"]]}],
 "insert":[{"beats":[{"n":"5_6","c":0.8}],"codes":[],"lyrics":[]}]}
beats 內每項 n 為一拍內容（格式如 1_2 或 5' 或 -），beats 長度等於拍號分子；lyrics 長度與 beats 相同。
若圖中有上下兩條主旋律線，分別輸出 upper 與 lower；只有一條主旋律時輸出在 lower，upper 為空陣列。沒有插入音串時 insert 為空陣列。`;

// 主辨識只專心讀音符；結構（段落、歌詞段數、弱起）交給另一個並行的小任務，避免一次要求太多而讀錯
const GUIDE_PARTS = READING_GUIDE.split("\n14. ");
const MAIN_GUIDE = `${GUIDE_PARTS[0]}
14. 嚴禁憑空補拍：譜面上沒有的休止符 0、空拍、小節都不要自行加入；只有譜面真的有 0 才寫 0。小節數必須與譜面上小節線切出的小節數完全相同，不可多也不可少。若第一小節是弱起（從第 2、3 拍才有音），弱起前的拍位輸出空字串 ""。
15. 每個小節只能有「拍號分子」個拍位：先數小節線之間有幾個數字與增時線 -，把它們依左右位置放入拍位；附點 6. 與其右邊的音是兩個不同的音，右邊那個音不能被吞掉或誤當成附點；底線連住的音共用一拍。
16. 歌詞第一個字必須放在第一個有聲音符所在的拍位，不是固定放第一拍；歌詞在該小節 lyrics 陣列的位置必須與它正下方的音符拍位相同。`;
const STRUCT_GUIDE = `14. ${GUIDE_PARTS[1] ?? ""}`;

const MAIN_FORMAT = `只回傳 JSON：
{"key":"C","timeSig":"4/4","bpm":100,
 "upper":[{"src":"1 - - -","beats":[{"n":"1","c":0.9}],"codes":[],"lyrics":[["字"]]}],
 "lower":[{"src":"6 . 3_5_ - 1'","beats":[{"n":"6.","c":0.8},{"n":"3_5","c":0.9},{"n":"-","c":0.9},{"n":"1'","c":0.9}],"codes":["rs"],"lyrics":[["我","無","一"],["君"],[""],[""]]}],
 "insert":[]}
每個小節先填 src：把這個小節兩條小節線之間「看到什麼就逐字抄什麼」（含 . ' , - _ 與休止 0），抄完再依 src 拆成 beats，beats 必須與 src 完全一致，不可增減音符。
beats 內每項 n 為一拍內容（格式如 1_2 或 5' 或 -），beats 長度等於拍號分子；lyrics 長度與 beats 相同。
若圖中有上下兩條主旋律線，分別輸出 upper 與 lower；只有一條主旋律時輸出在 lower，upper 為空陣列。沒有插入音串時 insert 為空陣列。`;

const STRUCT_PROMPT = `你是簡譜結構分析員。請只看這張簡譜圖的整體結構，不要讀旋律。

${STRUCT_GUIDE}

同時回報整首的調 key（如 C、G、1=D 寫成 D）、拍號 timeSig（如 4/4）與速度 bpm（看不到就填 100）。

只回傳 JSON：
{"key":"C","timeSig":"4/4","bpm":100,"verses":3,"startBeat":1,
 "structure":{"totalMeasures":28,"totalBeats":112,"intro":{"measures":4,"beats":16},"main":{"measures":16,"beats":64},"inter":{"startMeasure":21,"startBeat":1,"measures":4,"beats":16,"returns":2}},
 "stages":[{"kind":"intro","from":1,"to":4},{"kind":"main","from":5,"to":20},{"kind":"inter","from":21,"to":24},{"kind":"outro","from":25,"to":28}]}`;

function clip(v: unknown, max = 120): string {
  return typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "";
}

function posNumber(x: unknown): number {
  const n = Math.floor(Number(typeof x === "string" ? x.trim() : x));
  return Number.isFinite(n) && n >= 1 && n <= 9999 ? n : 0;
}

function posText(v: unknown): string {
  if (!v || typeof v !== "object") return "";
  const p = v as Record<string, unknown>;
  const m = posNumber(p.m);
  const b = posNumber(p.b);
  const n = posNumber(p.n);
  return `${m ? `第 ${m} 小節` : ""}${b ? `第 ${b} 拍` : ""}${n ? `第 ${n} 音` : ""}`;
}

function rangeText(v: unknown): string {
  if (!v || typeof v !== "object") return "";
  const r = v as Record<string, unknown>;
  const from = posText(r.from);
  const to = posText(r.to);
  if (!from && !to) return "";
  return `${from || "（起點未填）"}～${to || "（終點未填）"}`;
}

function buildHintText(raw: unknown): string {
  if (!raw || typeof raw !== "object") return "";
  const h = raw as Record<string, unknown>;
  const lines: string[] = [];

  const order: string[] = [];
  const names: Record<string, string> = { intro: "前奏", main: "主樂", inter: "間奏", outro: "結尾" };
  const counts: Record<string, number> = {};
  const stages = Array.isArray(h.stages) ? h.stages.slice(0, 30) : [];
  for (const raw of stages) {
    const s = raw as { kind?: unknown; range?: unknown; jumps?: unknown } | null;
    if (!s || typeof s !== "object" || typeof s.kind !== "string" || !Object.prototype.hasOwnProperty.call(names, s.kind)) continue;
    counts[s.kind] = (counts[s.kind] ?? 0) + 1;
    const label = s.kind === "main" || s.kind === "inter" ? `${names[s.kind]}${counts[s.kind]}` : names[s.kind];
    const range = rangeText(s.range);
    order.push(range ? `${label}：${range}` : `${label}（範圍未填）`);
    const jumps = Array.isArray(s.jumps) ? s.jumps.slice(0, 8) : [];
    for (const j of jumps) {
      const t = rangeText(j);
      if (t) order.push(`${label}的跳轉：${t}`);
    }
  }
  if (order.length) lines.push(`【段落與演奏順序（玩家確認，請以此為準，依序對照譜上的反覆與跳房子記號標出來；「跳轉」是該段演奏完後接著演奏的範圍）】${order.join("；")}。`);

  const checks: [string, string, string][] = [
    ["octave", "高低八度位置", "數字上方的點是高八度，下方的點是低八度，逐音確認點在數字的上方還是下方，不要和附點混淆。"],
    ["dot", "附點右邊音符的分拍", "附點右邊緊接的音符是獨立的音，要確認它分到的拍數（例如 5_ .6_ 為 3/4 與 1/4），不可吞掉或併進前一個音。"],
    ["beam", "底線與雙底線的分拍", "一條底線每音半拍、兩條底線每音四分之一拍，線連在同一組才算同一拍，線斷開就是新的一拍。"],
    ["bar", "小節線左右的音符", "小節線左側最後一個音與右側第一個音要放進各自的小節，不可跨線併拍。"],
  ];
  for (const [key, label, rule] of checks) {
    const part = h[key] as { on?: unknown; note?: unknown } | undefined;
    if (!part || typeof part !== "object" || part.on !== true) continue;
    const note = clip(part.note, 200);
    lines.push(`【特別留意：${label}】${rule}${note ? `玩家補充：${note}` : ""}`);
  }
  return lines.join("\n");
}

function buildPrompt(body: Body): string {
  const from = Number(body.range?.from);
  const to = Number(body.range?.to);
  const hasRange = Number.isInteger(from) && Number.isInteger(to) && from >= 1 && to >= from && to - from < 40;
  const prev = body.previous ? JSON.stringify(body.previous).slice(0, 60000) : "";

  const strip = body.strip;
  let task: string;
  if (strip) {
    const hint = [strip.timeSig ? `拍號 ${strip.timeSig}` : "", strip.key ? `調 ${strip.key}` : ""].filter(Boolean).join("、");
    task = `這張圖是整份譜由上而下第 ${Number(strip.index) + 1} 行（共 ${strip.total} 行），已裁切並放大。只讀「圖片正中間」這一行的音符與它正下方的歌詞，輸出這一行的所有小節，由左至右。圖片上下邊緣若露出其他行的一小部分，一律忽略。${hint ? `整首譜的${hint}（僅供參考，以圖上標示為準）。` : ""}這一行如果沒有任何簡譜音符（例如只是標題、作者或空白），upper、lower、insert 都輸出空陣列。小節數必須等於這一行小節線切出的小節數，行首若延續上一行就從該行第一個小節開始讀；第一行以外不要加弱起空拍。逐小節逐拍讀，不要憑空補拍。`;
  } else if (hasRange) {
    task = `這是局部重新辨識：只辨識並輸出第 ${from} 到第 ${to} 小節（小節編號從整份譜的第一個小節線之後算起為第 1 小節，依閱讀順序由左至右、由上而下計數）。輸出的 upper / lower / insert 陣列各只包含這 ${to - from + 1} 個小節，順序與編號一致，不要輸出其他小節。請特別仔細確認高低音點、附點、歌詞對位。${prev ? `\n以下是先前（可能有誤）的整體辨識結果，僅供對照小節編號與拍號使用：${prev}` : ""}`;
  } else if (body.recheck && prev) {
    task = `這是校正掃描：以下是先前的辨識結果，已知可能存在錯誤（特別是高低音點上下判斷、附點遺漏、插入音串、歌詞對位與多段歌詞）。請重新對照圖片，逐小節逐拍檢查並修正，輸出完整更正後的整份結果。${buildHintText(body.hints) ? `\n玩家填入的提醒事項如下，請逐項對照圖片處理：\n${buildHintText(body.hints)}\n` : ""}先前結果：${prev}`;
  } else if (typeof body.pasted === "string" && body.pasted.trim()) {
    const pasted = body.pasted.replace(/[ \t]+/g, " ").trim().slice(0, 8000);
    task = `這是「文字加照片」對照修補：玩家用 Google 智慧鏡頭從這張譜辨識出下面這份文字。文字裡的數字順序、小節數大致可靠，但智慧鏡頭看不到或會弄丟：底線（分拍）、附點、高低八度點、增時線 -、休止 0、反覆記號、歌詞對位。請以「圖片」為準，逐小節對照文字：數字與順序採用文字作底稿，缺少的底線、附點、八度點、增時線與反覆記號請依圖片補回；文字與圖片不一致時以圖片為準，並把該拍信心 c 降到 0.7 以下。輸出完整整份曲譜，小節數必須與圖片上的小節線切出的小節數相同。\n智慧鏡頭文字裡會同時混有簡譜數字和歌詞，請這樣分開：(1) 文字中的中文字、台語字、拼音或注音一律當歌詞，不是音符；只有 0-7、休止 0、延音 - 才是音符。(2) 歌詞不要照文字裡出現的先後順序塞入，必須回到圖片，看每個字在譜面上「正下方對齊」的是哪一個音符，放進那一拍的 lyrics。(3) 一個字對一個音；一個字拉長佔好幾拍時，只放在第一個音，後面的拍給空字串。(4) 音符下方有多行歌詞就是多段歌詞，依由上而下放進同一拍的陣列。(5) 歌詞第一個字放在第一個有聲音符的拍位，弱起小節不要硬放第一拍。(6) 文字裡的數字若夾雜了歌詞字，只取數字當音符底稿，歌詞字另外處理。(7) 圖片上看不清楚、無法確定對位的歌詞，寧可留空，也不要憑順序猜。\n【智慧鏡頭文字】\n${pasted}`;
  } else {
    task = "請逐小節、逐拍讀出這張已校正的曲譜圖片，輸出整份曲譜。";
  }

  return `你是簡譜（數字譜）光學辨識專家。${task}

${NOTATION_RULES}

${MAIN_GUIDE}

${MAIN_FORMAT}`;
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as Body | null;
  const image = body?.image;
  if (!body || typeof image !== "string" || !/^data:image\/(png|jpe?g|webp);base64,/.test(image) || image.length > 8_000_000) {
    return Response.json({ error: "bad image" }, { status: 400 });
  }

  if (body.structOnly) {
    try {
      const { text } = await generateText({
        model: FAST_MODEL,
        abortSignal: AbortSignal.timeout(90_000),
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: STRUCT_PROMPT },
              { type: "image", image },
            ],
          },
        ],
      });
      const s = extractJson(text);
      return s ? Response.json(s) : Response.json({ error: "scan failed" }, { status: 502 });
    } catch {
      return Response.json({ error: "scan failed" }, { status: 502 });
    }
  }

  const started = Date.now();
  // 整體預算 255 秒（函式上限 300 秒），後段複核依剩餘時間自動縮短，逾時就沿用前一階段結果
  const budget = (ms: number) => Math.min(ms, Math.max(3_000, 255_000 - (Date.now() - started)));
  const prompt = buildPrompt(body);
  const read = async (model: string, ms: number, promptText = prompt) => {
    const { text } = await generateText({
      model,
      abortSignal: AbortSignal.timeout(budget(ms)),
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: promptText },
            { type: "image", image },
          ],
        },
      ],
    });
    return extractJson(text);
  };

  const isPartial = !!body.range || !!body.recheck || !!body.strip;
  const structurePromise: Promise<Record<string, unknown> | null> = isPartial
    ? Promise.resolve(null)
    : (async () => {
        try {
          const { text } = await generateText({
            model: FAST_MODEL,
            abortSignal: AbortSignal.timeout(70_000),
            messages: [
              {
                role: "user",
                content: [
                  { type: "text", text: STRUCT_PROMPT },
                  { type: "image", image },
                ],
              },
            ],
          });
          return extractJson(text) as Record<string, unknown> | null;
        } catch {
          return null;
        }
      })();

  let json: ReturnType<typeof extractJson> = null;
  try {
    json = await read(SCAN_MODEL, 180_000);
  } catch {
    json = null;
  }
  // 高精度模型很快就失敗、且剩餘時間還夠時，才退而使用快速模型
  if (!json && 255_000 - (Date.now() - started) > 70_000) {
    try {
      json = await read(FAST_MODEL, 80_000);
    } catch {
      json = null;
    }
  }
  if (!json) return Response.json({ error: "scan failed" }, { status: 502 });

  const num = Number(String(body.strip?.timeSig ?? (json as ScanLike).timeSig ?? "").split("/")[0]);
  if (Number.isInteger(num) && num >= 1 && num <= 12) {
    const problems = measureProblems(json as ScanLike, num);
    if (problems.length && 255_000 - (Date.now() - started) > 100_000) {
      try {
        const prev = JSON.stringify({ upper: (json as ScanLike).upper, lower: (json as ScanLike).lower }).slice(0, 30000);
        const fixed = await read(
          SCAN_MODEL,
          90_000,
          `${prompt}\n\n上一次辨識有以下結構錯誤，代表小節線左右的音讀錯或漏讀。請重新對照圖片，逐小節先抄 src、再數拍位，修正後輸出完整結果：\n${problems.slice(0, 12).join("\n")}\n上一次的結果（含錯誤，僅供參考）：${prev}`,
        );
        if (fixed && measureProblems(fixed as ScanLike, num).length < problems.length) json = fixed;
      } catch {
        // 重讀失敗就沿用第一次結果，並在下面補齊拍位
      }
    }
    normalizeMeasures(json as ScanLike, num);
  }

  const structure = await structurePromise;
  const out = json as Record<string, unknown>;
  if (structure) {
    for (const key of ["verses", "startBeat", "structure", "stages"]) {
      if (structure[key] !== undefined && out[key] === undefined) out[key] = structure[key];
    }
  }

  if (!body.strip || Number(body.strip.index) === 0) alignFirstLyrics(json as LyricLike);

  try {
    const count = await generateText({
      model: SCAN_MODEL,
      abortSignal: AbortSignal.timeout(budget(70_000)),
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: `你是簡譜「逐音符特徵計數」員。請不要讀旋律，只對圖片逐小節、逐拍，為每個音符「量測」下列四項整數（沒有就填 0）：
hi：數字正上方的點數；lo：數字正下方（含在底線之間）的點數；bars：該音符下方的底線條數（0、1 或 2，同一拍連在一起的音共用底線，每個音都要填入它所在的線條數）；dot：數字右側的附點（1 或 0）；tri：該拍是三連音寫法時填 1（一拍分成不等的 2:1，例如 5_.6_ 為 5 佔 2/3、6 佔 1/3），否則填 0。
同一拍內各音的 bars 與 dot 決定它們的時值比例：例如 5_ .6_ _ 是 5（bars 1、dot 1）與 6（bars 2、dot 0），時值 3/4 與 1/4；5_6_ _7_ _ 是 5（bars 1）、6（bars 2）、7（bars 2），時值 1/2、1/4、1/4。請逐音填寫，不要因為「同一拍連在一起」就全部填成同樣的數字。
d 為該音符的數字（0 休止、1~7 音階，增時線填 "-"）。每一拍是一個陣列，內含該拍的所有音符，順序由左至右。拍位數、小節數須與下面的辨識結果完全一致，這是同一份譜。
只回傳 JSON：{"upper":[[[{"d":"5","hi":0,"lo":1,"bars":1,"dot":0}]]],"lower":[...]} 其中最外層是小節、第二層是拍、第三層是音符。

辨識結果（僅供對照小節與拍的數量）：${JSON.stringify({ upper: (json as ScanLike).upper, lower: (json as ScanLike).lower }).slice(0, 50000)}`,
            },
            { type: "image", image },
          ],
        },
      ],
    });
    const measured = extractJson(count.text) as { upper?: MeasuredNote[][][]; lower?: MeasuredNote[][][] } | null;
    if (measured) mergeMeasured(json as ScanLike, measured);
  } catch {
    // 計數失敗時沿用前面結果
  }
  return Response.json(json);
}
