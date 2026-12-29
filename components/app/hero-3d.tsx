import { JianpuBeat } from "./jianpu";

const FACES = [
  { title: "小星星", bars: ["1 1 5 5", "6 6 5 -", "4 4 3 3", "2 2 1 -"] },
  { title: "歡樂頌", bars: ["3 3 4 5", "5 4 3 2", "1 1 2 3", "3. 2 2 -"] },
  { title: "兩隻老虎", bars: ["1 2 3 1", "1 2 3 1", "3 4 5 -", "3 4 5 -"] },
  { title: "茉莉花", bars: ["3 3 5 6", "1' 1' 6 5", "5_6 5 3 -", "2_3 5 3 2"] },
];

function Face({ title, bars }: { title: string; bars: string[] }) {
  return (
    <div className="flex size-full flex-col gap-2 rounded-xl border border-primary/50 bg-card/90 p-3">
      <p className="text-xs font-semibold tracking-widest text-primary">{title}</p>
      <div className="flex flex-1 flex-col justify-around">
        {bars.map((bar, i) => (
          <div key={i} className="flex items-center gap-2 border-b border-border/70 pb-1">
            {bar.split(" ").map((b, j) => (
              <span key={j} className="flex w-1/4 justify-center">
                <JianpuBeat value={b} />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function Hero3D({ label }: { label: string }) {
  const size = 170;
  const faces = FACES.map((f, i) => (
    <div
      key={f.title}
      className="hero-face absolute inset-0"
      style={{ transform: `rotateY(${i * 90}deg) translateZ(${size / 2}px)` }}
    >
      <Face {...f} />
    </div>
  ));
  return (
    <div
      role="img"
      aria-label={label}
      className="relative mx-auto aspect-square w-full max-w-sm overflow-hidden rounded-2xl border border-border bg-card"
    >
      <div className="absolute inset-0 opacity-40" style={{ backgroundImage: "repeating-linear-gradient(0deg, transparent 0 27px, var(--border) 27px 28px)" }} />
      <div className="hero-stage absolute inset-0 flex items-center justify-center">
        <div className="hero-rotor relative" style={{ width: size, height: size }}>
          {faces}
          <div
            className="hero-float absolute left-1/2 top-1/2 -ml-24 -mt-24 size-48 rounded-xl border border-low/40"
            style={{ ["--z" as string]: "-120px", transform: "translateZ(-120px)" }}
          />
          <div
            className="hero-float absolute left-1/2 top-1/2 -ml-32 -mt-32 size-64 rounded-xl border border-primary/25"
            style={{ ["--z" as string]: "-180px", transform: "translateZ(-180px)", animationDelay: "-2s" }}
          />
        </div>
      </div>
      <div className="hero-sweep absolute inset-y-4 w-0.5 bg-foreground shadow-[0_0_12px_2px_var(--primary)]" />
      <div className="absolute inset-x-0 bottom-0 flex items-center justify-between px-4 py-2 font-mono text-[11px] text-muted-foreground">
        <span>1 = C</span>
        <span>4/4</span>
        <span>♩ = 120</span>
      </div>
    </div>
  );
}
