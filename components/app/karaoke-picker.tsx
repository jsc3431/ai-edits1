"use client";

import { useState } from "react";
import { Music, Search, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Spinner } from "@/components/ui/spinner";
import { KARAOKE_SONGS } from "@/lib/music/karaoke-songs";
import { applyCompose, type ComposeResult } from "@/lib/music/import";
import { newProject } from "@/lib/music/notation";
import type { Project } from "@/lib/music/types";
import { WorkPicker } from "./works-view";

async function compose(title: string, lyrics: string): Promise<ComposeResult> {
  const hasLyrics = lyrics.trim().length > 0;
  const res = await fetch("/api/ai/compose", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      mode: hasLyrics ? "lyrics" : "scene",
      text: hasLyrics ? `歌名：${title}\n${lyrics}` : `請以「${title}」為題，創作一首適合邊唱邊錄的完整歌曲。`,
      pack: "mix",
      key: "C",
      timeSig: "4/4",
      bpm: 100,
      vocal: true,
    }),
  });
  if (!res.ok) throw new Error(String(res.status));
  return (await res.json()) as ComposeResult;
}

export function KaraokePicker({ onPick }: { onPick: (p: Project) => void }) {
  const [query, setQuery] = useState("");
  const [title, setTitle] = useState("");
  const [lyrics, setLyrics] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const songs = KARAOKE_SONGS.filter((s) => s.name.includes(query.trim()));

  async function makeSong() {
    if (!title.trim() || busy) return;
    setBusy(true);
    setErr("");
    try {
      const r = await compose(title.trim(), lyrics);
      onPick(applyCompose({ ...newProject(), pack: "mix" }, { ...r, title: r.title || title.trim() }));
    } catch {
      setErr("AI 編曲暫時失敗，請稍後再試，或把歌詞縮短一點。");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="ok-lib" className="flex flex-col gap-3">
        <h2 id="ok-lib" className="text-base font-semibold">歌曲庫（公有領域）</h2>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="輸入歌名搜尋" aria-label="搜尋歌名" className="pl-9" />
        </div>
        {songs.length === 0 ? (
          <p className="text-sm text-muted-foreground">歌曲庫裡沒有這首。可以在下方輸入歌名與歌詞，請 AI 幫你編曲。</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {songs.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => onPick(s.build())}
                  className="flex min-h-12 w-full items-center gap-3 rounded-lg border border-border bg-card p-3 text-left"
                >
                  <Music className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{s.name}</span>
                    <span className="block text-sm text-muted-foreground">{s.desc}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="ok-ai" className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3">
        <h2 id="ok-ai" className="text-base font-semibold">自己輸入歌名與歌詞</h2>
        <p className="text-sm text-muted-foreground">
          貼上你有權使用的歌詞，AI 會替它配上旋律與 12 軌伴奏。只輸入歌名時，AI 會以這個歌名重新創作一首新歌，不會是原曲。
        </p>
        <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="歌名" aria-label="歌名" maxLength={40} />
        <Textarea value={lyrics} onChange={(e) => setLyrics(e.target.value)} placeholder="歌詞（可留空）" aria-label="歌詞" rows={6} />
        {err && <p role="alert" className="text-sm text-destructive">{err}</p>}
        <Button onClick={() => void makeSong()} disabled={!title.trim() || busy}>
          {busy ? <Spinner /> : <Sparkles className="size-4" />}
          {busy ? "AI 編曲中，請稍候" : "AI 編曲並開始"}
        </Button>
      </section>

      <section aria-labelledby="ok-mine" className="flex flex-col gap-3">
        <h2 id="ok-mine" className="text-base font-semibold">我的作品</h2>
        <WorkPicker onPick={onPick} />
      </section>
    </div>
  );
}
