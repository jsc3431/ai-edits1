"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Download, Play, RotateCcw, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { DEFAULT_EDIT, bufferToWav, computePeaks, playBuffer, renderEdit, type EditParams } from "@/lib/music/audio-edit";
import { cn } from "@/lib/utils";

const BARS = 80;

interface Props {
  source: AudioBuffer;
  fileName: string;
  onChange: (render: () => Promise<AudioBuffer>) => void;
}

function Row({ label, value, children }: { label: string; value: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium tabular-nums">{value}</span>
      </div>
      {children}
    </div>
  );
}

export function SoundEditor({ source, fileName, onChange }: Props) {
  const [p, setP] = useState<EditParams>(() => DEFAULT_EDIT(source.duration));
  const [playing, setPlaying] = useState(false);
  const [busy, setBusy] = useState(false);
  const stopRef = useRef<(() => void) | null>(null);
  const peaks = useMemo(() => computePeaks(source, BARS), [source]);

  useEffect(() => {
    setP(DEFAULT_EDIT(source.duration));
  }, [source]);

  useEffect(() => {
    onChange(() => renderEdit(source, p));
  }, [source, p, onChange]);

  useEffect(() => () => stopRef.current?.(), []);

  const set = (patch: Partial<EditParams>) => setP((cur) => ({ ...cur, ...patch }));
  const dur = source.duration;
  const outLen = Math.max(0, (p.end - p.start) / p.speed);

  async function preview() {
    if (playing) {
      stopRef.current?.();
      setPlaying(false);
      return;
    }
    setBusy(true);
    try {
      const out = await renderEdit(source, p);
      stopRef.current = playBuffer(out, () => setPlaying(false));
      setPlaying(true);
    } finally {
      setBusy(false);
    }
  }

  async function exportWav() {
    const out = await renderEdit(source, p);
    const url = URL.createObjectURL(bufferToWav(out));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${fileName || "音效"}.wav`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  return (
    <div className="flex flex-col gap-4">
      <div
        className="flex h-20 items-center gap-px rounded-md border border-border bg-secondary px-1"
        role="img"
        aria-label={`聲音波形，全長 ${dur.toFixed(1)} 秒，目前保留 ${p.start.toFixed(2)} 到 ${p.end.toFixed(2)} 秒`}
      >
        {peaks.map((v, i) => {
          const t = ((i + 0.5) / BARS) * dur;
          const inside = t >= p.start && t <= p.end;
          return (
            <span
              key={i}
              className={cn("flex-1 rounded-full", inside ? "bg-primary" : "bg-muted-foreground/30")}
              style={{ height: `${Math.max(6, v * 100)}%` }}
            />
          );
        })}
      </div>

      <section className="flex flex-col gap-3" aria-label="前後裁剪">
        <h3 className="text-sm font-medium">前後裁剪</h3>
        <Row label="保留範圍（秒）" value={`${p.start.toFixed(2)} 到 ${p.end.toFixed(2)}`}>
          <Slider
            min={0}
            max={Math.max(0.1, dur)}
            step={0.01}
            minStepsBetweenThumbs={5}
            value={[p.start, p.end]}
            onValueChange={(v) => set({ start: v[0] ?? 0, end: v[1] ?? dur })}
            aria-label="裁剪的開始與結束"
          />
        </Row>
        <Row label="淡入淡出（秒）" value={p.fade.toFixed(2)}>
          <Slider min={0} max={1} step={0.01} value={[p.fade]} onValueChange={(v) => set({ fade: v[0] ?? 0 })} aria-label="淡入淡出" />
        </Row>
      </section>

      <section className="flex flex-col gap-3" aria-label="消除雜音">
        <h3 className="text-sm font-medium">消除雜音</h3>
        <Row label="去除嗡嗡低頻（赫茲）" value={p.highpass > 20 ? `${p.highpass}` : "關"}>
          <Slider min={0} max={400} step={10} value={[p.highpass]} onValueChange={(v) => set({ highpass: v[0] ?? 0 })} aria-label="去除低頻" />
        </Row>
        <Row label="底噪壓低（安靜時自動靜音）" value={p.gate > 0 ? `${Math.round(p.gate * 1000)}` : "關"}>
          <Slider min={0} max={0.08} step={0.002} value={[p.gate]} onValueChange={(v) => set({ gate: v[0] ?? 0 })} aria-label="底噪壓低" />
        </Row>
      </section>

      <section className="flex flex-col gap-3" aria-label="音色調整">
        <h3 className="text-sm font-medium">音色調整</h3>
        <Row label="低音（分貝）" value={`${p.bass > 0 ? "+" : ""}${p.bass}`}>
          <Slider min={-12} max={12} step={1} value={[p.bass]} onValueChange={(v) => set({ bass: v[0] ?? 0 })} aria-label="低音" />
        </Row>
        <Row label="高音（分貝）" value={`${p.treble > 0 ? "+" : ""}${p.treble}`}>
          <Slider min={-12} max={12} step={1} value={[p.treble]} onValueChange={(v) => set({ treble: v[0] ?? 0 })} aria-label="高音" />
        </Row>
        <Row label="音量" value={`${Math.round(p.gain * 100)}%`}>
          <Slider min={0.2} max={2} step={0.05} value={[p.gain]} onValueChange={(v) => set({ gain: v[0] ?? 1 })} aria-label="音量" />
        </Row>
        <Row label="快慢與音高（越快音越高）" value={`${p.speed.toFixed(2)} 倍`}>
          <Slider min={0.5} max={2} step={0.05} value={[p.speed]} onValueChange={(v) => set({ speed: v[0] ?? 1 })} aria-label="快慢與音高" />
        </Row>
        <label className="flex items-center justify-between gap-3 text-sm">
          <span>自動調整到合適音量</span>
          <Switch checked={p.normalize} onCheckedChange={(v) => set({ normalize: v })} aria-label="自動調整音量" />
        </label>
      </section>

      <p className="text-xs text-muted-foreground">編輯後長度約 {outLen.toFixed(2)} 秒</p>

      <div className="flex flex-wrap gap-2">
        <Button onClick={() => void preview()} disabled={busy}>
          {playing ? <Square className="size-4" /> : <Play className="size-4" />}
          {playing ? "停止試聽" : "試聽編輯結果"}
        </Button>
        <Button variant="outline" onClick={() => setP(DEFAULT_EDIT(source.duration))}>
          <RotateCcw className="size-4" />
          還原
        </Button>
        <Button variant="outline" onClick={() => void exportWav()}>
          <Download className="size-4" />
          下載
        </Button>
      </div>
    </div>
  );
}
