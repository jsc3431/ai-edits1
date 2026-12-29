"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, FileAudio, Sparkles, ClipboardPaste, ImageIcon, Mic, Square } from "lucide-react";
import { useSpeechInput } from "./use-speech-input";
import { AiGuideChat, ChatLog, speak, type ChatTurn } from "./ai-guide-chat";
import { EDIT_STEP_HINTS } from "@/lib/music/app-guide";
import { applyEdit, describeProject } from "@/lib/music/describe";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Spinner } from "@/components/ui/spinner";
import { PACKS, DANCES, LANGUAGES, SPEECH_LOCALES } from "@/lib/music/catalog";
import { useI18n } from "@/lib/i18n";
import { applyCompose, applySplit, type ComposeResult, type SplitResult } from "@/lib/music/import";
import { bumpStat } from "@/lib/music/storage";
import { applyScoreText, normalizeJianpuText, scoreTextIssues } from "@/lib/music/notation";
import type { Project } from "@/lib/music/types";
import { cn } from "@/lib/utils";
import { ElapsedTimer, type ScanSession } from "./scan-session";
import { classifyLine, extractScoreLines, formatScoreSheet, looksVertical, reflowVerticalScore } from "@/lib/music/score-layout";
import { PhotoCleaner } from "./photo-cleaner";
import { SheetEditor } from "./sheet-editor";

interface PanelProps {
  project: Project;
  onChange: (p: Project) => void;
  onDone: (msg: string) => void;
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error(String(res.status));
  return (await res.json()) as T;
}

export function PastePanel({ project, onChange, onDone, scan }: PanelProps & { scan: ScanSession }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [target, setTarget] = useState<"lower" | "upper">("lower");
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoUrl, setPhotoUrl] = useState("");
  const [cleaned, setCleaned] = useState<File | null>(null);
  const [fontSize, setFontSize] = useState(15);
  const taRef = useRef<HTMLTextAreaElement>(null);
  const caretRef = useRef<number | null>(null);

  function insertText(s: string) {
    const el = taRef.current;
    const start = el?.selectionStart ?? text.length;
    const end = el?.selectionEnd ?? text.length;
    caretRef.current = start + s.length;
    setText(text.slice(0, start) + s + text.slice(end));
    setLayoutNotes([]);
  }

  function deleteBack() {
    const el = taRef.current;
    const start = el?.selectionStart ?? text.length;
    const end = el?.selectionEnd ?? text.length;
    if (start === end && start === 0) return;
    const from = start === end ? start - 1 : start;
    caretRef.current = from;
    setText(text.slice(0, from) + text.slice(end));
    setLayoutNotes([]);
  }

  useEffect(() => {
    const at = caretRef.current;
    if (at === null) return;
    caretRef.current = null;
    const el = taRef.current;
    if (!el) return;
    el.focus({ preventScroll: true });
    el.setSelectionRange(at, at);
  }, [text]);

  useEffect(() => {
    setCleaned(null);
    if (!photo) {
      setPhotoUrl("");
      return;
    }
    const url = URL.createObjectURL(photo);
    setPhotoUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  async function repair() {
    if (!photo || !text.trim()) return;
    const ok = await scan.pickWithText(cleaned ?? photo, text);
    if (ok) onDone("AI 已對照照片補修並匯入十二軌，請再人工檢查修改");
  }

  const normalized = extractScoreLines(text);
  const issues = text.trim() ? scoreTextIssues(normalized) : [];
  const [layoutNotes, setLayoutNotes] = useState<string[]>([]);

  const [barsPerRow, setBarsPerRow] = useState(4);

  function reflowRows() {
    const r = reflowVerticalScore(text, barsPerRow);
    setText(r.text);
    setLayoutNotes(r.notes);
  }

  function arrangeSheet() {
    const r = looksVertical(text) ? reflowVerticalScore(text, barsPerRow) : formatScoreSheet(text);
    setText(r.text);
    setLayoutNotes(r.notes);
  }
  const textLines = text.split(/\r?\n/).filter((l) => l.trim());
  const kinds = textLines.map(classifyLine);
  const scoreLines = textLines
    .filter((l, i) => kinds[i] === "score" && l.includes("|"))
    .map((l) => normalizeJianpuText(l).split("|").filter((s) => s.trim()).length);
  const otherLineCount = kinds.filter((k) => k === "text" || k === "comment").length;

  async function run() {
    setBusy(true);
    setErr("");
    try {
      const r = await postJson<SplitResult>("/api/ai/split", { text: normalized });
      onChange(applySplit(project, r));
      bumpStat("ai");
      onDone("AI 已分軌並載入各軌");
    } catch {
      setErr("AI 暫時無法判定分軌，已改用基本解析，全部放入下音軌。");
      onChange(applySplit(project, { lower: normalized }));
    } finally {
      setBusy(false);
    }
  }

  function loadDirect() {
    setErr("");
    const next = applyScoreText(project, normalized, target);
    onChange(next);
    onDone(`已直接載入到${target === "upper" ? "上" : "下"}音軌，共 ${next.measures} 小節`);
  }

  return (
    <div className="flex flex-col gap-3">
      <section aria-label="照片加文字對照修補" className="flex flex-col gap-2 rounded-md border border-border p-3">
        <p className="text-sm font-medium">照片加智慧鏡頭文字，由 AI 對照修補</p>
        <ol className="list-decimal pl-5 text-xs leading-relaxed text-muted-foreground">
          <li>選擇簡譜照片，下方會顯示預覽，可放大縮小。</li>
          <li>按「照片處理」，可去背、調光暗、對比、色澤，或反白。</li>
          <li>用 Google 智慧鏡頭辨識同一張譜，複製文字。</li>
          <li>把文字貼在下方「曲譜貯存區」，排成和原稿一樣的行數，一行一行貼。</li>
          <li>貯存區的譜和歌詞都可以直接修改，下方會顯示共幾行、每行幾個小節。</li>
          <li>按「由 AI 對照掃描修補匯入」，內容會放進十二軌，再人工修改編輯。</li>
        </ol>
        <div className="relative inline-flex h-11 items-center justify-center gap-2 overflow-hidden rounded-md border border-input bg-background px-4 text-sm font-medium shadow-xs">
          <ImageIcon className="size-4" aria-hidden="true" />
          {photo ? "更換簡譜照片" : "選擇簡譜照片"}
          <input
            type="file"
            accept="image/*"
            aria-label="選擇簡譜照片"
            className="absolute inset-0 size-full cursor-pointer opacity-0"
            onChange={(e) => {
              const f = e.target.files?.[0] ?? null;
              e.target.value = "";
              if (f) setPhoto(f);
            }}
          />
        </div>
        {photo && photoUrl && <PhotoCleaner key={photoUrl} photo={photo} originalUrl={photoUrl} onChange={setCleaned} />}
      </section>
      <p className="text-sm text-muted-foreground">
        貼上簡譜文字。小節用 | 分隔，一拍之間用空白分隔，同一拍內的多個音用 _ 連接。
      </p>
      <ul className="list-disc pl-5 text-xs text-muted-foreground">
        <li>同一拍多音：3_5_6 或 3_5（附點與底線的分拍）</li>
        <li>高八度加 &apos;，低八度加 ,（例如 1&apos; 、 5,）</li>
        <li>附點寫在音後（5.），延音線寫 -，休止寫 0</li>
        <li>全形數字、全形直線、長橫線、等號 = 會自動換成上面的格式</li>
        <li>同一拍兩個音可以連寫，例如 35 會當成 3_5</li>
        <li>和弦行（C、Am、E7、N.C）按「整理成原譜排列」時會自動去掉，不會留在貯存區</li>
        <li>歌名、調號這類說明載入時自動略過</li>
        <li>智慧鏡頭會漏掉的八度點與底線，請貼上後自己補，或之後用校正掃描對照照片</li>
      </ul>
      <div className="flex flex-col gap-2 max-sm:relative max-sm:left-1/2 max-sm:w-screen max-sm:max-w-none max-sm:-translate-x-1/2">
        <div className="flex items-center gap-2 max-sm:px-2">
          <span className="text-xs text-muted-foreground">字體大小</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9 min-w-9 px-2"
            aria-label="縮小字體"
            disabled={fontSize <= 10}
            onClick={() => setFontSize((n) => Math.max(10, n - 1))}
          >
            A-
          </Button>
          <span className="w-8 text-center text-xs tabular-nums" aria-live="polite">{fontSize}</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9 min-w-9 px-2"
            aria-label="放大字體"
            disabled={fontSize >= 28}
            onClick={() => setFontSize((n) => Math.min(28, n + 1))}
          >
            A+
          </Button>
        </div>
        <div role="toolbar" aria-label="簡譜編輯元素" className="flex flex-wrap gap-1.5 max-sm:px-2">
          {[
            "1", "2", "3", "4", "5", "6", "7", "0",
          ].map((d) => (
            <Button
              key={d}
              type="button"
              variant="outline"
              size="sm"
              className="h-10 min-w-10 px-2 font-mono"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => insertText(d)}
            >
              {d}
            </Button>
          ))}
          {[
            { label: "|", ins: " | ", name: "小節線" },
            { label: "|:", ins: " |: ", name: "反覆開始" },
            { label: ":|", ins: " :| ", name: "反覆結束" },
            { label: "-", ins: " - ", name: "延音線" },
            { label: "_", ins: "_", name: "同拍連接底線" },
            { label: ".", ins: ".", name: "附點" },
            { label: "'", ins: "'", name: "高八度" },
            { label: ",", ins: ",", name: "低八度" },
            { label: "#", ins: "#", name: "升記號" },
            { label: "b", ins: "b", name: "降記號" },
          ].map((s) => (
            <Button
              key={s.name}
              type="button"
              variant="secondary"
              size="sm"
              className="h-10 min-w-10 px-2 font-mono"
              aria-label={s.name}
              title={s.name}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => insertText(s.ins)}
            >
              {s.label}
            </Button>
          ))}
          <Button type="button" variant="outline" size="sm" className="h-10 px-3" onMouseDown={(e) => e.preventDefault()} onClick={() => insertText(" ")}>
            空白
          </Button>
          <Button type="button" variant="outline" size="sm" className="h-10 px-3" onMouseDown={(e) => e.preventDefault()} onClick={() => insertText("\n")}>
            換行
          </Button>
          <Button type="button" variant="outline" size="sm" className="h-10 px-3" onMouseDown={(e) => e.preventDefault()} onClick={deleteBack}>
            刪除
          </Button>
        </div>
        <Textarea
          ref={taRef}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setLayoutNotes([]);
          }}
          rows={14}
          wrap="off"
          spellCheck={false}
          placeholder={"月夜愁\nKey 女：E調  男：G調\n4/4  Slow Soul\n N.C     C         Am\n 3 5 6 |5 - - - | 5 65 1 2 |\n            月色照 在"}
          style={{ fontSize: `${fontSize}px`, lineHeight: 1.9 }}
          className="overflow-x-auto whitespace-pre font-mono [field-sizing:fixed] max-sm:rounded-none max-sm:border-x-0"
          aria-label="曲譜貯存區"
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="bars-per-row" className="text-sm">每行小節數</label>
        <select
          id="bars-per-row"
          value={barsPerRow}
          onChange={(e) => setBarsPerRow(Number(e.target.value))}
          className="h-9 rounded-md border border-input bg-background px-2 text-sm"
        >
          {[2, 3, 4, 5, 6, 8].map((n) => (
            <option key={n} value={n}>{n}</option>
          ))}
        </select>
        <Button type="button" variant="outline" size="sm" onClick={reflowRows} disabled={!text.trim()}>
          直列轉橫列
        </Button>
        <p className="w-full text-xs text-muted-foreground text-pretty">
          智慧鏡頭把譜一個字一行直著貼出來時，先按這個，會由左而右排成一行一行，歌詞接在每行譜下面。
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" size="sm" onClick={arrangeSheet} disabled={!text.trim()}>
          整理成原譜排列
        </Button>
        <p className="text-xs text-muted-foreground text-pretty">
          直列或混雜的貼上內容都能用：會去掉和弦，排成一行譜、下面接歌詞，歌詞對準有聲音的拍。
        </p>
      </div>
      <div className="max-sm:relative max-sm:left-1/2 max-sm:w-screen max-sm:max-w-none max-sm:-translate-x-1/2">
        <SheetEditor
          text={text}
          onChange={(t) => {
            setText(t);
            setLayoutNotes([]);
          }}
        />
      </div>
      {layoutNotes.length > 0 && (
        <ul role="status" className="list-disc rounded-md border border-border p-2 pl-6 text-xs text-muted-foreground">
          {layoutNotes.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      )}
      {textLines.length > 0 && (
        <p role="status" className="text-xs text-muted-foreground text-pretty">
          共 {scoreLines.length} 行譜
          {scoreLines.length > 0 && `（每行小節數：${scoreLines.join("、")}，合計 ${scoreLines.reduce((a, b) => a + b, 0)} 小節）`}
          {otherLineCount > 0 && `，另有 ${otherLineCount} 行歌詞、標題或說明`}
        </p>
      )}
      {issues.length > 0 && (
        <p role="status" className="rounded-md border border-border p-2 text-xs text-muted-foreground">
          以下符號無法辨識，直接載入時會被略過：{issues.join("　")}
        </p>
      )}
      {err && <p role="alert" className="text-sm text-destructive">{err}</p>}
      <div className="flex items-center gap-2">
        <label htmlFor="paste-target" className="text-sm">直接載入到</label>
        <select
          id="paste-target"
          value={target}
          onChange={(e) => setTarget(e.target.value as "lower" | "upper")}
          className="h-9 rounded-md border border-input bg-background px-2 text-sm"
        >
          <option value="lower">下音軌</option>
          <option value="upper">上音軌</option>
        </select>
      </div>
      {scan.err && <p role="alert" className="text-sm text-destructive">{scan.err}</p>}
      <Button onClick={repair} disabled={scan.busy || !photo || !text.trim()}>
        {scan.busy ? <Spinner /> : <Sparkles className="size-4" />}
        {scan.busy ? "AI 對照掃描中，請稍候…" : "由 AI 對照掃描修補匯入"}
      </Button>
      {!photo && text.trim() && <p className="text-xs text-muted-foreground">請先選擇簡譜照片，才能按「由 AI 對照掃描修補匯入」。</p>}
      {scan.busy && <ElapsedTimer />}
      <Button variant="outline" onClick={loadDirect} disabled={!text.trim()}>
        <ClipboardPaste className="size-4" />
        直接載入（不經 AI）
      </Button>
      <Button variant="outline" onClick={run} disabled={busy || !text.trim()}>
        {busy ? <Spinner /> : <Sparkles className="size-4" />}
        AI 判定分軌並載入
      </Button>
    </div>
  );
}

function LiveCamera({ onShot, onClose }: { onShot: (f: File) => void; onClose: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError("這個瀏覽器不允許在 app 內開啟相機，請改按「從相片庫選擇」，或先用手機內建相機拍照再匯入。");
        return;
      }
      try {
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 } }, audio: false });
        } catch {
          stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        }
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        const v = videoRef.current;
        if (v) {
          v.srcObject = stream;
          await v.play().catch(() => undefined);
          setReady(true);
        }
      } catch {
        setError("無法開啟相機，可能尚未允許相機權限。請改按「從相片庫選擇」，或先用手機內建相機拍照再匯入。");
      }
    }
    void start();
    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, []);

  function shoot() {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    const c = document.createElement("canvas");
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    c.getContext("2d")?.drawImage(v, 0, 0);
    c.toBlob(
      (b) => {
        if (!b) return;
        streamRef.current?.getTracks().forEach((t) => t.stop());
        onShot(new File([b], `score-${Date.now()}.jpg`, { type: "image/jpeg" }));
      },
      "image/jpeg",
      0.92,
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {error ? (
        <p role="alert" className="rounded-md border border-destructive/40 p-3 text-sm text-destructive">{error}</p>
      ) : (
        <video ref={videoRef} playsInline muted className="aspect-[3/4] w-full rounded-md bg-muted object-cover" aria-label="相機預覽" />
      )}
      <div className="grid grid-cols-2 gap-2">
        <Button type="button" onClick={shoot} disabled={!ready || !!error}>
          <Camera className="size-4" />
          拍下
        </Button>
        <Button type="button" variant="outline" onClick={onClose}>
          取消
        </Button>
      </div>
    </div>
  );
}

export function ScanPanel({ scan, onDone }: { scan: ScanSession; onDone: () => void }) {
  const [camOpen, setCamOpen] = useState(false);

  async function handle(files: File[]) {
    setCamOpen(false);
    const ok = await scan.pick(files);
    if (ok) onDone();
  }

  const stages = ["影像校正", "逐格辨識", "信心修正", "指定入軌"];
  const activeIdx = scan.stage === "fix" ? 0 : scan.stage === "read" ? 1 : scan.stage === "review" ? 3 : -1;

  return (
    <div className="flex flex-col gap-3">
      <ol className="grid grid-cols-4 gap-1 text-center text-[11px]">
        {stages.map((s, i) => (
          <li key={s} className={cn("rounded-md border px-1 py-1.5", i === activeIdx ? "border-primary bg-primary/15 text-primary" : "border-border text-muted-foreground")}>
            {s}
          </li>
        ))}
      </ol>
      <p className="text-center text-xs text-muted-foreground">上方四個階段是掃描進度，會自動進行，不需要點按。</p>
      {scan.busy ? (
        <div role="status" className="flex h-12 items-center justify-center gap-2 rounded-md border border-border text-sm text-muted-foreground">
          <Spinner />
          {scan.stage === "fix" ? "校正影像中…" : "AI 逐格辨識與複核中，請稍候…"}
          <ElapsedTimer />
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {camOpen && <LiveCamera onShot={(f) => void handle([f])} onClose={() => setCamOpen(false)} />}
          <div className="grid grid-cols-2 gap-2">
            {!camOpen && (
              <Button type="button" className="h-12" onClick={() => setCamOpen(true)}>
                <Camera className="size-4" />
                使用相機拍照
              </Button>
            )}
            <div
              className={cn(
                "relative inline-flex h-12 items-center justify-center gap-2 overflow-hidden rounded-md border border-input bg-background px-4 text-sm font-medium shadow-xs",
                camOpen && "col-span-2",
              )}
            >
              <ImageIcon className="size-4" aria-hidden="true" />
              從相片庫選擇
              <input
                type="file"
                accept="image/*"
                multiple
                aria-label="從相片庫選擇（可一次選 1 到 3 張）"
                className="absolute inset-0 size-full cursor-pointer opacity-0"
                onChange={(e) => {
                  const files = Array.from(e.target.files ?? []).slice(0, 3);
                  e.target.value = "";
                  if (files.length) void handle(files);
                }}
              />
            </div>
          </div>
        </div>
      )}
      {scan.err && <p role="alert" className="text-sm text-destructive">{scan.err}</p>}
      <p className="text-xs leading-relaxed text-muted-foreground">
        相片庫可一次選 1 到 3 張，會同時掃描，並依選取順序接成一首曲子。掃描完成後視窗會自動關閉，照片會放在編輯頁上方的預覽區。「校正掃描」、系統自動檢查與「只重掃此小節」按鈕都在預覽區下方，隨時可用。
      </p>
    </div>
  );
}

export function ListenPanel() {
  const [recording, setRecording] = useState(false);
  const [clipUrl, setClipUrl] = useState("");
  const [clipName, setClipName] = useState("");
  const [err, setErr] = useState("");
  const recorderRef = useRef<MediaRecorder | null>(null);

  function setClip(blob: Blob, name: string) {
    setClipUrl((old) => {
      if (old) URL.revokeObjectURL(old);
      return URL.createObjectURL(blob);
    });
    setClipName(name);
  }

  async function startLive() {
    setErr("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setErr("這個瀏覽器無法使用麥克風，請改用「從錄音檔選擇」。");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks: Blob[] = [];
      const rec = new MediaRecorder(stream);
      rec.ondataavailable = (e) => chunks.push(e.data);
      rec.onstop = () => {
        stream.getTracks().forEach((tr) => tr.stop());
        setClip(new Blob(chunks, { type: rec.mimeType || "audio/webm" }), "現場錄音");
        setRecording(false);
      };
      recorderRef.current = rec;
      rec.start();
      setRecording(true);
    } catch {
      setErr("無法使用麥克風，請在瀏覽器允許麥克風權限，或改用「從錄音檔選擇」。");
    }
  }

  function stopLive() {
    recorderRef.current?.stop();
  }

  return (
    <div className="flex flex-col gap-3">
      <ol className="grid grid-cols-4 gap-1 text-center text-[11px]">
        {["取得聲音", "辨識音高", "整理節拍", "指定入軌"].map((s, i) => (
          <li key={s} className={cn("rounded-md border px-1 py-1.5", i === 0 && clipUrl ? "border-primary bg-primary/15 text-primary" : "border-border text-muted-foreground")}>
            {s}
          </li>
        ))}
      </ol>
      <div className="grid grid-cols-2 gap-2">
        {recording ? (
          <Button type="button" variant="destructive" className="h-12" onClick={stopLive}>
            <Square className="size-4" />
            停止錄音
          </Button>
        ) : (
          <Button type="button" className="h-12" onClick={() => void startLive()}>
            <Mic className="size-4" />
            現場聽錄
          </Button>
        )}
        <div className="relative inline-flex h-12 items-center justify-center gap-2 overflow-hidden rounded-md border border-input bg-background px-4 text-sm font-medium shadow-xs">
          <FileAudio className="size-4" aria-hidden="true" />
          從錄音檔選擇
          <input
            type="file"
            accept="audio/*"
            aria-label="從錄音檔選擇"
            className="absolute inset-0 size-full cursor-pointer opacity-0"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) {
                setErr("");
                setClip(f, f.name);
              }
            }}
          />
        </div>
      </div>
      {recording && (
        <p role="status" className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
          <Spinner />
          錄音中，請哼唱或演奏單一旋律…
        </p>
      )}
      {clipUrl && (
        <div className="flex flex-col gap-1.5 rounded-md border border-border p-2">
          <p className="truncate text-xs text-muted-foreground">{clipName}</p>
          <audio controls src={clipUrl} className="w-full" />
        </div>
      )}
      {err && <p role="alert" className="text-sm text-destructive">{err}</p>}
      <p className="text-xs leading-relaxed text-muted-foreground">
        目前只完成取得聲音的部分。聲音轉成簡譜、整理節拍與自動入軌的功能，之後會陸續完成。建議使用單一旋律，例如哼唱或單一樂器，辨識會比較準。
      </p>
    </div>
  );
}

export function AiPanel({ project, onChange, onDone }: PanelProps) {
  const [mode, setMode] = useState<"lyrics" | "scene" | "edit" | "help">("lyrics");
  const [log, setLog] = useState<ChatTurn[]>([]);
  const [stepIdx, setStepIdx] = useState(0);
  const viaVoice = useRef(false);
  const [text, setText] = useState("");
  const [vocal, setVocal] = useState(true);
  const [pack, setPack] = useState(project.pack || "mix");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const { lang: uiLang } = useI18n();
  const [voiceOverride, setVoiceOverride] = useState("");
  const voiceLang = voiceOverride || SPEECH_LOCALES[uiLang] || uiLang;
  const [autoSend, setAutoSend] = useState(true);

  function handleSpoken(spoken: string) {
    viaVoice.current = true;
    setText((prev) => (mode === "edit" || !prev.trim() ? spoken : `${prev}\n${spoken}`));
    if (mode === "edit" && autoSend && !busy) void run(spoken);
  }
  const speech = useSpeechInput(voiceLang, handleSpoken);

  async function run(override?: string) {
    const input = (override ?? text).trim();
    if (!input) return;
    setBusy(true);
    setErr("");
    const spoken = viaVoice.current;
    viaVoice.current = false;
    const reply = (text: string) => {
      setLog((l) => [...l.slice(-11), { role: "user", text: input.slice(0, 200) }, { role: "assistant", text }]);
      if (spoken) speak(text, voiceLang);
    };
    try {
      if (mode === "edit") {
        const r = await postJson<ComposeResult>("/api/ai/edit", { instruction: input, pack, current: describeProject(project) });
        const next = applyEdit(project, r);
        onChange(next);
        setText("");
        const changes: string[] = [];
        if (next.key !== project.key) changes.push(`調性改成 1=${next.key}`);
        if (next.bpm !== project.bpm) changes.push(`速度改成 ${next.bpm} BPM`);
        const nextStep = Math.min(stepIdx + 1, EDIT_STEP_HINTS.length - 1);
        setStepIdx(nextStep);
        reply(`已依你的話修改${changes.length ? "：" + changes.join("，") : ""}。下一步：${EDIT_STEP_HINTS[nextStep]}`);
        onDone("AI 已依你的指令修改");
        return;
      }
      const dance = DANCES.find((d) => d.id === project.dance)?.id;
      const r = await postJson<ComposeResult>("/api/ai/compose", {
        mode,
        text: input,
        pack,
        key: project.key,
        timeSig: `${project.timeNum}/${project.timeDen}`,
        bpm: project.bpm,
        dance,
        vocal,
      });
      const next = applyCompose({ ...project, pack }, r);
      onChange(next);
      bumpStat("ai", Array.from(new Set(next.spans.lower.flatMap((s) => s.ids))));
      reply("編曲完成了。接下來可以切到「語音修改」說想怎麼調整，或到工具列逐軌微調樂器與節奏。");
      setMode("edit");
      onDone("AI 已完成編曲，可逐軌微調");
    } catch {
      setErr("AI 編曲暫時失敗，請稍後再試。");
      reply("這次沒有成功，請稍等一下再試一次，或把內容縮短一點。");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-1.5">
        <Button variant={mode === "help" ? "default" : "outline"} onClick={() => setMode("help")}>問我怎麼用</Button>
        <Button variant={mode === "lyrics" ? "default" : "outline"} onClick={() => setMode("lyrics")}>歌詞成曲</Button>
        <Button variant={mode === "scene" ? "default" : "outline"} onClick={() => setMode("scene")}>情境成曲</Button>
        <Button variant={mode === "edit" ? "default" : "outline"} onClick={() => setMode("edit")}>語音修改</Button>
      </div>
      {mode === "help" && (
        <AiGuideChat
          voiceLang={voiceLang}
          projectInfo={{ key: project.key, bpm: project.bpm, timeSig: `${project.timeNum}/${project.timeDen}`, pack: project.pack }}
        />
      )}
      {mode !== "help" && (
        <>
      {log.length > 0 && <ChatLog turns={log} busy={busy} />}
      <p className="text-sm text-muted-foreground">
        {mode === "lyrics"
          ? "輸入歌詞，AI 自動完成整首簡譜與編曲，含前奏、主歌、導歌、副歌、間奏、橋段到結尾。"
          : mode === "scene"
            ? "輸入情境描述與演奏方式，AI 同時生成歌詞與樂曲，或生成多聲部純演奏樂曲。"
            : "對 AI 說出想怎麼改，例如「把副歌改成比較快樂的感覺」「主旋律換成二胡」「整首降一個調」。AI 會依你的話修改目前這首歌，插音、配音與過門不會被動到。"}
      </p>
      <Textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={mode === "edit" ? 3 : 6}
        aria-label={mode === "lyrics" ? "歌詞" : mode === "scene" ? "情境描述" : "修改指令"}
        placeholder={mode === "lyrics" ? "貼上歌詞…" : mode === "scene" ? "例如：雨後的江南小鎮，古箏與笛子的輕快合奏" : "按下麥克風開始說話，或直接打字…"}
      />
      <div className="flex flex-col gap-2 rounded-lg border bg-muted/30 p-2.5">
        {speech.supported ? (
          <>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant={speech.listening ? "destructive" : "secondary"}
                className="min-h-11 flex-1"
                onClick={speech.listening ? speech.stop : speech.start}
                disabled={busy}
                aria-pressed={speech.listening}
              >
                {speech.listening ? <Square className="size-4" /> : <Mic className="size-4" />}
                {speech.listening ? "聆聽中，說完請按停止" : "按一下開始說話"}
              </Button>
              <select
                aria-label="語音語言"
                value={voiceLang}
                onChange={(e) => setVoiceOverride(e.target.value)}
                disabled={speech.listening}
                className="h-11 max-w-36 rounded-md border border-input bg-background px-2 text-sm"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={SPEECH_LOCALES[l.code] ?? l.code}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>
            {speech.listening && <p aria-live="polite" className="min-h-5 text-sm text-muted-foreground">{speech.interim || "請說話…"}</p>}
            {mode === "edit" && (
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={autoSend} onChange={(e) => setAutoSend(e.target.checked)} className="size-4 accent-primary" />
                說完自動送出給 AI
              </label>
            )}
            {speech.error === "denied" && <p role="alert" className="text-sm text-destructive">沒有麥克風權限，請在手機設定或瀏覽器的網站設定裡允許使用麥克風。</p>}
            {speech.error === "none" && <p role="alert" className="text-sm text-muted-foreground">沒有聽到聲音，請靠近麥克風再說一次。</p>}
            {speech.error === "other" && <p role="alert" className="text-sm text-destructive">語音辨識暫時無法使用，請改用鍵盤上的麥克風鍵，或直接打字。</p>}
          </>
        ) : (
          <p className="text-sm text-muted-foreground">這個瀏覽器不支援語音辨識。請改用手機鍵盤上的麥克風鍵說話，或直接打字，一樣可以送出。</p>
        )}
      </div>
      {mode === "scene" && (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={vocal} onChange={(e) => setVocal(e.target.checked)} className="size-4 accent-primary" />
          同時生成歌詞（取消則為純演奏）
        </label>
      )}
      <div className="grid grid-cols-2 gap-1.5">
        {PACKS.map((p) => (
          <Button key={p.id} size="sm" variant={pack === p.id ? "default" : "outline"} onClick={() => setPack(p.id)}>
            {p.name}
          </Button>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        以目前設定編曲：1={project.key}　{project.timeNum}/{project.timeDen}　{project.bpm} BPM{project.dance ? `　${project.dance}` : ""}
      </p>
      {err && <p role="alert" className="text-sm text-destructive">{err}</p>}
      <Button onClick={() => void run()} disabled={busy || !text.trim()}>
        {busy ? <Spinner /> : <Sparkles className="size-4" />}
        {busy ? (mode === "edit" ? "AI 修改中，請稍候…" : "AI 編曲中，請稍候…") : mode === "edit" ? "依指令修改這首歌" : "開始自動編曲"}
      </Button>
        </>
      )}
    </div>
  );
}
