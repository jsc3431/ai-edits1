"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { editBeatNote, parseSheet, type NoteOp, type ParsedRow } from "@/lib/music/score-layout";
import { JianpuBeat } from "./jianpu";

interface Selection {
  lineIndex: number;
  cell: number;
  note: number;
}

interface SheetEditorProps {
  text: string;
  onChange: (text: string) => void;
}

function noteCount(beat: string): number {
  return beat.split("_").length;
}

export function SheetEditor({ text, onChange }: SheetEditorProps) {
  const [sel, setSel] = useState<Selection | null>(null);
  const rows = useMemo(() => parseSheet(text), [text]);
  const scoreRows = rows.filter((r): r is Extract<ParsedRow, { type: "score" }> => r.type === "score");

  const selRow = sel ? scoreRows.find((r) => r.lineIndex === sel.lineIndex) : undefined;
  const selCell = sel && selRow ? selRow.cells[sel.cell] : undefined;
  const active = sel && selRow && selCell && selCell.kind === "beat" ? { row: selRow, cell: selCell, sel } : null;

  function writeLine(lineIndex: number, line: string) {
    const lines = text.split(/\r?\n/);
    lines[lineIndex] = line;
    onChange(lines.join("\n"));
  }

  function applyNote(op: NoteOp) {
    if (!active) return;
    const next = editBeatNote(active.cell.text, active.sel.note, op);
    if (next === active.cell.text) return;
    const { line } = active.row;
    writeLine(active.row.lineIndex, line.slice(0, active.cell.start) + next + line.slice(active.cell.start + active.cell.text.length));
  }

  function mergeNext() {
    if (!active) return;
    const next = active.row.cells[active.sel.cell + 1];
    if (!next || next.kind !== "beat") return;
    const merged = `${active.cell.text}_${next.text}`;
    if (noteCount(merged) > 4) return;
    const { line } = active.row;
    writeLine(active.row.lineIndex, line.slice(0, active.cell.start) + merged + line.slice(next.start + next.text.length));
  }

  function splitHere() {
    if (!active || active.sel.note <= 0) return;
    const parts = active.cell.text.split("_");
    const k = Math.min(active.sel.note, parts.length - 1);
    const split = `${parts.slice(0, k).join("_")} ${parts.slice(k).join("_")}`;
    const { line } = active.row;
    writeLine(active.row.lineIndex, line.slice(0, active.cell.start) + split + line.slice(active.cell.start + active.cell.text.length));
    setSel({ lineIndex: active.sel.lineIndex, cell: active.sel.cell, note: 0 });
  }

  function insertAfter() {
    if (!active) return;
    const { line } = active.row;
    const end = active.cell.start + active.cell.text.length;
    writeLine(active.row.lineIndex, `${line.slice(0, end)} 0${line.slice(end)}`);
    setSel({ lineIndex: active.sel.lineIndex, cell: active.sel.cell + 1, note: 0 });
  }

  function removeBeat() {
    if (!active) return;
    const { line } = active.row;
    const removed = (line.slice(0, active.cell.start) + line.slice(active.cell.start + active.cell.text.length)).replace(/ {2,}/g, " ");
    writeLine(active.row.lineIndex, removed.trim());
    setSel(null);
  }

  function move(delta: number) {
    if (!active) return;
    const cells = active.row.cells;
    let at = active.sel.cell + delta;
    while (at >= 0 && at < cells.length && cells[at].kind !== "beat") at += delta;
    if (at < 0 || at >= cells.length) return;
    setSel({ lineIndex: active.sel.lineIndex, cell: at, note: 0 });
  }

  function moveNote(delta: number) {
    if (!active) return;
    const n = noteCount(active.cell.text);
    setSel({ ...active.sel, note: Math.min(n - 1, Math.max(0, active.sel.note + delta)) });
  }

  if (scoreRows.length === 0) {
    return (
      <p className="rounded-md border border-dashed border-border p-3 text-xs text-muted-foreground text-pretty">
        貼上譜之後，這裡會照原譜樣子顯示：高低八度的點在數字上下，分拍的槓線在數字下面，歌詞對準音符。點一拍就能修改。
      </p>
    );
  }

  const tool = "h-10 min-w-10 px-2";
  const hasMultiple = active ? noteCount(active.cell.text) > 1 : false;

  return (
    <section aria-label="簡譜編輯" className="flex flex-col gap-2">
      <p className="text-xs text-muted-foreground text-pretty max-sm:px-2">
        點一拍選取，再用下方按鈕修改。歌詞請在下方文字框修改。
      </p>
      <div className="flex flex-col gap-3 rounded-md border border-border bg-card p-2 max-sm:rounded-none max-sm:border-x-0">
        {rows.map((row) =>
          row.type === "text" ? (
            <p key={row.lineIndex} className="text-sm font-medium text-foreground">
              {row.text}
            </p>
          ) : (
            <div key={row.lineIndex} className="overflow-x-auto pb-1">
              <div className="flex w-max items-start gap-1">
                {row.cells.map((c, ci) =>
                  c.kind === "bar" ? (
                    <span key={ci} className="flex h-9 items-center px-0.5 font-mono text-lg text-muted-foreground" aria-hidden="true">
                      {c.text}
                    </span>
                  ) : (
                    <button
                      key={ci}
                      type="button"
                      aria-label={`選取音符 ${c.text}`}
                      aria-pressed={sel?.lineIndex === row.lineIndex && sel.cell === ci}
                      onClick={() => setSel({ lineIndex: row.lineIndex, cell: ci, note: 0 })}
                      className={cn(
                        "flex min-w-9 flex-col items-center gap-1 rounded-md px-1 py-1 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        sel?.lineIndex === row.lineIndex && sel.cell === ci ? "bg-primary/15 ring-2 ring-primary" : "hover:bg-accent",
                      )}
                    >
                      <JianpuBeat value={c.text} activeNote={sel?.lineIndex === row.lineIndex && sel.cell === ci ? sel.note : undefined} />
                      {c.lyrics.map((l, li) => (
                        <span key={li} className="text-sm leading-tight text-foreground">
                          {l}
                        </span>
                      ))}
                    </button>
                  ),
                )}
              </div>
            </div>
          ),
        )}
      </div>

      <div
        role="toolbar"
        aria-label="簡譜修改工具"
        className={cn("flex flex-col gap-2 rounded-md border border-border p-2 max-sm:rounded-none max-sm:border-x-0", !active && "opacity-60")}
      >
        <p className="text-xs text-muted-foreground" aria-live="polite">
          {active ? `已選取：${active.cell.text}${hasMultiple ? `（第 ${active.sel.note + 1} 個音）` : ""}` : "請先點選一拍"}
        </p>
        <div className="flex flex-wrap gap-1.5">
          <Button type="button" variant="outline" size="sm" className={tool} disabled={!active} onClick={() => move(-1)} aria-label="選前一拍">
            前一拍
          </Button>
          <Button type="button" variant="outline" size="sm" className={tool} disabled={!active} onClick={() => move(1)} aria-label="選後一拍">
            後一拍
          </Button>
          {hasMultiple && (
            <>
              <Button type="button" variant="outline" size="sm" className={tool} onClick={() => moveNote(-1)} aria-label="選這拍的前一個音">
                前一音
              </Button>
              <Button type="button" variant="outline" size="sm" className={tool} onClick={() => moveNote(1)} aria-label="選這拍的後一個音">
                後一音
              </Button>
            </>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[1, 2, 3, 4, 5, 6, 7, 0].map((d) => (
            <Button key={d} type="button" variant="outline" size="sm" className={cn(tool, "font-mono")} disabled={!active} onClick={() => applyNote({ digit: d })}>
              {d}
            </Button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Button type="button" variant="secondary" size="sm" className={tool} disabled={!active} onClick={() => applyNote("octUp")} aria-label="高八度，點在數字上方">
            高音點
          </Button>
          <Button type="button" variant="secondary" size="sm" className={tool} disabled={!active} onClick={() => applyNote("octDown")} aria-label="低八度，點在數字下方">
            低音點
          </Button>
          <Button type="button" variant="secondary" size="sm" className={tool} disabled={!active} onClick={() => applyNote("dot")} aria-label="附點">
            附點
          </Button>
          <Button type="button" variant="secondary" size="sm" className={tool} disabled={!active} onClick={() => applyNote("sharp")} aria-label="升記號">
            升
          </Button>
          <Button type="button" variant="secondary" size="sm" className={tool} disabled={!active} onClick={() => applyNote("flat")} aria-label="降記號">
            降
          </Button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Button type="button" variant="secondary" size="sm" className={tool} disabled={!active} onClick={mergeNext} aria-label="與下一拍合成同一拍，加分拍槓線">
            與下一拍連槓
          </Button>
          <Button type="button" variant="secondary" size="sm" className={tool} disabled={!active || !hasMultiple || active.sel.note === 0} onClick={splitHere} aria-label="從選取的音斷開成兩拍，去掉槓線">
            從此音斷開
          </Button>
          <Button type="button" variant="secondary" size="sm" className={tool} disabled={!active} onClick={insertAfter}>
            後面加一拍
          </Button>
          <Button type="button" variant="outline" size="sm" className={tool} disabled={!active} onClick={removeBeat}>
            刪除此拍
          </Button>
        </div>
      </div>
    </section>
  );
}
