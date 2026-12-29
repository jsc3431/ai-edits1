"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, Send, Square, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { useSpeechInput } from "./use-speech-input";
import { cn } from "@/lib/utils";

export interface ChatTurn {
  role: "user" | "assistant";
  text: string;
}

const STARTERS = ["這個 app 可以做什麼？", "怎麼換樂器？", "怎麼改調和速度？", "怎麼加舞步節奏？", "怎麼用 AI 自動編曲？"];

export function speak(text: string, lang: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang;
  window.speechSynthesis.speak(u);
}

export function ChatLog({ turns, busy }: { turns: ChatTurn[]; busy?: boolean }) {
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest" });
  }, [turns, busy]);
  return (
    <div role="log" aria-live="polite" className="flex max-h-64 min-h-24 flex-col gap-2 overflow-y-auto rounded-lg border bg-muted/30 p-2.5">
      {turns.map((t, i) => (
        <p
          key={i}
          className={cn(
            "max-w-[90%] whitespace-pre-wrap rounded-lg px-3 py-2 text-sm leading-relaxed",
            t.role === "user" ? "self-end bg-primary text-primary-foreground" : "self-start bg-card text-card-foreground",
          )}
        >
          {t.text}
        </p>
      ))}
      {busy && (
        <p className="flex items-center gap-2 self-start text-sm text-muted-foreground">
          <Spinner />
          思考中…
        </p>
      )}
      <div ref={endRef} />
    </div>
  );
}

export function AiGuideChat({ voiceLang, projectInfo }: { voiceLang: string; projectInfo: unknown }) {
  const [turns, setTurns] = useState<ChatTurn[]>([
    { role: "assistant", text: "你好，我可以回答這個 app 每個功能怎麼用，也能一步一步帶你編曲。你可以打字，或按麥克風用你熟悉的語言問我。" },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [readAloud, setReadAloud] = useState(true);
  const turnsRef = useRef(turns);
  turnsRef.current = turns;

  async function ask(q: string) {
    const question = q.trim();
    if (!question || busy) return;
    const next: ChatTurn[] = [...turnsRef.current, { role: "user", text: question }];
    setTurns(next);
    setInput("");
    setBusy(true);
    try {
      const res = await fetch("/api/ai/guide", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, history: turnsRef.current.slice(1), project: projectInfo }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const { answer } = (await res.json()) as { answer: string };
      setTurns((t) => [...t, { role: "assistant", text: answer }]);
      if (readAloud) speak(answer, voiceLang);
    } catch {
      setTurns((t) => [...t, { role: "assistant", text: "我暫時回答不了，請稍後再問一次。" }]);
    } finally {
      setBusy(false);
    }
  }

  const speech = useSpeechInput(voiceLang, (spoken) => void ask(spoken));

  useEffect(() => () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
  }, []);

  return (
    <div className="flex flex-col gap-2">
      <ChatLog turns={turns} busy={busy} />
      <div className="flex flex-wrap gap-1.5">
        {STARTERS.map((s) => (
          <Button key={s} type="button" size="sm" variant="outline" disabled={busy} onClick={() => void ask(s)}>
            {s}
          </Button>
        ))}
      </div>
      <form
        className="flex items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void ask(input);
        }}
      >
        <Input value={input} onChange={(e) => setInput(e.target.value)} aria-label="向 AI 提問" placeholder="問任何功能怎麼用…" className="h-11" />
        <Button type="submit" size="icon" className="size-11 shrink-0" disabled={busy || !input.trim()} aria-label="送出問題">
          <Send className="size-4" />
        </Button>
      </form>
      <div className="flex items-center gap-2">
        {speech.supported && (
          <Button
            type="button"
            variant={speech.listening ? "destructive" : "secondary"}
            className="min-h-11 flex-1"
            disabled={busy}
            aria-pressed={speech.listening}
            onClick={speech.listening ? speech.stop : speech.start}
          >
            {speech.listening ? <Square className="size-4" /> : <Mic className="size-4" />}
            {speech.listening ? "聆聽中，說完請按停止" : "用說的問我"}
          </Button>
        )}
        <Button
          type="button"
          variant="outline"
          className="min-h-11"
          aria-pressed={readAloud}
          onClick={() => {
            if (readAloud && typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
            setReadAloud(!readAloud);
          }}
        >
          {readAloud ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
          {readAloud ? "語音回答開" : "語音回答關"}
        </Button>
      </div>
      {speech.listening && <p aria-live="polite" className="min-h-5 text-sm text-muted-foreground">{speech.interim || "請說話…"}</p>}
      {speech.error === "denied" && <p role="alert" className="text-sm text-destructive">沒有麥克風權限，請在瀏覽器的網站設定裡允許使用麥克風。</p>}
      {speech.error === "other" && <p role="alert" className="text-sm text-destructive">語音辨識暫時無法使用，請直接打字，或用鍵盤上的麥克風鍵。</p>}
    </div>
  );
}
