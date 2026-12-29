export interface Span {
  start: number;
  end: number;
  ids: string[];
}

export type CellKey = "insert" | "resonance" | "annUpper" | "upper" | "annLower" | "lower" | "lyrics";

export interface PlanPos {
  m: number;
  b: number;
  n: number;
}

export interface PlanRange {
  from: PlanPos;
  to: PlanPos;
}

export type PlanKind = "intro" | "main" | "inter" | "outro";

export interface PlanSeg {
  id: string;
  kind: PlanKind;
  from: PlanPos;
  to: PlanPos;
  jumps: PlanRange[];
}

export interface Project {
  id: string;
  name: string;
  key: string;
  semitone: number;
  timeNum: number;
  timeDen: number;
  groove: string;
  bpm: number;
  dance: string;
  pack: string;
  measures: number;
  sections: Record<number, string>;
  plan?: PlanSeg[];
  cells: Partial<Record<CellKey, Record<number, string>>>;
  transition: Record<number, string>;
  spans: { upper: Span[]; lower: Span[]; rhythm: Span[] };
  resonance: { enabled: boolean; instrument: string; mode?: "sync" | "vary"; instruments?: string[] };
  field: { mode: string; pan: Record<string, number> };
  updatedAt: number;
}

export type TrackKind = "measure" | "cell" | "auto" | "mcell" | "ann" | "melody" | "span";

export interface TrackDef {
  n: number;
  key: string;
  label: string;
  kind: TrackKind;
  hint: string;
}

export const TRACKS: TrackDef[] = [
  { n: 1, key: "measure", label: "分節數", kind: "measure", hint: "小節編號與段落" },
  { n: 2, key: "insert", label: "插音軌", kind: "cell", hint: "人聲、動物聲、情境配音" },
  { n: 3, key: "resonance", label: "配音軌", kind: "auto", hint: "降八度共鳴墊底" },
  { n: 4, key: "transition", label: "配音樂器", kind: "mcell", hint: "過門情境樂器" },
  { n: 5, key: "annUpper", label: "上音軌註記", kind: "ann", hint: "上音軌專屬符號" },
  { n: 6, key: "upper", label: "上音軌", kind: "melody", hint: "上音軌簡譜" },
  { n: 7, key: "upperInst", label: "上音軌樂器別", kind: "span", hint: "上音軌樂器" },
  { n: 8, key: "annLower", label: "下音軌註記", kind: "ann", hint: "下音軌專屬符號" },
  { n: 9, key: "lower", label: "下音軌", kind: "melody", hint: "下音軌簡譜（主旋律）" },
  { n: 10, key: "lowerInst", label: "下音軌樂器別", kind: "span", hint: "下音軌樂器" },
  { n: 11, key: "rhythm", label: "節奏器", kind: "span", hint: "節奏組合" },
  { n: 12, key: "lyrics", label: "歌詞軌", kind: "cell", hint: "依拍填入歌詞" },
];
