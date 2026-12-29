"use client";

import { useMemo, useState } from "react";
import useSWR from "swr";
import { CircleHelp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { flattenHelp, HELP_EN, HELP_ZH, mergeHelp, type HelpKey, type HelpPage } from "@/lib/help-content";
import { useI18n } from "@/lib/i18n";

const RTL_LANGS = ["ar", "fa", "he", "ur"];

export interface CustomHelp {
  id: string;
  zh: HelpPage;
  en: HelpPage;
}

async function fetchHelp(lang: string, base: HelpPage): Promise<Record<string, string>> {
  const res = await fetch("/api/ai/translate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ lang, dict: flattenHelp(base) }),
  });
  if (!res.ok) throw new Error("translate failed");
  return (await res.json()) as Record<string, string>;
}

export function HelpButton({ page, custom }: { page: HelpKey; custom?: CustomHelp }) {
  const { t, lang } = useI18n();
  const [open, setOpen] = useState(false);

  const isBase = lang === "zh-TW" || lang === "en";
  const zhPage = custom ? custom.zh : HELP_ZH[page];
  const enPage = custom ? custom.en : HELP_EN[page];
  const cacheId = custom ? custom.id : page;
  const { data, isLoading } = useSWR(open && !isBase ? ["help", cacheId, lang] : null, () => fetchHelp(lang, enPage), {
    revalidateOnFocus: false,
    revalidateIfStale: false,
  });

  const content = useMemo(() => {
    if (lang === "zh-TW") return zhPage;
    return mergeHelp(enPage, isBase ? undefined : data);
  }, [lang, zhPage, enPage, isBase, data]);

  return (
    <>
      <Button variant="outline" size="sm" className="h-9 gap-1 px-2 text-xs" onClick={() => setOpen(true)} aria-label={t("help")}>
        <CircleHelp className="size-4" aria-hidden="true" />
        <span>{t("help")}</span>
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="flex max-h-[85dvh] max-w-md flex-col gap-3" dir={RTL_LANGS.includes(lang) ? "rtl" : "ltr"}>
          <DialogHeader>
            <DialogTitle className="text-balance">{content.title}</DialogTitle>
            <DialogDescription className={isLoading ? undefined : "sr-only"}>
              {isLoading ? t("helpTranslating") : content.title}
            </DialogDescription>
          </DialogHeader>
          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto pe-1">
            {content.items.map((it, i) => (
              <section key={i} className="flex flex-col gap-1">
                <h3 className="text-sm font-semibold text-primary">{it.h}</h3>
                <p className="text-pretty text-sm leading-relaxed text-foreground">{it.b}</p>
              </section>
            ))}
          </div>
          <Button variant="outline" onClick={() => setOpen(false)}>
            {t("helpClose")}
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}
