"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, CornerDownRight, Plus, RotateCcw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  PLAN_KIND_NAME,
  autoPlan,
  beatNoteCount,
  clone,
  endPosOfMeasure,
  planLabels,
  planRangeValid,
} from "@/lib/music/notation";
import type { PlanKind, PlanPos, PlanRange, PlanSeg, Project } from "@/lib/music/types";

function NumBox({
  value,
  min,
  max,
  label,
  onChange,
}: {
  value: number;
  min: number;
  max: number;
  label: string;
  onChange: (v: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = (s: string) => {
    const n = Number(s);
    if (s !== "" && Number.isFinite(n)) onChange(Math.min(max, Math.max(min, Math.round(n))));
    setDraft(null);
  };
  return (
    <input
      inputMode="numeric"
      aria-label={label}
      value={draft ?? String(value)}
      onFocus={(e) => e.currentTarget.select()}
      onChange={(e) => setDraft(e.target.value.replace(/\D/g, "").slice(0, 3))}
      onBlur={(e) => commit(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
      }}
      className="h-8 w-11 rounded-md border border-input bg-background text-center text-sm tabular-nums"
    />
  );
}

function PosBoxes({ p, pos, name, onChange }: { p: Project; pos: PlanPos; name: string; onChange: (v: PlanPos) => void }) {
  const nMax = beatNoteCount(p, pos.m, pos.b);
  return (
    <span className="flex items-center gap-1 text-sm">
      <NumBox label={`${name}節`} value={pos.m + 1} min={1} max={p.measures} onChange={(v) => onChange({ ...pos, m: v - 1 })} />
      節
      <NumBox label={`${name}拍`} value={pos.b + 1} min={1} max={p.timeNum} onChange={(v) => onChange({ ...pos, b: v - 1 })} />
      拍
      <NumBox label={`${name}音`} value={Math.min(pos.n, nMax - 1) + 1} min={1} max={nMax} onChange={(v) => onChange({ ...pos, n: v - 1 })} />
      音
    </span>
  );
}

function RangeRow({ p, range, name, onChange }: { p: Project; range: PlanRange; name: string; onChange: (r: PlanRange) => void }) {
  const ok = planRangeValid(p, range);
  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
        <PosBoxes p={p} pos={range.from} name={`${name}起`} onChange={(from) => onChange({ ...range, from })} />
        <span aria-hidden="true">～</span>
        <PosBoxes p={p} pos={range.to} name={`${name}止`} onChange={(to) => onChange({ ...range, to })} />
      </div>
      {!ok && <p className="mt-1 text-xs text-destructive">終點在起點之前，這一段不會演奏。</p>}
    </div>
  );
}

const KIND_ORDER: PlanKind[] = ["intro", "main", "inter", "outro"];

function nextKind(plan: PlanSeg[]): PlanKind {
  const last = plan[plan.length - 1];
  if (!last) return "intro";
  if (last.kind === "main") return "inter";
  return "main";
}

export function PlanEditor({ project, setProject }: { project: Project; setProject: (fn: (p: Project) => Project) => void }) {
  const plan = project.plan ?? [];
  const labels = planLabels(plan);

  const update = (fn: (plan: PlanSeg[], p: Project) => PlanSeg[]) =>
    setProject((p) => {
      const n = clone(p);
      n.plan = fn(n.plan ?? [], n);
      n.updatedAt = Date.now();
      return n;
    });

  const addSeg = () =>
    update((list, p) => {
      const last = list[list.length - 1];
      const startM = last ? Math.min(last.to.m + 1, p.measures - 1) : 0;
      return [
        ...list,
        {
          id: `seg${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`,
          kind: nextKind(list),
          from: { m: startM, b: 0, n: 0 },
          to: endPosOfMeasure(p, p.measures - 1),
          jumps: [],
        },
      ];
    });

  const patch = (id: string, fn: (s: PlanSeg) => PlanSeg) => update((list) => list.map((s) => (s.id === id ? fn(s) : s)));

  const move = (i: number, dir: -1 | 1) =>
    update((list) => {
      const to = i + dir;
      if (to < 0 || to >= list.length) return list;
      const out = [...list];
      [out[i], out[to]] = [out[to], out[i]];
      return out;
    });

  return (
    <div className="flex flex-col gap-3">
      <div>
        <h4 className="mb-1 text-sm font-medium">演奏編排</h4>
        <p className="text-xs text-muted-foreground">
          依序排出前奏、主樂、間奏、結尾，每一段填上從哪一節、哪一拍、哪一個音，到哪一節、哪一拍、哪一個音。有編排時，播放就照這裡的順序，格子上的反覆記號不再影響演奏。
        </p>
      </div>

      {plan.length === 0 ? (
        <p className="rounded-md bg-secondary p-2 text-sm">尚未編排，目前依樂譜上的反覆記號演奏。</p>
      ) : (
        <ol className="flex flex-col gap-2">
          {plan.map((seg, i) => {
            const canJump = seg.kind === "main" || seg.kind === "inter";
            return (
              <li key={seg.id} className="rounded-lg border border-border p-2">
                <div className="mb-1.5 flex items-center gap-1.5">
                  <select
                    aria-label="段落種類"
                    value={seg.kind}
                    onChange={(e) => patch(seg.id, (s) => ({ ...s, kind: e.target.value as PlanKind }))}
                    className="h-8 rounded-md border border-input bg-background px-1 text-sm"
                  >
                    {KIND_ORDER.map((k) => (
                      <option key={k} value={k}>
                        {PLAN_KIND_NAME[k]}
                      </option>
                    ))}
                  </select>
                  <span className="text-sm font-medium">{labels[i]}</span>
                  <span className="flex-1" />
                  <Button size="icon" variant="ghost" className="size-8" aria-label="往前移" disabled={i === 0} onClick={() => move(i, -1)}>
                    <ArrowUp className="size-4" />
                  </Button>
                  <Button size="icon" variant="ghost" className="size-8" aria-label="往後移" disabled={i === plan.length - 1} onClick={() => move(i, 1)}>
                    <ArrowDown className="size-4" />
                  </Button>
                  <Button size="icon" variant="ghost" className="size-8" aria-label={`刪除${labels[i]}`} onClick={() => update((list) => list.filter((s) => s.id !== seg.id))}>
                    <Trash2 className="size-4" />
                  </Button>
                </div>
                <RangeRow
                  p={project}
                  name={labels[i]}
                  range={seg}
                  onChange={(r) => patch(seg.id, (s) => ({ ...s, from: r.from, to: r.to }))}
                />
                {seg.jumps.map((j, ji) => (
                  <div key={ji} className="mt-2 flex items-start gap-1.5 pl-1">
                    <CornerDownRight className="mt-1.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <p className="mb-0.5 text-xs text-muted-foreground">跳轉 {ji + 1}（接在這段之後演奏）</p>
                      <RangeRow
                        p={project}
                        name={`${labels[i]}跳轉${ji + 1}`}
                        range={j}
                        onChange={(r) => patch(seg.id, (s) => ({ ...s, jumps: s.jumps.map((x, k) => (k === ji ? r : x)) }))}
                      />
                    </div>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="size-8 shrink-0"
                      aria-label={`刪除${labels[i]}跳轉${ji + 1}`}
                      onClick={() => patch(seg.id, (s) => ({ ...s, jumps: s.jumps.filter((_, k) => k !== ji) }))}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                ))}
                {canJump && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="mt-2"
                    onClick={() =>
                      patch(seg.id, (s) => {
                        const m = Math.min(s.to.m + 1, project.measures - 1);
                        return { ...s, jumps: [...s.jumps, { from: { m, b: 0, n: 0 }, to: endPosOfMeasure(project, m) }] };
                      })
                    }
                  >
                    <Plus className="size-4" />
                    跳轉
                  </Button>
                )}
              </li>
            );
          })}
        </ol>
      )}

      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={addSeg}>
          <Plus className="size-4" />
          新增
        </Button>
        <Button size="sm" variant="outline" onClick={() => update((_, p) => autoPlan(p))}>
          依現有段落建立
        </Button>
        {plan.length > 0 && (
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              setProject((p) => {
                const n = clone(p);
                delete n.plan;
                n.updatedAt = Date.now();
                return n;
              })
            }
          >
            <RotateCcw className="size-4" />
            清除編排
          </Button>
        )}
      </div>

      {plan.length > 0 && (
        <div>
          <h4 className="mb-1 text-sm font-medium">演奏順序預覽</h4>
          <ol className="flex flex-wrap items-center gap-1 text-sm">
            {plan.flatMap((seg, i) => {
              const parts = [{ key: `${seg.id}`, text: labels[i] }, ...seg.jumps.map((_, ji) => ({ key: `${seg.id}j${ji}`, text: `${labels[i]}跳轉${ji + 1}` }))];
              return parts;
            }).map((it, idx, arr) => (
              <li key={it.key} className="flex items-center gap-1">
                <span className="rounded-md bg-secondary px-2 py-0.5">{it.text}</span>
                {idx < arr.length - 1 && (
                  <span aria-hidden="true" className="text-primary">
                    →
                  </span>
                )}
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
