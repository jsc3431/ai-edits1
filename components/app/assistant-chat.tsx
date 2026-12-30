"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, Send, Square, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { useI18n } from "@/lib/i18n";
import { SPEECH_LOCALES } from "@/lib/music/catalog";
import { cn } from "@/lib/utils";
import { speak, type ChatTurn } from "./ai-guide-chat";
import { useSpeechInput } from "./use-speech-input";

const RTL_LANGS = ["ar", "fa", "he", "ur"];

export function AssistantChat({ page, tall }: { page: string; tall?: boolean }) {
  const { t, lang } = useI18n();
  const voiceLang = SPEECH_LOCALES[lang] || lang;
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [readAloud, setReadAloud] = useState(true);
  const turnsRef = useRef(turns);
  turnsRef.current = turns;
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest" });
  }, [turns, busy]);

  useEffect(
    () => () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    },
    [],
  );

  async function ask(q: string) {
    const question = q.trim();
    if (!question || busy) return;
    const history = turnsRef.current;
    setTurns([...history, { role: "user", text: question }]);
    setInput("");
    setBusy(true);
    try {
      const res = await fetch("/api/ai/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, history, page, lang }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const { answer } = (await res.json()) as { answer: string };
      setTurns((s) => [...s, { role: "assistant", text: answer }]);
      if (readAloud) speak(answer, voiceLang);
    } catch {
      setTurns((s) => [...s, { role: "assistant", text: t("asError") }]);
    } finally {
      setBusy(false);
    }
  }

  const speech = useSpeechInput(voiceLang, (spoken) => void ask(spoken));

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2" dir={RTL_LANGS.includes(lang) ? "rtl" : "ltr"}>
      {page && (
        <p className="text-xs text-muted-foreground">
          {t("asHere")}：{page}
        </p>
      )}
      <div
        role="log"
        aria-live="polite"
        className={cn(
          "flex min-h-40 flex-col gap-2 overflow-y-auto rounded-lg border bg-muted/30 p-2.5",
          tall ? "max-h-[55dvh] flex-1" : "max-h-[45dvh]",
        )}
      >
        <p className="max-w-[90%] self-start whitespace-pre-wrap rounded-lg bg-card px-3 py-2 text-sm leading-relaxed text-card-foreground">{t("asHello")}</p>
        {turns.map((m, i) => (
          <p
            key={i}
            className={cn(
              "max-w-[90%] whitespace-pre-wrap rounded-lg px-3 py-2 text-sm leading-relaxed",
              m.role === "user" ? "self-end bg-primary text-primary-foreground" : "self-start bg-card text-card-foreground",
            )}
          >
            {m.text}
          </p>
        ))}
        {busy && (
          <p className="flex items-center gap-2 self-start text-sm text-muted-foreground">
            <Spinner />
            {t("asThinking")}
          </p>
        )}
        <div ref={endRef} />
      </div>

      <form
        className="flex items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void ask(input);
        }}
      >
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.nativeEvent.isComposing || e.keyCode === 229)) e.preventDefault();
          }}
          aria-label={t("asInput")}
          placeholder={t("asInput")}
          className="h-11"
        />
        <Button type="submit" size="icon" className="size-11 shrink-0" disabled={busy || !input.trim()} aria-label={t("asSend")}>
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
            {speech.listening ? t("asStop") : t("asMic")}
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
          {readAloud ? t("asSpeakOn") : t("asSpeakOff")}
        </Button>
      </div>
      {speech.listening && (
        <p aria-live="polite" className="min-h-5 text-sm text-muted-foreground">
          {speech.interim || "…"}
        </p>
      )}
      {speech.error && (
        <p role="alert" className="text-sm text-destructive">
          {speech.error === "denied" ? t("asDenied") : t("asError")}
        </p>
      )}
    </div>
  );
}
