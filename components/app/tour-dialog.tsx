"use client";

import { useState } from "react";
import { Drum, PenLine, Play, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useI18n, type Dict } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const STEPS: { icon: typeof PenLine; title: keyof Dict; body: keyof Dict }[] = [
  { icon: PenLine, title: "tour1Title", body: "tour1Body" },
  { icon: Drum, title: "tour2Title", body: "tour2Body" },
  { icon: Play, title: "tour3Title", body: "tour3Body" },
  { icon: Save, title: "tour4Title", body: "tour4Body" },
];

export function TourDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useI18n();
  const [step, setStep] = useState(0);
  const current = STEPS[step];
  const Icon = current.icon;
  const last = step === STEPS.length - 1;

  function close() {
    setStep(0);
    onClose();
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && close()}>
      <DialogContent className="max-w-sm">
        <DialogHeader className="items-center text-center">
          <div className="flex size-16 items-center justify-center rounded-2xl border border-primary/40 bg-background text-primary">
            <Icon className="size-8" strokeWidth={1.5} aria-hidden="true" />
          </div>
          <p className="text-xs text-muted-foreground">
            {t("tourStepOf")} {step + 1} / {STEPS.length}
          </p>
          <DialogTitle className="text-balance">{t(current.title)}</DialogTitle>
          <DialogDescription className="text-pretty leading-relaxed">{t(current.body)}</DialogDescription>
        </DialogHeader>
        <div className="flex justify-center gap-1.5" aria-hidden="true">
          {STEPS.map((_, i) => (
            <span key={i} className={cn("h-1.5 rounded-full transition-all", i === step ? "w-6 bg-primary" : "w-1.5 bg-border")} />
          ))}
        </div>
        <div className="flex items-center justify-between gap-2">
          <Button variant="ghost" onClick={close}>
            {t("tourSkip")}
          </Button>
          <div className="flex gap-2">
            {step > 0 && (
              <Button variant="outline" onClick={() => setStep((s) => s - 1)}>
                {t("tourPrev")}
              </Button>
            )}
            <Button onClick={() => (last ? close() : setStep((s) => s + 1))}>{last ? t("tourFinish") : t("tourNext")}</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
