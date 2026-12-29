"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { SFX_LIST, listRecordings, playSfx } from "@/lib/music/sfx";
import { clone, setCell, getCell } from "@/lib/music/notation";
import type { Project } from "@/lib/music/types";
import { cn } from "@/lib/utils";

const MAX_SCENES = 5;
const AUTO_CATS = ["情境", "自然", "場所", "生活", "風雨"];

interface Sound {
  id: string;
  name: string;
  cat: string;
}

function shuffle<T>(list: T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function placeScenes(p: Project, ids: string[], keepExisting: boolean): { project: Project; placed: number } {
  const N = p.timeNum;
  const M = p.measures;
  if (!ids.length || M <= 0) return { project: p, placed: 0 };

  const sectionStarts = Object.keys(p.sections)
    .map(Number)
    .filter((m) => m >= 0 && m < M)
    .sort((a, b) => a - b);

  const total = Math.max(ids.length, Math.min(M, ids.length * Math.max(1, Math.floor(M / (ids.length * 4)))));
  const used = new Set<number>();
  const slots: { beat: number }[] = [];
  for (let i = 0; i < total; i++) {
    let m = Math.min(M - 1, Math.floor(((i + 0.5) * M) / total));
    let beat = Math.min(N - 1, 1);
    const near = sectionStarts.find((s) => Math.abs(s - m) <= 2 && !used.has(s));
    if (near !== undefined) {
      m = near;
      beat = 0;
    }
    while (used.has(m) && m < M - 1) m++;
    used.add(m);
    slots.push({ beat: m * N + beat });
  }

  let next = clone(p);
  if (!keepExisting) {
    for (let i = 0; i < M * N; i++) next = setCell(next, "insert", i, "");
  }
  const order = shuffle(ids);
  let placed = 0;
  slots.forEach((slot, i) => {
    if (keepExisting && getCell(next, "insert", slot.beat)) return;
    next = setCell(next, "insert", slot.beat, order[i % order.length]);
    placed++;
  });
  return { project: next, placed };
}

export function SceneAudioPanel({
  project,
  setProject,
  notify,
}: {
  project: Project;
  setProject: (fn: (p: Project) => Project) => void;
  notify: (msg: string) => void;
}) {
  const [mode, setMode] = useState<"auto" | "manual">("auto");
  const [count, setCount] = useState(3);
  const [picked, setPicked] = useState<string[]>([]);
  const [cat, setCat] = useState("all");
  const [keep, setKeep] = useState(false);

  const all: Sound[] = [
    ...SFX_LIST.map((s) => ({ id: s.id, name: s.name, cat: s.cat })),
    ...listRecordings().map((r) => ({ id: r.id, name: r.name, cat: r.cat })),
  ];
  const cats = Array.from(new Set(all.map((s) => s.cat)));
  const shown = cat === "all" ? all : all.filter((s) => s.cat === cat);

  function apply(ids: string[]) {
    const result = placeScenes(project, ids, keep);
    setProject(() => result.project);
    notify(`已把 ${ids.length} 種情境音聲分配到 ${result.placed} 個位置`);
  }

  function autoRun() {
    const pool = all.filter((s) => AUTO_CATS.includes(s.cat));
    const source = pool.length >= count ? pool : all;
    apply(shuffle(source).slice(0, count).map((s) => s.id));
  }

  function toggle(id: string) {
    setPicked((list) => {
      if (list.includes(id)) return list.filter((x) => x !== id);
      if (list.length >= MAX_SCENES) {
        notify(`最多選 ${MAX_SCENES} 個情境配音`);
        return list;
      }
      return [...list, id];
    });
  }

  function preview(id: string) {
    try {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AC();
      playSfx(ctx, ctx.destination, id, ctx.currentTime + 0.02);
      window.setTimeout(() => void ctx.close(), 4000);
    } catch {
      notify("此裝置無法試聽");
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs leading-relaxed text-muted-foreground">
        從 1 到 {MAX_SCENES} 個情境音聲中，自動依段落分散放進全曲的插音軌。
      </p>

      <div className="grid grid-cols-2 gap-2">
        <Button variant={mode === "auto" ? "default" : "outline"} onClick={() => setMode("auto")}>
          由 AI 自動配置插入
        </Button>
        <Button variant={mode === "manual" ? "default" : "outline"} onClick={() => setMode("manual")}>
          由人工點選 AI 調配
        </Button>
      </div>

      {mode === "auto" ? (
        <div className="flex flex-col gap-3 rounded-lg border border-border p-3">
          <div className="flex items-center justify-between text-sm">
            <span>情境配音數量</span>
            <span className="font-medium text-primary">{count} 個</span>
          </div>
          <Slider min={1} max={MAX_SCENES} step={1} value={[count]} onValueChange={(v) => setCount(v[0] ?? 1)} aria-label="情境配音數量" />
          <Button onClick={autoRun}>AI 選音聲並自動插入</Button>
        </div>
      ) : (
        <div className="flex flex-col gap-3 rounded-lg border border-border p-3">
          <div className="flex items-center justify-between text-sm">
            <span>已選 {picked.length} / {MAX_SCENES}</span>
            {picked.length > 0 && (
              <Button size="sm" variant="ghost" onClick={() => setPicked([])}>清除選擇</Button>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            <Chip active={cat === "all"} onClick={() => setCat("all")}>全部</Chip>
            {cats.map((c) => (
              <Chip key={c} active={cat === c} onClick={() => setCat(c)}>{c}</Chip>
            ))}
          </div>
          <div className="flex max-h-44 flex-wrap gap-1.5 overflow-y-auto">
            {shown.map((s) => (
              <span key={s.id} className="inline-flex items-center">
                <Chip active={picked.includes(s.id)} onClick={() => toggle(s.id)}>{s.name}</Chip>
              </span>
            ))}
          </div>
          {picked.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {picked.map((id) => (
                <Button key={id} size="sm" variant="outline" onClick={() => preview(id)}>
                  試聽 {all.find((s) => s.id === id)?.name ?? id}
                </Button>
              ))}
            </div>
          )}
          <Button disabled={!picked.length} onClick={() => apply(picked)}>
            AI 依段落調配插入
          </Button>
        </div>
      )}

      <label className="flex items-center justify-between gap-3 text-sm">
        <span>保留原有的插音，只補空的位置</span>
        <Switch checked={keep} onCheckedChange={setKeep} aria-label="保留原有插音" />
      </label>

      <Button
        variant="outline"
        onClick={() => {
          setProject((p) => {
            let next = clone(p);
            for (let i = 0; i < p.measures * p.timeNum; i++) next = setCell(next, "insert", i, "");
            return next;
          });
          notify("已清除整條插音軌");
        }}
      >
        清除整條插音軌
      </Button>
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "rounded-full border px-3 py-1 text-xs transition-colors",
        active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-secondary text-foreground",
      )}
    >
      {children}
    </button>
  );
}
