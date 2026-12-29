"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { mutate } from "swr";
import { Check, Download, Footprints, Link2, Pencil, Play, Repeat1, Save, Square, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { startMetronome, startPlayback, exportAudio, type Playback } from "@/lib/music/audio";
import { saveBlobToDevice, safeFileName } from "@/lib/music/download";
import { SECTIONS } from "@/lib/music/catalog";
import { computeRoute } from "@/lib/music/notation";
import { bumpStat, encodeShare, saveWork } from "@/lib/music/storage";
import type { Project } from "@/lib/music/types";
import { PhotoPreview } from "./photo-preview";
import { ScanReview, useScanSession } from "./scan-session";
import { TopBar } from "./top-bar";
import { TrackGrid, type Selection } from "./track-grid";
import { SelectedCellBar, Toolbar, type ToolId } from "./tools-panel";
import { ZoneStack, type ZoneDef } from "./zone-stack";

type Mode = "manual" | "paste" | "scan" | "listen" | "ai";

const PHOTO_HEIGHT = 200;

export function EditorView({
  initial,
  mode,
  readOnly = false,
  onBack,
}: {
  initial: Project;
  mode: Mode;
  readOnly?: boolean;
  onBack: () => void;
}) {
  const [project, setProjectState] = useState<Project>(initial);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [openTool, setOpenTool] = useState<ToolId | null>(readOnly || mode === "manual" ? null : "import");
  const [cursor, setCursor] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [metro, setMetro] = useState(false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState<"" | "save" | "export">("");
  const [progress, setProgress] = useState("");
  const [ready, setReady] = useState<{ blob: Blob; name: string; ext: "mp3" | "wav" } | null>(null);
  const readyUrl = useMemo(() => (ready ? URL.createObjectURL(ready.blob) : ""), [ready]);
  useEffect(() => () => { if (readyUrl) URL.revokeObjectURL(readyUrl); }, [readyUrl]);
  const playRef = useRef<Playback | null>(null);
  const rafRef = useRef(0);
  const metroStop = useRef<(() => void) | null>(null);

  const [editing, setEditing] = useState(!readOnly);
  const locked = readOnly || !editing;

  const setProject = useCallback(
    (fn: (p: Project) => Project) => {
      if (!locked) setProjectState((p) => fn(p));
    },
    [locked],
  );

  const notify = useCallback((m: string) => {
    setMsg(m);
    window.setTimeout(() => setMsg((cur) => (cur === m ? "" : cur)), 4500);
  }, []);

  const applyScanResult = useCallback(
    (fn: (p: Project) => Project) => {
      if (readOnly) return;
      setProjectState((p) => fn(p));
      setEditing(false);
    },
    [readOnly],
  );

  const scan = useScanSession(applyScanResult, notify);

  const stop = useCallback(() => {
    playRef.current?.stop();
    playRef.current = null;
    cancelAnimationFrame(rafRef.current);
    setPlaying(false);
    setCursor(null);
  }, []);

  useEffect(
    () => () => {
      playRef.current?.stop();
      cancelAnimationFrame(rafRef.current);
      metroStop.current?.();
    },
    [],
  );

  function play(range?: [number, number]) {
    stop();
    let route = computeRoute(project);
    if (range) {
      route = [];
      for (let m = range[0]; m <= range[1]; m++) route.push(m);
    }
    const pb = startPlayback(project, { route });
    playRef.current = pb;
    setPlaying(true);
    document.getElementById("zone-tracks")?.scrollIntoView({ block: "nearest" });
    let last = -1;
    const tick = () => {
      const g = pb.gridPos();
      if (Math.abs(g - last) >= 0.05) {
        last = g;
        setCursor(g);
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    tick();
    void pb.done.then(() => {
      if (playRef.current === pb) stop();
    });
  }

  function playSection() {
    const m = selection
      ? ["measure", "transition", "upperInst", "lowerInst", "rhythm"].includes(selection.track)
        ? selection.idx
        : Math.floor(selection.idx / project.timeNum)
      : 0;
    const starts = Object.keys(project.sections)
      .map(Number)
      .sort((a, b) => a - b);
    const s = [...starts].reverse().find((x) => x <= m) ?? 0;
    const e = (starts.find((x) => x > m) ?? project.measures) - 1;
    play([s, Math.max(s, e)]);
  }

  async function save() {
    setBusy("save");
    try {
      const list = await saveWork(project);
      await mutate("works-index", list, { revalidate: false });
      notify("已儲存到作品清單");
    } catch (e) {
      notify(e instanceof Error ? e.message : "儲存失敗，請稍後再試");
    } finally {
      setBusy("");
    }
  }

  async function share() {
    try {
      const token = await encodeShare(project);
      const url = `${location.origin}${location.pathname}?s=${token}`;
      await navigator.clipboard.writeText(url);
      notify("唯讀分享連結已複製，他人只能聆聽");
    } catch {
      notify("無法複製連結，請稍後再試");
    }
  }

  async function exportMp3() {
  setBusy("export");
  setReady(null);
  setProgress("正在合成音檔…");
  try {
  const { blob, ext } = await exportAudio(project, undefined, (stage, ratio) => {
  setProgress(
  stage === "render"
  ? ratio !== undefined && ratio >= 1
  ? "正在混音，這一步手機會比較久，請不要離開此頁…"
  : `正在準備音符… ${Math.round((ratio ?? 0) * 100)}%`
  : `正在壓縮成 MP3… ${Math.round((ratio ?? 0) * 100)}%`,
  );
  });
  setReady({ blob, name: safeFileName(project.name, ext), ext });
  } catch {
  notify("匯出失敗，請稍後再試，或把曲子縮短後再試");
  } finally {
  setProgress("");
  setBusy("");
  }
  }
  
  async function saveReady() {
  if (!ready) return;
  try {
  const result = await saveBlobToDevice(ready.blob, ready.name);
  if (result === "cancelled") {
  notify("已取消");
  return;
  }
  bumpStat("exports");
  notify(
  result === "shared"
  ? "已交給系統，請在選單裡選「儲存到檔案」並挑資料夾"
  : `已送出下載「${ready.name}」，請到手機的「下載」資料夾找；若沒有，請按「長按連結另存」`,
  );
  } catch {
  notify("無法存到手機，請改按「長按連結另存」");
  }
  }

  function toggleMetro() {
    if (metro) {
      metroStop.current?.();
      metroStop.current = null;
      setMetro(false);
    } else {
      metroStop.current = startMetronome(project.bpm, project.timeNum);
      setMetro(true);
    }
  }

  function jump(m: number) {
    setSelection({ track: "measure", idx: m });
    document.getElementById("zone-tracks")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const controls = (
    <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {playing ? (
            <Button size="sm" onClick={stop}>
              <Square className="size-4" />
              停止
            </Button>
          ) : (
            <Button size="sm" onClick={() => play()}>
              <Play className="size-4" />
              整首播放
            </Button>
          )}
          <Button size="sm" variant="outline" onClick={playSection} disabled={playing}>
            <Repeat1 className="size-4" />
            單段播放
          </Button>
          <Button variant={metro ? "default" : "outline"} size="icon" className="size-8" onClick={toggleMetro} aria-pressed={metro} aria-label="節拍器">
            <Timer className="size-4" />
          </Button>
          <div className="ml-auto flex items-center gap-2">
            {!readOnly &&
              (locked ? (
                <Button size="sm" onClick={() => setEditing(true)}>
                  <Pencil className="size-4" />
                  修改編輯
                </Button>
              ) : (
                <Button
                  size="sm"
                  onClick={() => {
                    setEditing(false);
                    setSelection(null);
                    setOpenTool(null);
                    notify("已確認編輯，目前是唯讀模式，要再改請按「修改編輯」");
                  }}
                >
                  <Check className="size-4" />
                  確認編輯
                </Button>
              ))}
            {!readOnly && (
              <Button size="sm" variant="outline" onClick={save} disabled={busy !== ""}>
                {busy === "save" ? <Spinner /> : <Save className="size-4" />}
                儲存
              </Button>
            )}
            <Button variant="outline" size="icon" className="size-8" onClick={share} aria-label="複製分享連結">
              <Link2 className="size-4" />
            </Button>
            <Button variant="outline" size="sm" onClick={exportMp3} disabled={busy !== ""} aria-label="下載音檔到手機">
              {busy === "export" ? <Spinner /> : <Download className="size-4" />}
              下載
            </Button>
          </div>
        </div>
      </div>
  );

  const zones: ZoneDef[] = [
    {
      id: "photo",
      title: "照片預覽與按鈕",
      defaultHeight: 300,
      body: (
        <div className="flex flex-col gap-2">
          {controls}
          <PhotoPreview src={scan.image} height={PHOTO_HEIGHT} />
        </div>
      ),
    },
    {
      id: "info",
      title: "作品與訊息",
      defaultHeight: 180,
      body: (
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {locked ? (
                <h1 className="min-w-0 flex-1 truncate text-lg font-semibold">{project.name}</h1>
              ) : (
                <Input
                  value={project.name}
                  onChange={(e) => setProject((p) => ({ ...p, name: e.target.value.slice(0, 40) }))}
                  aria-label="作品名稱"
                  className="h-9 min-w-0 flex-1 basis-40 text-base font-semibold"
                />
              )}
              <span className="shrink-0 rounded-md bg-secondary px-2 py-1 font-mono text-xs">
                1={project.key} {project.timeNum}/{project.timeDen} ♩={project.bpm}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 rounded-md border border-border px-3 py-2 text-sm">
              <span className="flex min-w-0 items-center gap-1.5">
                <Footprints className="size-4 shrink-0 text-primary" aria-hidden="true" />
                <span className="truncate">{project.dance ? `舞步節奏：${project.dance}（多層節奏器已帶入第 11 軌）` : "尚未選擇舞步節奏"}</span>
              </span>
              {!locked && (
                <Button size="sm" variant="outline" className="shrink-0" onClick={() => setOpenTool("dance")}>
                  {project.dance ? "更換" : "選舞步"}
                </Button>
              )}
            </div>
  {progress && (
  <p role="status" className="fixed inset-x-3 bottom-4 z-[70] mx-auto flex max-w-md items-center gap-2 rounded-md border border-border bg-card px-3 py-3 text-sm text-foreground shadow-lg">
  <Spinner />
  {progress}
  </p>
  )}
  {ready && (
  <div role="status" className="fixed inset-x-3 bottom-4 z-[70] mx-auto flex max-w-md flex-col gap-2 rounded-md border border-primary/40 bg-card px-3 py-3 text-sm text-foreground shadow-lg">
  <p>
  {ready.ext === "mp3" ? "MP3" : "WAV"} 已準備好：{ready.name}（{(ready.blob.size / 1024 / 1024).toFixed(1)} MB）
  </p>
  <div className="flex flex-wrap items-center gap-2">
  <Button size="sm" onClick={saveReady}>
  存到手機
  </Button>
  <a
  href={readyUrl}
  download={ready.name}
  className="inline-flex h-8 items-center rounded-md border border-border px-3 text-sm"
  >
  長按連結另存
  </a>
  <Button size="sm" variant="ghost" onClick={() => setReady(null)}>
  關閉
  </Button>
  </div>
  </div>
  )}
  {msg && (
  <p role="status" className="fixed inset-x-3 bottom-28 z-[70] mx-auto max-w-md rounded-md border border-primary/40 bg-card px-3 py-2 text-sm text-primary shadow-lg">
                {msg}
              </p>
            )}
            {!readOnly && <ScanReview scan={scan} timeNum={project.timeNum} />}
          </div>
      ),
    },
    {
      id: "tracks",
      title: "十二軌",
      defaultHeight: 380,
      body: <TrackGrid project={project} selection={selection} onSelect={setSelection} cursor={cursor} playing={playing} />,
    },
    ...(locked
      ? []
      : [
          {
            id: "tools",
            title: "修改編輯功能",
            defaultHeight: 380,
            body: (
            <div className="flex flex-col gap-3 pb-4">
              <SelectedCellBar project={project} setProject={setProject} selection={selection} />
              <Toolbar
                project={project}
                setProject={setProject}
                selection={selection}
                select={setSelection}
                importMode={mode}
                openTool={openTool}
                setOpenTool={setOpenTool}
                scan={scan}
                notify={notify}
                onJump={jump}
              />
              <p className="text-center text-xs text-muted-foreground">段落：{SECTIONS.map((s) => s.name).join(" / ")}</p>
            </div>
            ),
          },
        ]),
  ];

  return (
    <div className="flex h-dvh flex-col bg-background">
      <div className="shrink-0">
        <TopBar help="editor" onBack={() => { stop(); metroStop.current?.(); onBack(); }} />
      </div>
      <ZoneStack zones={zones} />
    </div>
  );
}
