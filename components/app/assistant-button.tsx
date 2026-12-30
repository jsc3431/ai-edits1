"use client";

import { useState } from "react";
import { Bot } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useI18n } from "@/lib/i18n";
import { AssistantChat } from "./assistant-chat";

export function AssistantButton({ page }: { page: string }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outline" size="sm" className="h-9 gap-1 px-2 text-xs" onClick={() => setOpen(true)} aria-label={t("asAsk")}>
        <Bot className="size-4" aria-hidden="true" />
        <span>{t("asAsk")}</span>
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="flex max-h-[90dvh] max-w-md flex-col gap-3">
          <DialogHeader>
            <DialogTitle>{t("mAssistant")}</DialogTitle>
            <DialogDescription className="sr-only">{t("asHello")}</DialogDescription>
          </DialogHeader>
          {open && <AssistantChat page={page} />}
          <Button variant="outline" onClick={() => setOpen(false)}>
            {t("asClose")}
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}
