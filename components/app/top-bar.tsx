"use client";

import { ChevronLeft, Languages } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LANGUAGES } from "@/lib/music/catalog";
import { useI18n } from "@/lib/i18n";
import { HelpButton, type CustomHelp } from "@/components/app/help-dialog";
import type { HelpKey } from "@/lib/help-content";
import { AssistantButton } from "@/components/app/assistant-button";

export function PiMark({ className = "size-9" }: { className?: string }) {
  return (
    <span
      className={`${className} flex shrink-0 items-center justify-center rounded-full border-2 border-primary bg-background font-serif text-lg font-bold text-primary`}
      aria-hidden="true"
    >
      π
    </span>
  );
}

export function TopBar({
  onBack,
  title,
  right,
  help,
  helpCustom,
  hideAssistant,
}: {
  onBack?: () => void;
  title?: string;
  right?: React.ReactNode;
  help?: HelpKey;
  helpCustom?: CustomHelp;
  hideAssistant?: boolean;
}) {
  const { lang, setLang, t, loading } = useI18n();
  return (
    <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-border bg-background/95 px-3 py-2 backdrop-blur">
      {onBack && (
        <Button variant="ghost" size="icon" onClick={onBack} aria-label={t("back")}>
          <ChevronLeft className="size-5" />
        </Button>
      )}
      <PiMark />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold leading-tight">Jsc343 AI Edits</p>
        {title && <p className="truncate text-xs text-muted-foreground">{title}</p>}
      </div>
      {right}
      {!hideAssistant && <AssistantButton page={title ?? help ?? ""} />}
      {help && <HelpButton page={help} custom={helpCustom} />}
      <Select value={lang} onValueChange={setLang}>
        <SelectTrigger className="h-9 w-auto gap-1 px-2" aria-label={t("langLabel")}>
          <Languages className="size-4" />
          <SelectValue />
          {loading && <span className="text-xs text-muted-foreground">…</span>}
        </SelectTrigger>
        <SelectContent className="max-h-72">
          {LANGUAGES.map((l) => (
            <SelectItem key={l.code} value={l.code}>
              {l.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </header>
  );
}
