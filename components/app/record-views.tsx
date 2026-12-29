"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Download, FileAudio, Mic, Play, Plus, RefreshCw, Share2, Square, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { SOUND_CATEGORIES } from "@/lib/music/catalog";
import { audioExt, decodeBlob } from "@/lib/music/audio-edit";
import { getAudio, startPlayback, type Playback } from "@/lib/music/audio";
import { SFX_LIST, listRecordings, playSfx, registerRecording, removeRecording } from "@/lib/music/sfx";
import { WorkPicker } from "./works-view";
import { SoundEditor } from "./sound-editor";
import type { Project } from "@/lib/music/types";
import { cn } from "@/lib/utils";
import { TopBar } from "./top-bar";

interface MicDevice {
  id: string;
  label: string;
}

interface MicOptions {
  deviceId: string;
  noiseSuppression: boolean;
  echoCancellation: boolean;
}

function useRecorder() {
  const [recording, setRecording] = useState(false);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [error, setError] = useState("");
  const [devices, setDevices] = useState<MicDevice[]>([]);
  const rec = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);

  const refreshDevices = useCallback(async () => {
    try {
      const list = await navigator.mediaDevices.enumerateDevices();
      setDevices(
        list
          .filter((d) => d.kind === "audioinput")
          .map((d, i) => ({ id: d.deviceId, label: d.label || `麥克風 ${i + 1}` })),
      );
    } catch {
      setDevices([]);
    }
  }, []);

  useEffect(() => {
    void refreshDevices();
    const md = navigator.mediaDevices;
    md?.addEventListener?.("devicechange", refreshDevices);
    return () => md?.removeEventListener?.("devicechange", refreshDevices);
  }, [refreshDevices]);

  async function start(opts?: Partial<MicOptions>) {
    setError("");
    setBlob(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("這個瀏覽器不支援錄音，請改用較新的手機瀏覽器。");
      return false;
    }
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        audio: {
          deviceId: opts?.deviceId ? { exact: opts.deviceId } : undefined,
          noiseSuppression: opts?.noiseSuppression ?? true,
          echoCancellation: opts?.echoCancellation ?? true,
          autoGainControl: true,
        },
      });
      stream.current = s;
      const r = new MediaRecorder(s);
      const chunks: Blob[] = [];
      r.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      r.onstop = () => {
        setBlob(new Blob(chunks, { type: r.mimeType || "audio/webm" }));
        s.getTracks().forEach((t) => t.stop());
      };
      r.start();
      rec.current = r;
      setRecording(true);
      void refreshDevices();
      return true;
    } catch {
      setError("無法使用麥克風。請在瀏覽器允許麥克風權限；若有插入外接麥克風，請確認它已接好再按「重新偵測」。");
      return false;
    }
  }
  function stop() {
    if (rec.current?.state === "recording") rec.current.stop();
    setRecording(false);
  }
  useEffect(
    () => () => {
      stream.current?.getTracks().forEach((t) => t.stop());
    },
    [],
  );
  return { recording, blob, error, devices, start, stop, refreshDevices, setBlob, setError, reset: () => setBlob(null) };
}

function MicSettings({
  devices,
  opts,
  setOpts,
  onRefresh,
  disabled,
}: {
  devices: MicDevice[];
  opts: MicOptions;
  setOpts: (o: MicOptions) => void;
  onRefresh: () => void;
  disabled: boolean;
}) {
  return (
    <section className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3" aria-label="麥克風設定">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium">麥克風</h3>
        <Button size="sm" variant="ghost" onClick={onRefresh} disabled={disabled}>
          <RefreshCw className="size-3.5" />
          重新偵測
        </Button>
      </div>
      <Select value={opts.deviceId || "default"} onValueChange={(v) => setOpts({ ...opts, deviceId: v === "default" ? "" : v })} disabled={disabled}>
        <SelectTrigger aria-label="選擇麥克風"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="default">手機內建或預設麥克風</SelectItem>
          {devices
            .filter((d) => d.id && d.id !== "default")
            .map((d) => (
              <SelectItem key={d.id} value={d.id}>{d.label}</SelectItem>
            ))}
        </SelectContent>
      </Select>
      <p className="text-xs leading-relaxed text-muted-foreground">
        插入耳機麥克風或外接麥克風後按「重新偵測」，就能在這裡選用。第一次錄音後才會顯示麥克風名稱。
      </p>
      <label className="flex items-center justify-between gap-3 text-sm">
        <span>降低環境雜音</span>
        <Switch checked={opts.noiseSuppression} onCheckedChange={(v) => setOpts({ ...opts, noiseSuppression: v })} disabled={disabled} aria-label="降低環境雜音" />
      </label>
      <label className="flex items-center justify-between gap-3 text-sm">
        <span>消除回音（外放伴奏時建議開）</span>
        <Switch checked={opts.echoCancellation} onCheckedChange={(v) => setOpts({ ...opts, echoCancellation: v })} disabled={disabled} aria-label="消除回音" />
      </label>
    </section>
  );
}

function SavedClip({ blob, baseName, onShareMsg }: { blob: Blob; baseName: string; onShareMsg: (m: string) => void }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const u = URL.createObjectURL(blob);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [blob]);
  const file = `${baseName}.${audioExt(blob.type)}`;

  async function share() {
    const f = new File([blob], file, { type: blob.type });
    try {
      if (navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f], title: baseName });
      else onShareMsg("這個裝置不支援直接分享，請先按「儲存」，再從檔案分享出去。");
    } catch {
      /* cancelled */
    }
  }

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-border bg-card p-3">
      {url && <audio src={url} controls className="w-full" />}
      <div className="flex gap-2">
        <Button variant="outline" asChild>
          <a href={url} download={file}><Download className="size-4" />儲存</a>
        </Button>
        <Button variant="outline" onClick={() => void share()}><Share2 className="size-4" />分享</Button>
      </div>
    </div>
  );
}

function LyricsView({ project, current }: { project: Project; current: number }) {
  const lyrics = project.cells.lyrics ?? {};
  const N = project.timeNum;
  const rows = useMemo(
    () =>
      Array.from({ length: project.measures }, (_, m) =>
        Array.from({ length: N }, (_, b) => ({ i: m * N + b, text: lyrics[m * N + b] ?? "" })),
      ).filter((row) => row.some((c) => c.text)),
    [project.measures, N, lyrics],
  );
  const activeRef = useRef<HTMLLIElement | null>(null);
  const activeRow = Math.floor(current / N);

  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [activeRow]);

  if (!rows.length) {
    return <p className="rounded-lg border border-border bg-card p-3 text-sm text-muted-foreground">此作品沒有歌詞，可直接隨伴奏哼唱。</p>;
  }
  return (
    <ol className="flex max-h-56 flex-col gap-1 overflow-y-auto rounded-lg border border-border bg-card p-3" aria-label="歌詞">
      {rows.map((row) => {
        const isRow = Math.floor(row[0].i / N) === activeRow;
        return (
          <li
            key={row[0].i}
            ref={isRow ? activeRef : undefined}
            className={cn("flex flex-wrap gap-x-1 rounded-md px-2 py-1 text-lg leading-relaxed transition-colors", isRow ? "bg-secondary" : "opacity-60")}
          >
            {row.map((c) => (
              <span key={c.i} className={cn(c.i === current ? "font-semibold text-primary" : c.i < current && isRow ? "text-foreground" : "text-muted-foreground")}>
                {c.text || "\u00A0"}
              </span>
            ))}
          </li>
        );
      })}
    </ol>
  );
}

export function VoiceRecord({
  onBack,
  title = "語音歌聲錄製",
  intro = "選擇一首作品，像唱卡拉OK一樣跟著伴奏唱，並可以錄下來。",
  renderPicker,
}: {
  onBack: () => void;
  title?: string;
  intro?: string;
  renderPicker?: (onPick: (p: Project) => void) => ReactNode;
}) {
  const [project, setProject] = useState<Project | null>(null);
  const [picking, setPicking] = useState(true);
  const r = useRecorder();
  const pb = useRef<Playback | null>(null);
  const [current, setCurrent] = useState(-1);
  const [singing, setSinging] = useState(false);
  const [msg, setMsg] = useState("");
  const [removeMelody, setRemoveMelody] = useState(false);
  const [metronome, setMetronome] = useState(false);
  const [mic, setMic] = useState<MicOptions>({ deviceId: "", noiseSuppression: true, echoCancellation: true });

  useEffect(() => {
    if (!singing) return;
    const timer = window.setInterval(() => {
      const g = pb.current?.gridPos();
      if (typeof g === "number") setCurrent(Math.floor(g));
    }, 100);
    return () => window.clearInterval(timer);
  }, [singing]);

  useEffect(() => () => pb.current?.stop(), []);

  async function begin() {
    if (!project) return;
    setMsg("");
    pb.current?.stop();
    const ok = await r.start(mic);
    if (!ok) return;
    const play = startPlayback(project, { metronome, mute: removeMelody ? ["upper", "annUpper"] : [] });
    pb.current = play;
    setSinging(true);
    void play.done.then(() => {
      if (pb.current === play) end();
    });
  }
  function end() {
    pb.current?.stop();
    pb.current = null;
    setSinging(false);
    setCurrent(-1);
    r.stop();
  }

  if (picking || !project) {
    return (
      <div className="flex min-h-dvh flex-col bg-background">
        <TopBar help="voice" onBack={onBack} title={title} />
        <main className="mx-auto w-full max-w-xl flex-1 px-4 pb-40 pt-4">
          <p className="mb-3 text-sm text-muted-foreground">{intro}</p>
          {renderPicker ? (
            renderPicker((p) => { setProject(p); setPicking(false); })
          ) : (
            <WorkPicker onPick={(p) => { setProject(p); setPicking(false); }} />
          )}
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <TopBar help="voice" onBack={() => { end(); onBack(); }} title={title} />
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-4 px-4 pb-40 pt-4">
        <div>
          <h2 className="text-lg font-semibold text-balance">{project.name}</h2>
          <p className="text-sm text-muted-foreground">開始後約 1 秒伴奏才會出聲，歌詞會跟著節拍亮起。建議戴耳機，避免麥克風收進伴奏。</p>
        </div>

        <LyricsView project={project} current={current} />

        <div className="flex flex-wrap gap-2">
          {singing ? (
            <Button variant="destructive" onClick={end}><Square className="size-4" />停止</Button>
          ) : (
            <Button onClick={() => void begin()}><Mic className="size-4" />開始伴奏並錄製</Button>
          )}
          <Button variant="outline" onClick={() => { end(); setPicking(true); }} disabled={singing}>換一首</Button>
        </div>

        <section className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3" aria-label="卡拉OK選項">
          <label className="flex items-center justify-between gap-3 text-sm">
            <span>消去主旋律，只留伴奏</span>
            <Switch checked={removeMelody} onCheckedChange={setRemoveMelody} disabled={singing} aria-label="消去主旋律" />
          </label>
          <label className="flex items-center justify-between gap-3 text-sm">
            <span>加上節拍器</span>
            <Switch checked={metronome} onCheckedChange={setMetronome} disabled={singing} aria-label="節拍器" />
          </label>
        </section>

        <MicSettings devices={r.devices} opts={mic} setOpts={setMic} onRefresh={() => void r.refreshDevices()} disabled={singing} />

        {r.error && <p role="alert" className="text-sm text-destructive">{r.error}</p>}
        {r.blob && <SavedClip blob={r.blob} baseName={`${project.name || "我的歌聲"}-歌聲`} onShareMsg={setMsg} />}
        {msg && <p role="status" className="text-sm text-muted-foreground">{msg}</p>}
      </main>
    </div>
  );
}

export function FoleyCollect({ onBack }: { onBack: () => void }) {
  const r = useRecorder();
  const [source, setSource] = useState<AudioBuffer | null>(null);
  const [sourceName, setSourceName] = useState("");
  const [name, setName] = useState("");
  const [cat, setCat] = useState(SOUND_CATEGORIES[0]);
  const [newCat, setNewCat] = useState("");
  const [mine, setMine] = useState(listRecordings());
  const [msg, setMsg] = useState("");
  const [saving, setSaving] = useState(false);
  const [mic, setMic] = useState<MicOptions>({ deviceId: "", noiseSuppression: false, echoCancellation: false });
  const renderRef = useRef<(() => Promise<AudioBuffer>) | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const registerRenderer = useCallback((fn: () => Promise<AudioBuffer>) => {
    renderRef.current = fn;
  }, []);

  const categories = useMemo(() => Array.from(new Set([...SOUND_CATEGORIES, ...mine.map((m) => m.cat)])), [mine]);

  useEffect(() => {
    if (!r.blob) return;
    let alive = true;
    decodeBlob(r.blob)
      .then((buf) => {
        if (!alive) return;
        setSource(buf);
        setSourceName("錄音");
      })
      .catch(() => r.setError("這段錄音無法讀取，請再錄一次。"));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [r.blob]);

  async function importFile(file: File | undefined) {
    if (!file) return;
    setMsg("");
    try {
      const buf = await decodeBlob(file);
      setSource(buf);
      const base = file.name.replace(/\.[^.]+$/, "");
      setSourceName(base);
      setName(base.slice(0, 20));
    } catch {
      setMsg("這個檔案無法讀取，請選擇一般的聲音檔，例如 mp3、m4a、wav。");
    }
    if (fileRef.current) fileRef.current.value = "";
  }

  function preview(id: string) {
    const c = getAudio();
    void c.resume();
    playSfx(c, c.destination, id, c.currentTime + 0.02);
  }

  async function add() {
    const finalCat = newCat.trim() || cat;
    if (!renderRef.current || !name.trim()) return;
    setSaving(true);
    try {
      const out = await renderRef.current();
      registerRecording(`rec-${Date.now()}`, name.trim().slice(0, 20), finalCat.slice(0, 8), out);
      setMine(listRecordings());
      setCat(finalCat.slice(0, 8));
      setNewCat("");
      setName("");
      setSource(null);
      r.reset();
      setMsg(`已加入「${finalCat}」收藏，可在插音軌或情境配音中選用。`);
    } catch {
      setMsg("加入失敗，請再試一次。");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <TopBar help="foley" onBack={onBack} title="情境配音蒐集" />
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-5 px-4 pb-40 pt-4">
        <section className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3" aria-label="蒐集新的聲音">
          <h2 className="text-sm font-medium">蒐集新的聲音</h2>
          <p className="text-xs leading-relaxed text-muted-foreground">
            可以用麥克風錄下身邊的聲音，也可以從手機選一個找來的聲音檔，再剪成想要的長度。
          </p>
          <div className="flex flex-wrap gap-2">
            {r.recording ? (
              <Button variant="destructive" onClick={r.stop}><Square className="size-4" />停止錄音</Button>
            ) : (
              <Button onClick={() => void r.start(mic)}><Mic className="size-4" />錄下現場聲音</Button>
            )}
            <Button variant="outline" onClick={() => fileRef.current?.click()} disabled={r.recording}>
              <FileAudio className="size-4" />
              選擇聲音檔
            </Button>
            <input ref={fileRef} type="file" accept="audio/*" className="sr-only" tabIndex={-1} aria-label="選擇聲音檔" onChange={(e) => void importFile(e.target.files?.[0])} />
          </div>
          <MicSettings devices={r.devices} opts={mic} setOpts={setMic} onRefresh={() => void r.refreshDevices()} disabled={r.recording} />
          {r.error && <p role="alert" className="text-sm text-destructive">{r.error}</p>}
        </section>

        {source && (
          <section className="flex flex-col gap-4 rounded-lg border border-border bg-card p-3" aria-label="編輯聲音">
            <h2 className="text-sm font-medium">編輯聲音（原長 {source.duration.toFixed(1)} 秒）</h2>
            <SoundEditor source={source} fileName={name || sourceName} onChange={registerRenderer} />

            <div className="flex flex-col gap-2 border-t border-border pt-3">
              <h3 className="text-sm font-medium">命名並加入分類</h3>
              <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={20} placeholder="為這個聲音命名" aria-label="聲音名稱" />
              <Select value={cat} onValueChange={setCat}>
                <SelectTrigger aria-label="選擇類別"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
              <Input value={newCat} onChange={(e) => setNewCat(e.target.value)} maxLength={8} placeholder="或輸入新的類別名稱（選填）" aria-label="新的類別名稱" />
              <Button onClick={() => void add()} disabled={!name.trim() || saving}>
                <Plus className="size-4" />
                加入收藏
              </Button>
            </div>
          </section>
        )}

        {msg && <p role="status" className="text-sm text-muted-foreground">{msg}</p>}

        {categories.map((c) => {
          const builtIn = SFX_LIST.filter((s) => s.cat === c).map((s) => ({ id: s.id, name: s.name, own: false }));
          const own = mine.filter((m) => m.cat === c).map((m) => ({ id: m.id, name: m.name, own: true }));
          const items = [...builtIn, ...own];
          if (!items.length) return null;
          return (
            <section key={c} aria-label={c}>
              <h2 className="mb-1.5 text-sm font-medium text-primary">{c}</h2>
              <div className="flex flex-wrap gap-1.5">
                {items.map((s) => (
                  <span key={s.id} className="inline-flex items-center">
                    <Button size="sm" variant={s.own ? "default" : "secondary"} onClick={() => preview(s.id)} className={s.own ? "rounded-r-none" : undefined}>
                      <Play className="size-3" />
                      {s.name}
                    </Button>
                    {s.own && (
                      <Button
                        size="icon"
                        variant="outline"
                        className="size-8 rounded-l-none"
                        aria-label={`刪除 ${s.name}`}
                        onClick={() => {
                          removeRecording(s.id);
                          setMine(listRecordings());
                        }}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    )}
                  </span>
                ))}
              </div>
            </section>
          );
        })}
      </main>
    </div>
  );
}
