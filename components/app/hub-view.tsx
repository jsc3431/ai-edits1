"use client";

import { useRef, useState } from "react";
import {
  AudioWaveform,
  BarChart3,
  Bot,
  ChevronUp,
  CircleHelp,
  ClipboardPaste,
  Drum,
  FolderOpen,
  Headphones,
  Keyboard,
  Mic,
  Music4,
  PenLine,
  ScanLine,
  Sparkles,
} from "lucide-react";
import useSWR from "swr";
import { useI18n, type Dict } from "@/lib/i18n";
import { loadPrefs, savePrefs } from "@/lib/music/storage";
import { cn } from "@/lib/utils";
import { TopBar } from "./top-bar";
import { TourDialog } from "./tour-dialog";

export type EditorMode = "manual" | "paste" | "scan" | "listen" | "ai";
export type Dest = EditorMode | "works" | "pinst" | "prhythm" | "drumlearn" | "voice" | "karaoke" | "foley" | "assistant" | "admin";

const ITEMS: { dest: Dest; label: keyof Dict; icon: typeof PenLine }[] = [
  { dest: "manual", label: "mManual", icon: PenLine },
  { dest: "paste", label: "mPaste", icon: ClipboardPaste },
  { dest: "scan", label: "mScan", icon: ScanLine },
  { dest: "listen", label: "mListen", icon: Headphones },
  { dest: "ai", label: "mAi", icon: Sparkles },
  { dest: "pinst", label: "mPinst", icon: Keyboard },
  { dest: "prhythm", label: "mPrhythm", icon: Drum },
  { dest: "karaoke", label: "mKaraoke", icon: Mic },
  { dest: "voice", label: "mVoice", icon: Mic },
  { dest: "foley", label: "mFoley", icon: AudioWaveform },
  { dest: "works", label: "mWorks", icon: FolderOpen },
  { dest: "assistant", label: "mAssistant", icon: Bot },
];

const QUICK: { dest: Dest; title: keyof Dict; desc: keyof Dict; icon: typeof PenLine }[] = [
  { dest: "pinst", title: "qsPlay", desc: "qsPlayDesc", icon: Keyboard },
  { dest: "drumlearn", title: "qsDrum", desc: "qsDrumDesc", icon: Drum },
  { dest: "manual", title: "qsCompose", desc: "qsComposeDesc", icon: PenLine },
  { dest: "ai", title: "qsAi", desc: "qsAiDesc", icon: Sparkles },
];

export function HubView({ admin, username, onGo }: { admin: boolean; username: string; onGo: (d: Dest) => void }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const startY = useRef<number | null>(null);
  const { data: prefs, mutate } = useSWR("prefs", loadPrefs);
  const [tourForced, setTourForced] = useState(false);
  const [tourDismissed, setTourDismissed] = useState(false);
  const tourOpen = tourForced || (!!prefs && !prefs.tourDone && !tourDismissed);

  function closeTour() {
    setTourForced(false);
    setTourDismissed(true);
    if (prefs?.tourDone) return;
    void mutate({ ...prefs, tourDone: true }, { revalidate: false });
    void savePrefs({ tourDone: true }).catch(() => undefined);
  }

  const items = admin ? [...ITEMS, { dest: "admin" as Dest, label: "mAdmin" as keyof Dict, icon: BarChart3 }] : ITEMS;

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <TopBar help="hub" />
      <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 pb-40 text-center">
        <Music4 className="size-14 text-primary" strokeWidth={1.25} aria-hidden="true" />
        <h1 className="text-balance text-2xl font-bold">Jsc343 AI Edits</h1>
        <p className="text-sm text-muted-foreground">{username}</p>
        <p className="rounded-full border border-primary/40 px-3 py-1 text-xs text-primary">{t("freeNow")}</p>
        <button
          onClick={() => setOpen(true)}
          aria-expanded={open}
          className="flex w-full max-w-xs items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-base font-semibold text-primary-foreground transition-opacity hover:opacity-90"
        >
          <ChevronUp className="size-5" aria-hidden="true" />
          {t("hubOpen")}
        </button>
        <p className="max-w-xs text-pretty text-sm leading-relaxed text-muted-foreground">{t("hubHint")}</p>

        <section aria-labelledby="quick-start" className="mt-2 flex w-full max-w-xs flex-col gap-2">
          <h2 id="quick-start" className="text-sm font-semibold">
            {t("qsTitle")}
          </h2>
          {QUICK.map(({ dest, title, desc, icon: Icon }) => (
            <button
              key={dest}
              onClick={() => onGo(dest)}
              className="flex items-center gap-3 rounded-xl border border-border bg-card p-3 text-left transition-colors hover:border-primary"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-primary/40 text-primary">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold">{t(title)}</span>
                <span className="block text-pretty text-xs text-muted-foreground">{t(desc)}</span>
              </span>
            </button>
          ))}
          <button onClick={() => setTourForced(true)} className="mt-1 flex items-center justify-center gap-1.5 text-xs text-primary underline-offset-4 hover:underline">
            <CircleHelp className="size-4" aria-hidden="true" />
            {t("tourOpen")}
          </button>
        </section>
      </main>

      <TourDialog open={tourOpen} onClose={closeTour} />

      {open && <button aria-label={t("hubClose")} className="fixed inset-0 z-30 bg-background/60" onClick={() => setOpen(false)} />}
      <nav
        aria-label="Menu"
        className={cn(
          "fixed inset-x-3 bottom-0 z-40 mx-auto mb-6 max-w-2xl rounded-2xl border border-primary/40 bg-card shadow-2xl transition-transform duration-300",
          open ? "translate-y-0" : "translate-y-[calc(100%-4rem)]",
        )}
        style={{ marginBottom: "max(1.5rem, env(safe-area-inset-bottom))" }}
      >
        <button
          className="flex h-16 w-full flex-col items-center justify-center gap-0.5 text-xs text-muted-foreground"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          onTouchStart={(e) => (startY.current = e.touches[0].clientY)}
          onTouchEnd={(e) => {
            if (startY.current === null) return;
            const dy = e.changedTouches[0].clientY - startY.current;
            if (dy < -24) setOpen(true);
            else if (dy > 24) setOpen(false);
            startY.current = null;
          }}
        >
          <ChevronUp className={cn("size-5 text-primary transition-transform", open && "rotate-180")} />
          {open ? t("hubClose") : t("hubOpen")}
        </button>
        <ul className="grid grid-cols-2 gap-2 p-3 pt-0 sm:grid-cols-3">
          {items.map(({ dest, label, icon: Icon }) => (
            <li key={dest}>
              <button
                tabIndex={open ? 0 : -1}
                onClick={() => onGo(dest)}
                className="flex h-full min-h-20 w-full flex-col items-center justify-center gap-2 rounded-xl border border-border bg-background p-3 text-sm font-medium transition-colors hover:border-primary hover:text-primary"
              >
                <Icon className="size-6 text-primary" aria-hidden="true" />
                {t(label)}
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
