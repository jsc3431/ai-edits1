"use client";

import { useEffect, useRef, useState } from "react";
import { Play, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { RHYTHMS } from "@/lib/music/catalog";
import { getAudio, playPerc } from "@/lib/music/synth";
import { cn } from "@/lib/utils";
import { TopBar } from "./top-bar";

const PAD_RHYTHMS = RHYTHMS.filter((r) => r.layers.length > 0);

export function RhythmPractice({ onBack }: { onBack: () => void }) {
  const [picked, setPicked] = useState<string[]>(["小鼓", "大鼓"].filter((id) => PAD_RHYTHMS.some((r) => r.id === id)));
  const [bpm, setBpm] = useState(80);
  const [running, setRunning] = useState(false);
  const [beat, setBeat] = useState(0);
  const [score, setScore] = useState({ good: 0, miss: 0 });
  const t0 = useRef(0);
  const timer = useRef<number | null>(null);

  const period = 60000 / bpm;

  function start() {
    const c = getAudio();
    void c.resume();
    t0.current = performance.now() + 400;
    let n = 0;
    setRunning(true);
    timer.current = window.setInterval(() => {
      playPerc(c, c.destination, "click", c.currentTime, n % 4 === 0 ? 1 : 0.6);
      setBeat(n % 4);
      n++;
    }, period);
  }
  function stop() {
    if (timer.current) window.clearInterval(timer.current);
    timer.current = null;
    setRunning(false);
  }
  useEffect(() => () => { if (timer.current) window.clearInterval(timer.current); }, []);

  function tap(id: string) {
    const r = PAD_RHYTHMS.find((x) => x.id === id);
    if (!r) return;
    const c = getAudio();
    playPerc(c, c.destination, r.layers[0].perc, c.currentTime, 1);
    if (!running) return;
    const since = performance.now() - t0.current + period;
    const off = Math.abs(((since % period) + period) % period);
    const dist = Math.min(off, period - off);
    setScore((s) => (dist < 140 ? { ...s, good: s.good + 1 } : { ...s, miss: s.miss + 1 }));
  }

  function toggle(id: string) {
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length >= 5 ? p : [...p, id]));
  }

  const ready = picked.length >= 2 && picked.length <= 5;

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <TopBar help="prhythm" onBack={() => { stop(); onBack(); }} title="節奏器敲打練習" />
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-4 px-4 pb-40 pt-4">
        <section aria-label="選擇節奏器">
          <h2 className="mb-2 text-sm font-medium">選擇 2～5 個節奏器（已選 {picked.length}）</h2>
          <div className="flex max-h-48 flex-wrap gap-1.5 overflow-y-auto">
            {PAD_RHYTHMS.map((r) => (
              <button
                key={r.id}
                type="button"
                aria-pressed={picked.includes(r.id)}
                onClick={() => toggle(r.id)}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-sm",
                  picked.includes(r.id) ? "border-primary bg-primary text-primary-foreground" : "border-border bg-secondary",
                )}
              >
                {r.name}
              </button>
            ))}
          </div>
        </section>

        <label className="flex items-center gap-3 text-sm">
          <span className="w-20 shrink-0">速度 {bpm}</span>
          <Slider min={50} max={140} value={[bpm]} onValueChange={([v]) => { setBpm(v); if (running) stop(); }} aria-label="速度" />
        </label>

        <div className="flex items-center gap-3">
          {running ? (
            <Button onClick={stop}><Square className="size-4" />停止</Button>
          ) : (
            <Button onClick={start} disabled={!ready}><Play className="size-4" />開始（節拍引導）</Button>
          )}
          <div className="flex gap-1.5" aria-hidden="true">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className={cn("size-3 rounded-full", running && beat === i ? "bg-cursor" : "bg-border")} />
            ))}
          </div>
        </div>
        {!ready && <p className="text-sm text-muted-foreground">請至少選擇 2 個節奏器。</p>}

        <div className={cn("grid gap-2", picked.length > 3 ? "grid-cols-3" : "grid-cols-2")}>
          {picked.map((id) => (
            <Button key={id} variant="secondary" className="h-24 text-base" onPointerDown={() => tap(id)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && !e.repeat && tap(id)}>
              {id}
            </Button>
          ))}
        </div>

        <p role="status" className="text-center text-sm text-muted-foreground">
          準拍 {score.good}　偏離 {score.miss}
          {score.good + score.miss >= 8 && (score.good / (score.good + score.miss) >= 0.7 ? "　節奏感很棒" : "　再跟著節拍多練習")}
        </p>
      </main>
    </div>
  );
}
