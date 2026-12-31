export interface InstrumentPhotoEntry {
  kind: string;
  label: string;
  file: string;
}

export const INSTRUMENT_PHOTOS: InstrumentPhotoEntry[] = [
  { kind: "piano", label: "鋼琴", file: "/D01.jpg" },
  { kind: "yangqin", label: "揚琴", file: "/D02.jpg" },
  { kind: "glock", label: "鐵琴／鐘琴", file: "/D03.jpg" },
  { kind: "marimba", label: "木琴", file: "/D04.jpg" },
  { kind: "kalimba", label: "卡林巴", file: "/D05.jpg" },
  { kind: "handpan", label: "手碟", file: "/D06.jpg" },
  { kind: "panpipe", label: "排笛", file: "/D07.jpg" },
  { kind: "ocarina", label: "陶笛", file: "/D08.jpg" },
  { kind: "accordion", label: "手風琴", file: "/D09.jpg" },
  { kind: "harp", label: "豎琴", file: "/D10.jpg" },
  { kind: "indian", label: "印度樂器", file: "/D11.jpg" },
  { kind: "trombone", label: "長號", file: "/D12.jpg" },
  { kind: "dizi", label: "笛子", file: "/D13.jpg" },
  { kind: "xiao", label: "洞簫", file: "/D14.jpg" },
  { kind: "suona", label: "嗩吶", file: "/D15.jpg" },
  { kind: "sax", label: "薩克斯風", file: "/D16.jpg" },
  { kind: "flute", label: "西洋笛", file: "/D17.jpg" },
  { kind: "clarinet", label: "單簧管", file: "/D18.jpg" },
  { kind: "gayageum", label: "伽倻琴", file: "/h23.jpg" },
  { kind: "koto", label: "日本箏", file: "/h24.jpg" },
  { kind: "shamisen", label: "三味線", file: "/instruments/h01-shamisen.jpg" },
  { kind: "oud", label: "烏德琴", file: "/h02.jpg" },
  { kind: "sitar", label: "西塔琴", file: "/instruments/h03-sitar.jpg" },
  { kind: "morin", label: "馬頭琴", file: "/instruments/h04-morin.jpg" },
  { kind: "pipa", label: "琵琶", file: "/instruments/h05-pipa.jpg" },
  { kind: "yueqin", label: "月琴", file: "/instruments/h06-yueqin.jpg" },
  { kind: "liuqin", label: "柳琴", file: "/instruments/h07-liuqin.jpg" },
  { kind: "ruan", label: "阮", file: "/instruments/h08-ruan.jpg" },
  { kind: "erhu", label: "二胡", file: "/instruments/h09-erhu.jpg" },
  { kind: "violin", label: "小提琴", file: "/instruments/h10-violin.jpg" },
  { kind: "cello", label: "大提琴", file: "/instruments/h11-cello.jpg" },
  { kind: "banjo", label: "班卓琴", file: "/instruments/h12-banjo.jpg" },
  { kind: "mandolin", label: "曼陀林", file: "/h13.jpg" },
  { kind: "eguitar", label: "電吉他", file: "/h14.jpg" },
  { kind: "ebass", label: "電貝斯", file: "/h15.jpg" },
  { kind: "taisho", label: "大正琴", file: "/h16.jpg" },
  { kind: "danbau", label: "越南獨弦琴", file: "/h17.jpg" },
  { kind: "zheng", label: "古箏", file: "/h18.jpg" },
  { kind: "guqin", label: "古琴", file: "/h19.jpg" },
  { kind: "harmonica", label: "口琴", file: "/h20.jpg" },
  { kind: "ukulele", label: "烏克麗麗", file: "/h21.jpg" },
  { kind: "guitar", label: "吉他", file: "/h22.jpg" },
];

export const PHOTO_FILES: Record<string, string> = Object.fromEntries(
  INSTRUMENT_PHOTOS.map((entry) => [entry.kind, entry.file]),
);

export function isPhotoKind(kind: unknown): kind is string {
  return typeof kind === "string" && Object.prototype.hasOwnProperty.call(PHOTO_FILES, kind);
}
