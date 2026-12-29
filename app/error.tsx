"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[app] render error:", error);
  }, [error]);

  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-6">
      <div role="alert" className="flex max-w-sm flex-col items-center gap-4 text-center">
        <h1 className="text-lg font-semibold text-foreground">畫面載入時出了問題</h1>
        <p className="text-sm leading-relaxed text-muted-foreground">請按下方按鈕重新載入。如果一直出現，請把下面這行字截圖給我。</p>
        <p className="w-full break-words rounded-md border border-border bg-card p-3 text-left font-mono text-xs text-muted-foreground">
          {error.message || "unknown error"}
        </p>
        <Button size="lg" className="min-h-11 w-full" onClick={reset}>
          重新載入
        </Button>
      </div>
    </main>
  );
}
