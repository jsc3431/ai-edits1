"use client";

import { useI18n } from "@/lib/i18n";
import { AssistantChat } from "./assistant-chat";
import { TopBar } from "./top-bar";

export function AssistantView({ onBack }: { onBack: () => void }) {
  const { t } = useI18n();
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <TopBar onBack={onBack} title={t("mAssistant")} hideAssistant />
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 pb-8 pt-4">
        <AssistantChat page="" tall />
      </main>
    </div>
  );
}
