import { cn } from "@/lib/utils";
import { beatSlots, parseTokens, type Tok } from "@/lib/music/notation";

function Dots({ n, className }: { n: number; className?: string }) {
  if (n <= 0) return <span className="h-1.5" />;
  return (
    <span className={cn("flex h-1.5 items-center justify-center gap-px", className)}>
      {Array.from({ length: Math.min(n, 3) }, (_, i) => (
        <span key={i} className="size-1 rounded-full bg-current" />
      ))}
    </span>
  );
}

function TokView({ t, active }: { t: Tok; active?: boolean }) {
  if (t.kind === "hold") return <span className={cn("rounded-sm font-mono text-base text-muted-foreground", active && "bg-primary/30 ring-2 ring-primary")}>–</span>;
  const tone = t.kind === "rest" ? "text-muted-foreground" : t.oct > 0 ? "text-primary" : t.oct < 0 ? "text-low" : "text-foreground";
  return (
    <span className={cn("flex flex-col items-center rounded-sm leading-none", tone, active && "bg-primary/30 ring-2 ring-primary")}>
      <Dots n={t.oct} />
      <span className="flex items-baseline font-mono text-lg font-semibold">
        {t.acc === "#" ? <sup className="text-[9px]">♯</sup> : t.acc === "b" ? <sup className="text-[9px]">♭</sup> : t.acc === "n" ? <sup className="text-[9px]">♮</sup> : null}
        {t.degree}
        {t.dot ? <span className="text-xs">.</span> : null}
      </span>
      <Dots n={-t.oct} />
    </span>
  );
}

export function JianpuBeat({ value, className, activeNote }: { value: string; className?: string; activeNote?: number }) {
  const toks = parseTokens(value);
  if (!toks.length) return null;
  const slots = beatSlots(toks);
  const barsOf = (i: number) => {
    const f = slots[i] ?? 1;
    if (toks[i].kind === "hold" || f >= 0.99) return 0;
    return f >= 0.3 ? 1 : f >= 0.15 ? 2 : 3;
  };
  return (
    <span className={cn("inline-flex items-start", toks.length >= 3 ? "gap-0" : "gap-1", className)}>
      {toks.map((t, i) => (
        <span key={i} className="flex flex-col items-stretch">
          <span className="flex justify-center">
            <TokView t={t} active={activeNote === i} />
          </span>
          <span className="mt-0.5 flex h-[7px] flex-col gap-px">
            {Array.from({ length: barsOf(i) }, (_, b) => (
              <span key={b} className="h-px w-full bg-foreground/80" />
            ))}
          </span>
        </span>
      ))}
    </span>
  );
}
