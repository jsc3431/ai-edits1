"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { DANCES, DANCE_RHYTHMS, danceRhythmId, type Rhythm } from "@/lib/music/catalog";
import { DancePicker } from "./dance-picker";
import { DrumArt } from "./drum-art";
import { audioToPerf, getAudio, playPerc, warmAudio } from "@/lib/music/synth";
import { startRhythmLoop } from "@/lib/music/rhythm-loop";
import { cn } from "@/lib/utils";
import { TopBar } from "./top-bar";
import { useI18n } from "@/lib/i18n";

const NO_DANCE = "none";
const HIT_WINDOW_MS = 150;
const CUE_MS = 170;

const KIND_NAME: Record<string, string> = {
  kick: "大鼓", snare: "小鼓", hat: "踩鈸", tom: "嗵鼓", tomlow: "低嗵鼓", drumdeep: "堂鼓",
  wood: "木魚", woodhi: "板鼓", click: "節拍", tick: "節拍", gong: "大鑼", gonghi: "小鑼",
  cymbal: "鈸", clap: "拍手", shaker: "沙鈴", cowbell: "牛鈴", bongo: "邦哥鼓", conga: "康加鼓",
  triangle: "三角鐵", tambo: "鈴鼓", chime: "碰鈴", tabla: "手鼓", ban: "檀板",
};

const KIND_NAME_EN: Record<string, string> = {
  kick: "Bass drum", snare: "Snare", hat: "Hi-hat", tom: "Tom", tomlow: "Low tom", drumdeep: "Deep drum",
  wood: "Wood block", woodhi: "High wood block", click: "Click", tick: "Tick", gong: "Large gong", gonghi: "Small gong",
  cymbal: "Cymbal", clap: "Clap", shaker: "Shaker", cowbell: "Cowbell", bongo: "Bongo", conga: "Conga",
  triangle: "Triangle", tambo: "Tambourine", chime: "Chime", tabla: "Tabla", ban: "Clapper",
};

const HEAVY_ORDER = ["kick", "drumdeep", "tomlow", "gong", "tom", "conga", "bongo", "tabla", "snare"];
const HEAVY_DEFAULTS = ["kick", "snare"];
const LIGHT_DEFAULTS = ["hat", "woodhi", "shaker", "clap", "cowbell", "tambo"];

interface PadSpec {
  kind?: string;
  heavy: boolean;
  className: string;
}

const PAD_SLOTS: { heavy: boolean; className: string }[] = [
  { heavy: false, className: "col-span-2 col-start-3 row-start-1" },
  { heavy: false, className: "col-span-2 col-start-1 row-start-2" },
  { heavy: false, className: "col-span-2 col-start-5 row-start-2" },
  { heavy: true, className: "col-span-2 col-start-2 row-start-3" },
  { heavy: true, className: "col-span-2 col-start-4 row-start-3" },
];

interface PadPos {
  x: number;
  y: number;
  s: number;
}

const DEFAULT_POS: PadPos[] = [
  { x: 50, y: 22, s: 40 },
  { x: 17, y: 46, s: 44 },
  { x: 83, y: 46, s: 44 },
  { x: 34, y: 74, s: 54 },
  { x: 66, y: 74, s: 54 },
];

function assignKinds(rhythm?: Rhythm): string[] {
  const used = new Set<string>();
  const kinds = rhythm ? [...new Set(rhythm.layers.map((l) => l.perc))] : [];
  const heavy = kinds.filter((k) => HEAVY_ORDER.includes(k)).sort((a, b) => HEAVY_ORDER.indexOf(a) - HEAVY_ORDER.indexOf(b)).slice(0, 2);
  for (const d of HEAVY_DEFAULTS) if (heavy.length < 2 && !heavy.includes(d)) heavy.push(d);
  heavy.forEach((k) => used.add(k));
  const light = kinds.filter((k) => !used.has(k)).slice(0, 3);
  light.forEach((k) => used.add(k));
  for (const d of LIGHT_DEFAULTS) if (light.length < 3 && !used.has(d)) { light.push(d); used.add(d); }
  return [light[0], light[1], light[2], heavy[0], heavy[1]];
}

const MAX_KIT = 5;
const KIT_KINDS = Object.keys(KIND_NAME).filter((k) => k !== "click" && k !== "tick");

function arrangeKinds(selected: string[]): (string | undefined)[] {
  const heavy = selected.filter((k) => HEAVY_ORDER.includes(k)).sort((a, b) => HEAVY_ORDER.indexOf(a) - HEAVY_ORDER.indexOf(b));
  const light = selected.filter((k) => !HEAVY_ORDER.includes(k));
  const slots: (string | undefined)[] = [undefined, undefined, undefined, undefined, undefined];
  heavy.slice(0, 2).forEach((k, i) => (slots[3 + i] = k));
  light.slice(0, 3).forEach((k, i) => (slots[i] = k));
  const overflow = [...heavy.slice(2), ...light.slice(3)];
  for (let i = 0; i < slots.length && overflow.length; i++) if (!slots[i]) slots[i] = overflow.shift();
  return slots;
}

export function PercussionPractice({ onBack, initialDanceId }: { onBack: () => void; initialDanceId?: string }) {
  const { t, lang } = useI18n();
  const drumName = (k: string) => (lang === "zh-TW" ? KIND_NAME[k] : KIND_NAME_EN[k]) ?? k;
  const startDance = DANCES.find((d) => d.id === initialDanceId);
  const [danceId, setDanceId] = useState(startDance?.id ?? NO_DANCE);
  const [bpm, setBpm] = useState(startDance?.bpm ?? 100);
  const [playing, setPlaying] = useState(false);
  const [backing, setBacking] = useState(true);
  const [cues, setCues] = useState<boolean[]>([false, false, false, false, false]);
  const [score, setScore] = useState({ good: 0, miss: 0 });
  const [tapOffset, setTapOffset] = useState(0);
  const hits = useRef<number[][]>([[], [], [], [], []]);
  const [layout, setLayout] = useState<"vertical" | "horizontal">("vertical");
  const [portrait, setPortrait] = useState(false);
  const wide = layout === "horizontal";

  useEffect(() => {
    const update = () => setPortrait(window.innerHeight > window.innerWidth);
    update();
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
    };
  }, []);

  const [mode, setMode] = useState<"dance" | "kits">("dance");
  const [selected, setSelected] = useState<string[]>(["kick", "snare", "hat"]);
  const [follow, setFollow] = useState(false);
  const [metro, setMetro] = useState(false);
  const [pos, setPos] = useState<PadPos[]>(DEFAULT_POS);
  const [editing, setEditing] = useState(false);
  const [picked, setPicked] = useState(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; px: number; py: number; x: number; y: number } | null>(null);
  const useDance = mode === "dance" || follow;

  const dance = useDance ? DANCES.find((d) => d.id === danceId) : undefined;
  const rhythm = dance ? DANCE_RHYTHMS.find((r) => r.id === danceRhythmId(dance.id)) : undefined;
  const kinds = useMemo<(string | undefined)[]>(
    () => (mode === "kits" ? arrangeKinds(selected) : assignKinds(rhythm)),
    [mode, selected, rhythm],
  );
  const pads: PadSpec[] = PAD_SLOTS.map((s, i) => ({ ...s, kind: kinds[i] }));

  useEffect(() => {
    getAudio();
    const unlock = () => warmAudio();
    window.addEventListener("pointerdown", unlock, { capture: true, once: true });
    return () => window.removeEventListener("pointerdown", unlock, { capture: true });
  }, []);

  useEffect(() => {
    if (!playing || !rhythm) return;
    const timeouts = new Set<number>();
    const den = dance?.den ?? 4;
    const beatMs = (60000 / bpm) * (4 / den);
    const audio = getAudio();
    const audioStart = audio.currentTime + 0.15;
    const startAt = audioToPerf(audio, audioStart);
    const stopAudio = backing ? startRhythmLoop(rhythm, bpm, den, audioStart) : () => undefined;
    hits.current = [[], [], [], [], []];

    function flash(pad: number) {
      setCues((c) => c.map((v, i) => (i === pad ? true : v)));
      const off = window.setTimeout(() => {
        timeouts.delete(off);
        setCues((c) => c.map((v, i) => (i === pad ? false : v)));
      }, CUE_MS);
      timeouts.add(off);
    }

    function schedule(beat: number) {
      kinds.forEach((kind, pad) => {
        if (!kind) return;
        const layer = rhythm!.layers.find((l) => l.perc === kind);
        if (!layer) return;
        const cells = layer.beats[beat % layer.beats.length];
        for (let i = 0; i < cells.length; i++) {
          if (!"123".includes(cells[i])) continue;
          const at = startAt + beat * beatMs + (i * beatMs) / cells.length;
          const arr = hits.current[pad];
          arr.push(at);
          if (arr.length > 64) arr.splice(0, arr.length - 64);
          const id = window.setTimeout(() => {
            timeouts.delete(id);
            flash(pad);
          }, Math.max(0, at - performance.now()));
          timeouts.add(id);
        }
      });
    }

    let next = 0;
    schedule(next++);
    schedule(next++);
    const interval = window.setInterval(() => schedule(next++), beatMs);

    return () => {
      stopAudio();
      window.clearInterval(interval);
      timeouts.forEach((t) => window.clearTimeout(t));
      setCues([false, false, false, false, false]);
    };
  }, [playing, rhythm, bpm, backing, kinds, dance?.den]);

  useEffect(() => {
    if (mode !== "kits" || follow || !metro) return;
    const c = getAudio();
    void c.resume();
    const id = window.setInterval(() => playPerc(c, c.destination, "click", c.currentTime, 0.6), 60000 / bpm);
    return () => window.clearInterval(id);
  }, [mode, follow, metro, bpm]);

  function switchMode(next: "dance" | "kits") {
    if (next === mode) return;
    setPlaying(false);
    setMetro(false);
    setScore({ good: 0, miss: 0 });
    setMode(next);
  }

  function switchFollow(next: boolean) {
    if (next === follow) return;
    setPlaying(false);
    setMetro(false);
    setScore({ good: 0, miss: 0 });
    setFollow(next);
  }

  function toggleKind(k: string) {
    if (!selected.includes(k) && selected.length < MAX_KIT) {
      const c = getAudio();
      void c.resume();
      playPerc(c, c.destination, k, c.currentTime, 1);
    }
    setSelected((s) => (s.includes(k) ? (s.length > 1 ? s.filter((x) => x !== k) : s) : s.length >= MAX_KIT ? s : [...s, k]));
  }

  function changeDance(id: string) {
    const d = DANCES.find((x) => x.id === id);
    if (!d) {
      setDanceId(NO_DANCE);
      setPlaying(false);
      return;
    }
    if (id === danceId) {
      setPlaying((p) => !p);
      return;
    }
    setDanceId(id);
    setBpm(d.bpm);
    setPlaying(true);
    setScore({ good: 0, miss: 0 });
  }

  function tap(pad: number) {
    const kind = kinds[pad];
    if (!kind) return;
    const c = getAudio();
    void c.resume();
    playPerc(c, c.destination, kind, c.currentTime, 1);
    if (!playing || hits.current[pad].length === 0) return;
    const now = performance.now() - tapOffset;
    const nearest = hits.current[pad].reduce((m, t) => Math.min(m, Math.abs(now - t)), Infinity);
    setScore((s) => (nearest <= HIT_WINDOW_MS ? { ...s, good: s.good + 1 } : { ...s, miss: s.miss + 1 }));
  }

  const total = score.good + score.miss;

  const zh = lang === "zh-TW";

  function movePad(i: number, patch: Partial<PadPos>) {
    setPos((p) => p.map((v, j) => (j === i ? { ...v, ...patch } : v)));
  }

  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

  const stageSection = (
    <section aria-label={t("pPads")} className="flex w-full flex-col gap-2">
      <div
        ref={stageRef}
        className="relative w-full overflow-hidden"
        style={{ height: "64cqh", minHeight: "16rem", containerType: "size" }}
      >
        {pads.map((p, i) => {
          if (!p.kind) return null;
          const q = pos[i];
          const isPicked = editing && picked === i;
          return (
            <button
              key={i}
              type="button"
              aria-label={`${p.heavy ? t("pHeavy") : t("pLight")} ${drumName(p.kind)}`}
              onPointerDown={(e) => {
                e.preventDefault();
                if (!editing) {
                  tap(i);
                  return;
                }
                setPicked(i);
                e.currentTarget.setPointerCapture(e.pointerId);
                drag.current = { id: i, px: e.clientX, py: e.clientY, x: q.x, y: q.y };
              }}
              onPointerMove={(e) => {
                const d = drag.current;
                const box = stageRef.current?.getBoundingClientRect();
                if (!editing || !d || d.id !== i || !box) return;
                const scale = portrait ? { w: box.height, h: box.width } : { w: box.width, h: box.height };
                const dx = portrait ? e.clientY - d.py : e.clientX - d.px;
                const dy = portrait ? -(e.clientX - d.px) : e.clientY - d.py;
                movePad(i, { x: clamp(d.x + (dx / scale.w) * 100, 4, 96), y: clamp(d.y + (dy / scale.h) * 100, 6, 94) });
              }}
              onPointerUp={() => (drag.current = null)}
              onPointerCancel={() => (drag.current = null)}
              onKeyDown={(e) => !editing && (e.key === "Enter" || e.key === " ") && !e.repeat && tap(i)}
              style={{
                left: `${q.x}%`,
                top: `${q.y}%`,
                width: `${q.s * 1.3}cqh`,
                height: `${q.s}cqh`,
                transform: "translate(-50%, -50%)",
                zIndex: isPicked ? 20 : cues[i] ? 10 : 1,
              }}
              className={cn(
                "absolute flex touch-none select-none flex-col items-center justify-center gap-0.5 rounded-xl text-center transition-[background-color,box-shadow] active:brightness-90",
                cues[i] ? "bg-cursor/30 ring-4 ring-cursor/60" : "bg-transparent",
                isPicked && "ring-2 ring-primary",
                editing && "cursor-move",
              )}
            >
              <DrumArt
                kind={p.kind}
                className={cn("pointer-events-none min-h-0 w-full flex-1 transition-transform", cues[i] && "scale-110 drop-shadow-lg")}
              />
              <span className="pointer-events-none block text-sm font-semibold leading-tight">{drumName(p.kind)}</span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2 px-2">
        <Button size="sm" variant={editing ? "default" : "outline"} aria-pressed={editing} onClick={() => setEditing((v) => !v)}>
          {editing ? (zh ? "完成佈置" : "Done") : zh ? "自由佈置樂器" : "Arrange freely"}
        </Button>
        {editing && (
          <>
            <Button size="sm" variant="outline" onClick={() => setPos(DEFAULT_POS)}>
              {zh ? "還原位置" : "Reset"}
            </Button>
            <label className="flex min-w-48 flex-1 items-center gap-2 text-sm">
              <span className="shrink-0">{zh ? `大小 ${pos[picked].s}` : `Size ${pos[picked].s}`}</span>
              <Slider
                min={20}
                max={90}
                value={[pos[picked].s]}
                onValueChange={([v]) => movePad(picked, { s: v })}
                aria-label={zh ? "選取樂器的大小" : "Selected instrument size"}
              />
            </label>
            <p className="w-full text-xs text-muted-foreground">
              {zh ? "用手指按住樂器拖到想要的位置，點一個樂器後可調整它的大小。樂器可以互相重疊、跨區擺放。" : "Drag an instrument anywhere and pick one to resize it. They may overlap and cross freely."}
            </p>
          </>
        )}
      </div>
    </section>
  );

  const padsSection = (
    <section aria-label={t("pPads")} className={cn("grid grid-cols-6 gap-x-2 gap-y-3", wide ? "w-full" : "pt-2")}>
      {pads.map((p, i) => p.kind ? (
        <button
          key={i}
          type="button"
          aria-label={`${p.heavy ? t("pHeavy") : t("pLight")} ${drumName(p.kind)}`}
          onPointerDown={(e) => {
            e.preventDefault();
            tap(i);
          }}
          onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && !e.repeat && tap(i)}
          style={wide ? { height: p.heavy ? "clamp(8rem, 54cqh, 26rem)" : "clamp(6rem, 40cqh, 20rem)" } : undefined}
          className={cn(
            "flex touch-none select-none flex-col items-center justify-center gap-0.5 px-1 pb-1 pt-1.5 text-center transition-transform",
            wide
              ? "rounded-xl active:scale-95"
              : "rounded-2xl border-b-8 border-foreground/25 active:translate-y-1.5 active:border-b-2",
            !wide && (p.heavy ? "h-36 sm:h-40" : "h-28 sm:h-32"),
            p.className,
            wide
              ? cues[i]
                ? "bg-cursor/30 text-foreground ring-4 ring-cursor/60"
                : "bg-transparent text-foreground"
              : cues[i]
                ? "bg-cursor text-foreground ring-4 ring-cursor/60"
                : "bg-card text-card-foreground",
          )}
        >
          <DrumArt
            kind={p.kind}
            className={cn("min-h-0 w-full flex-1 transition-transform", cues[i] && "scale-110 drop-shadow-lg")}
          />
          <span className={cn("block font-semibold leading-tight", p.heavy ? "text-base" : "text-sm")}>{drumName(p.kind)}</span>
        </button>
      ) : null)}
    </section>
  );

  const frameStyle: React.CSSProperties | undefined = wide
    ? portrait
      ? { position: "fixed", top: 0, left: 0, width: "100dvh", height: "100dvw", transformOrigin: "top left", transform: "translateX(100dvw) rotate(90deg)", containerType: "size" }
      : { position: "fixed", inset: 0, containerType: "size" }
    : undefined;

  return (
    <div className={cn("flex flex-col bg-background", wide ? "z-50 overflow-hidden" : "min-h-dvh")} style={frameStyle}>
      <TopBar help="prhythm" onBack={() => { setPlaying(false); onBack(); }} title={t("pTitle")} />
      <div className={cn(wide && "min-h-0 flex-1 overflow-y-auto overscroll-contain")}>
      {wide && <div className="px-2 pt-2">{stageSection}</div>}
      <main className={cn("mx-auto flex w-full flex-1 flex-col gap-4 px-4 pt-4", wide ? "max-w-none pb-4" : "max-w-xl pb-8")}>
        <div className="flex gap-1.5" role="group" aria-label={zh ? "練習方式" : "Practice type"}>
          <Button size="sm" className="flex-1" variant={mode === "dance" ? "default" : "outline"} aria-pressed={mode === "dance"} onClick={() => switchMode("dance")}>
            {zh ? "舞步節奏練習" : "Dance rhythm"}
          </Button>
          <Button size="sm" className="flex-1" variant={mode === "kits" ? "default" : "outline"} aria-pressed={mode === "kits"} onClick={() => switchMode("kits")}>
            {zh ? "節奏器練習" : "Pick instruments"}
          </Button>
        </div>

        {mode === "kits" && (
          <section aria-label={zh ? "選擇節奏器" : "Choose instruments"} className="flex flex-col gap-3">
            <div className="flex gap-1.5" role="group" aria-label={zh ? "敲打方式" : "Play style"}>
              <Button size="sm" className="flex-1" variant={!follow ? "secondary" : "outline"} aria-pressed={!follow} onClick={() => switchFollow(false)}>
                {zh ? "自行敲打" : "Free play"}
              </Button>
              <Button size="sm" className="flex-1" variant={follow ? "secondary" : "outline"} aria-pressed={follow} onClick={() => switchFollow(true)}>
                {zh ? "跟著舞步敲打" : "Follow a dance"}
              </Button>
            </div>
            <p className="text-sm text-muted-foreground">
              {zh ? `選擇節奏器，最多 ${MAX_KIT} 個（已選 ${selected.length}/${MAX_KIT}）` : `Pick up to ${MAX_KIT} instruments (${selected.length}/${MAX_KIT} selected)`}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {KIT_KINDS.map((k) => {
                const on = selected.includes(k);
                return (
                  <Button key={k} size="sm" variant={on ? "default" : "outline"} aria-pressed={on} disabled={!on && selected.length >= MAX_KIT} onClick={() => toggleKind(k)}>
                    {drumName(k)}
                  </Button>
                );
              })}
            </div>
          </section>
        )}

        <section aria-label={t("danceSection")} className="flex flex-col gap-3">
          {useDance && (
            <div className="flex items-center gap-2">
              <DancePicker value={danceId} noneValue={NO_DANCE} noneLabel={t("pFree")} wide={wide} onChange={changeDance} />
              <Button size="icon" className="shrink-0" variant={playing ? "default" : "secondary"} disabled={!rhythm} aria-label={playing ? t("pPause") : t("pPlay")} onClick={() => setPlaying((p) => !p)}>
                {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
              </Button>
              <Button size="icon" className="shrink-0" variant={backing ? "secondary" : "outline"} aria-pressed={backing} aria-label={backing ? t("pBackingOff") : t("pBackingOn")} onClick={() => setBacking((b) => !b)}>
                {backing ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
              </Button>
            </div>
          )}
          {mode === "kits" && !follow && (
            <Button variant={metro ? "default" : "outline"} aria-pressed={metro} onClick={() => setMetro((m) => !m)}>
              {zh ? "節拍器" : "Metronome"}
            </Button>
          )}
          {dance && <p className="text-sm text-muted-foreground">{t("iBeats").replace("{n}", String(dance.num)).replace("{d}", String(dance.den)).replace("{c}", String(dance.count)).replace("{f}", dance.feel)}</p>}
          <label className="flex items-center gap-3 text-sm">
            <span className="w-20 shrink-0">{t("iSpeed").replace("{bpm}", String(bpm))}</span>
            <Slider min={50} max={180} value={[bpm]} onValueChange={([v]) => setBpm(v)} aria-label={t("iSpeed").replace("{bpm}", String(bpm))} />
  </label>
  <label className="flex items-center gap-3 text-sm">
  <span className="w-20 shrink-0">{(zh ? "敲擊校準 " : "Tap offset ") + tapOffset + "ms"}</span>
  <Slider min={-200} max={400} step={10} value={[tapOffset]} onValueChange={([v]) => setTapOffset(v)} aria-label={zh ? "敲擊校準" : "Tap offset"} />
  </label>
  <p className="text-xs text-muted-foreground">{zh ? "覺得自己總是慢一拍時，把校準往右調，計分就會把你的延遲算進去。" : "If you always feel a beat behind, move this right and scoring will account for your lag."}</p>
  </section>
  
        <div className="flex gap-1.5" role="group" aria-label={zh ? "排列方式" : "Layout"}>
          <Button size="sm" className="flex-1" variant={layout === "vertical" ? "default" : "outline"} aria-pressed={layout === "vertical"} onClick={() => setLayout("vertical")}>
            {zh ? "直式排列" : "Portrait"}
          </Button>
          <Button size="sm" className="flex-1" variant={layout === "horizontal" ? "default" : "outline"} aria-pressed={layout === "horizontal"} onClick={() => setLayout("horizontal")}>
            {zh ? "橫式排列" : "Landscape"}
          </Button>
        </div>

        {!wide && padsSection}

        <p role="status" className="text-center text-sm text-muted-foreground">
          {t("pStats").replace("{g}", String(score.good)).replace("{m}", String(score.miss))}
          {total >= 8 && `　${score.good / total >= 0.7 ? t("pNice") : t("pMore")}`}
        </p>
      </main>
      </div>
    </div>
  );
}
