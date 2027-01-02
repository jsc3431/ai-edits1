"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Pause, Play, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DancePicker } from "./dance-picker";
import { DANCES, DANCE_RHYTHMS, INSTRUMENTS, INSTRUMENT_MAP, PACKS, danceRhythmId } from "@/lib/music/catalog";
import { getAudio, playNote } from "@/lib/music/synth";
import { startRhythmLoop } from "@/lib/music/rhythm-loop";
import { cn } from "@/lib/utils";
import { TopBar } from "./top-bar";
import { Keyboard3D, type KeyboardLayout } from "./keyboard-3d";
import { GuzhengBoard } from "./guzheng-board";
import { GayageumBoard } from "./gayageum-board";
import { GuqinBoard } from "./guqin-board";
import { YangqinBoard } from "./yangqin-board";
import { GlockenspielBoard } from "./glockenspiel-board";
import { KalimbaBoard } from "./kalimba-board";
import { HandpanBoard } from "./handpan-board";
import { PanpipeBoard } from "./panpipe-board";
import { HarmonicaBoard } from "./harmonica-board";
import { StringBoard, GUITAR, UKULELE, SHAMISEN, OUD, SITAR, MORIN_KHUUR, PIPA, YUEQIN, LIUQIN, RUAN, ERHU, VIOLIN, BANJO, MANDOLIN, ELECTRIC_BASS } from "./string-board";
import { InstrumentViewport } from "./instrument-viewport";
import { ScaleToFit } from "./scale-to-fit";
import { AcousticGuitarBoard, ACOUSTIC_ASPECT, ACOUSTIC_DEFAULT_ZOOM, ACOUSTIC_FOCUS } from "./acoustic-guitar-board";

const STRING_TUNINGS: Record<string, typeof GUITAR | undefined> = {
  ukulele: UKULELE,
  shamisen: SHAMISEN,
  oud: OUD,
  sitar: SITAR,
  morin: MORIN_KHUUR,
  pipa: PIPA,
  yueqin: YUEQIN,
  liuqin: LIUQIN,
  ruan: RUAN,
  erhu: ERHU,
  violin: VIOLIN,
  banjo: BANJO,
  mandolin: MANDOLIN,
};
import { ElectricGuitarBoard, GUITAR_ASPECT, GUITAR_DEFAULT_ZOOM, GUITAR_FOCUS } from "./electric-guitar-board";
import { TaishoBoard, DanBauBoard } from "./plucked-boards";
import { OcarinaBoard } from "./ocarina-board";
import { AccordionBoard } from "./accordion-board";
import { HarpBoard } from "./harp-board";
import { WindBoard } from "./wind-board";
import { InstrumentPhoto } from "./instrument-photo";
import { PhotoBoard, PHOTO_BOARDS } from "./photo-board";
import { PhotoStageBoard, PHOTO_STAGE } from "./photo-stage-board";
import { ViolinBoard, VIOLIN_ASPECT, VIOLIN_DEFAULT_ZOOM, VIOLIN_FOCUS } from "./violin-board";
import { UkuleleBoard, UKULELE_ASPECT, UKULELE_DEFAULT_ZOOM, UKULELE_FOCUS } from "./ukulele-board";
import { MandolinBoard, MANDOLIN_ASPECT, MANDOLIN_DEFAULT_ZOOM, MANDOLIN_FOCUS } from "./mandolin-board";
import { OudBoard, OUD_ASPECT, OUD_DEFAULT_ZOOM, OUD_FOCUS } from "./oud-board";
import { BanjoBoard, BANJO_ASPECT, BANJO_DEFAULT_ZOOM, BANJO_FOCUS } from "./banjo-board";
import { PitchControls, type Accidental, type OctaveShift } from "./pitch-controls";
import { useI18n } from "@/lib/i18n";
import { instrumentHelp } from "@/lib/instrument-help";

const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const midiOf = (deg: number) => 60 + MAJOR[(deg - 1) % 7] + (deg > 7 ? 12 : 0);
const MELODIES = [
  [1, 2, 3, 1, 3, 1, 3],
  [3, 4, 5, 3, 4, 5],
  [5, 5, 6, 5, 8, 7],
  [1, 3, 5, 3, 1],
  [5, 6, 5, 3, 2, 1],
];
const ZHENG_MELODIES = [
  [1, 2, 3, 5, 6, 8, 6, 5, 3, 2, 1],
  [3, 5, 6, 5, 3, 2, 1, 2, 3],
  [5, 5, 6, 8, 6, 5, 3, 2, 3],
  [1, 3, 5, 3, 6, 5, 3, 2, 1],
  [6, 5, 3, 5, 6, 8, 6, 5, 3],
];
type Kind = "piano" | "yangqin" | "glock" | "marimba" | "kalimba" | "handpan" | "panpipe" | "zheng" | "guqin" | "harmonica" | "ukulele" | "guitar" | "ocarina" | "accordion" | "harp" | "shamisen" | "oud" | "sitar" | "morin" | "pipa" | "yueqin" | "liuqin" | "ruan" | "erhu" | "violin" | "cello" | "banjo" | "mandolin" | "eguitar" | "koto" | "gayageum" | "dizi" | "xiao" | "suona" | "sax" | "flute" | "clarinet" | "ebass" | "taisho" | "danbau" | "indian" | "trombone";

interface KindConfig {
  id: Kind;
  label: string;
  pack: string;
  inst: string;
  horizontal: boolean;
  soundOffset?: number;
  longSongs?: boolean;
  hint?: string;
}

const KINDS: KindConfig[] = [
  { id: "piano", label: "鋼琴 / Piano", pack: "west", inst: "鋼琴", horizontal: false },
  { id: "yangqin", label: "揚琴 / Yangqin", pack: "cn", inst: "揚琴", horizontal: false },
  { id: "glock", label: "鐘琴 / Glockenspiel", pack: "west", inst: "鐘琴", horizontal: false },
  { id: "marimba", label: "木琴 / Marimba", pack: "west", inst: "馬林巴木琴", horizontal: false },
  { id: "kalimba", label: "卡林巴 / Kalimba", pack: "world", inst: "卡林巴", horizontal: false, hint: "用拇指撥琴齒尖端。真實拇指琴的最低音在正中央，其餘音左右交錯往外越來越高，畫面也是這樣排列。" },
  { id: "handpan", label: "手碟 / Handpan", pack: "world", inst: "手碟", horizontal: false, hint: "中央是低音 1，外圈由上方順時針是 2 3 4 5 6 7 和高音 1。手指輕敲音場，也可以滑過連奏。" },
  { id: "panpipe", label: "排笛 / Panpipes", pack: "world", inst: "排笛", horizontal: false, hint: "管子越短音越高。手指在管口上橫向滑過，就像吹排笛一樣連奏。" },
  { id: "ocarina", label: "陶笛 / Ocarina", pack: "world", inst: "陶笛", horizontal: false, hint: "八個指孔，由左上到右下是 1 2 3 4 5 6 7 和高音 1。手指在孔上滑過可以連奏。" },
  { id: "accordion", label: "手風琴 / Accordion", pack: "world", inst: "手風琴", horizontal: false, hint: "這是右手的八個琴鍵，由左到右是 1 到 7 和高音 1。上面的風箱和下面的按鈕只是造型。" },
  { id: "harp", label: "箜篌 / Konghou", pack: "cn", inst: "箜篌", horizontal: false, hint: "十二根弦，弦越短音越高。手指由左向右滑過所有弦，就是刮奏。" },
  { id: "indian", label: "印度琴 / Sitar", pack: "world", inst: "西塔琴", horizontal: false, hint: "印度的長頸撥弦樂器，共 7 條主弦，粗細不同。最右兩條是節奏弦（中音 1、高音 1）。撥弦或用手指橫向掃過弦就能彈奏。" },
  { id: "trombone", label: "伸縮喇叭 / Trombone", pack: "west", inst: "長號", horizontal: false, hint: "沿著右邊的拉管由上到下是高音 1 到中音 1，越往下音越低。真長號靠拉動管子改變音高，這裡簡化成按點，手指滑過可以連奏。" },
  { id: "dizi", label: "笛子 / Dizi", pack: "cn", inst: "曲笛", horizontal: false, hint: "八個按鍵由上到下是高音 1 到中音 1，越往下越低。真笛是六個孔，這裡為了方便練習簡化成八個鍵，手指在鍵上滑過可以連奏。" },
  { id: "xiao", label: "簫 / Xiao", pack: "cn", inst: "簫", horizontal: false, hint: "八個按鍵由上到下是高音 1 到中音 1，聲音低沉柔和。真簫是按孔吹奏，這裡簡化成按鍵，手指滑過可以連奏。" },
  { id: "suona", label: "嗩吶 / Suona", pack: "cn", inst: "嗩吶", horizontal: false, hint: "八個按鍵由上到下是高音 1 到中音 1，下面的喇叭口是造型。嗩吶聲音嘹亮，手指滑過可以連奏。" },
  { id: "sax", label: "薩克斯風 / Saxophone", pack: "west", inst: "薩克斯風", horizontal: false, hint: "八個按鍵由上到下是高音 1 到中音 1。真薩克斯風的管身是彎的，這裡畫成直的方便按。手指滑過可以連奏。" },
  { id: "flute", label: "長笛 / Flute", pack: "west", inst: "長笛", horizontal: false, hint: "八個按鍵由上到下是高音 1 到中音 1，聲音明亮輕盈。手指在鍵上滑過可以連奏。" },
  { id: "clarinet", label: "單簧管 / Clarinet", pack: "west", inst: "單簧管", horizontal: false, hint: "八個按鍵由上到下是高音 1 到中音 1，聲音溫暖圓潤。手指在鍵上滑過可以連奏。" },
  { id: "shamisen", label: "三味線（橫式）/ Shamisen", pack: "world", inst: "三味線", horizontal: true, hint: "三條弦由上到下，最左邊是空弦，往右每一格高半音。點格子就會彈出那個音。" },
  { id: "oud", label: "烏德琴（橫式）/ Oud", pack: "world", inst: "烏德琴", horizontal: true, hint: "真正的烏德琴沒有品格，這裡為了方便練習，把指板分成十二格。五條弦由上到下，往右音越高。" },
  { id: "sitar", label: "西塔琴（橫式）/ Sitar", pack: "world", inst: "西塔琴", horizontal: true, hint: "六條主弦由上到下，往右每一格高半音。真正的西塔琴還有共鳴弦，這裡簡化為只彈主弦。" },
  { id: "morin", label: "馬頭琴（橫式）/ Morin khuur", pack: "world", inst: "馬頭琴", horizontal: true, hint: "只有兩條弦，真琴用弓拉奏、沒有品格。這裡把指板分成十二格方便點奏，聲音是拉弦的音色。" },
  { id: "pipa", label: "琵琶（橫式）/ Pipa", pack: "cn", inst: "琵琶", horizontal: true, hint: "四條弦由上到下，最左邊是空弦，往右每一格高半音。點格子就會彈出那個音，手指橫向滑過可以連奏，像琵琶的輪指。" },
  { id: "yueqin", label: "月琴（橫式）/ Yueqin", pack: "cn", inst: "月琴", horizontal: true, hint: "現代月琴四條弦各自定音，由細到粗是高音 2、中音 5、中音 2、低音 5，往右每一格高半音。" },
  { id: "liuqin", label: "柳琴（橫式）/ Liuqin", pack: "cn", inst: "柳琴", horizontal: true, hint: "柳琴像小一號的琵琶，聲音明亮清脆。四條弦由上到下，往右每一格高半音。" },
  { id: "ruan", label: "中阮（橫式）/ Zhongruan", pack: "cn", inst: "中阮", horizontal: true, hint: "圓形琴身，聲音圓潤柔和。四條弦由上到下，每條弦相差五度，往右每一格高半音。" },
  { id: "erhu", label: "二胡（橫式）/ Erhu", pack: "cn", inst: "二胡", horizontal: true, hint: "只有兩條弦，真琴用弓拉奏、沒有品格。這裡把指板分成十二格方便點奏，聲音是拉弦的音色。" },
  { id: "violin", label: "小提琴（橫式）/ Violin", pack: "west", inst: "小提琴", horizontal: true, hint: "四條弦由上到下是 E A D G，真琴用弓拉奏、沒有品格。這裡把指板分成十二格方便點奏，聲音是拉弦的音色。" },
  { id: "cello", label: "大提琴（橫式）/ Cello", pack: "west", inst: "大提琴", horizontal: true, soundOffset: -12, hint: "四條弦由上到下是 A D G C，真琴用弓拉奏、沒有品格。這裡把指板分成十二格方便點奏，聲音是低沉的拉弦音色。畫面上的音位和其他樂器對齊，發出的聲音會自動降低一個八度。" },
  { id: "banjo", label: "班卓琴（橫式）/ Banjo", pack: "west", inst: "班卓琴", horizontal: true, hint: "五條弦，最上面是短短的第五弦。往右每一格高半音，聲音清脆跳躍，鄉村音樂常用。" },
  { id: "mandolin", label: "曼陀林（橫式）/ Mandolin", pack: "west", inst: "曼陀林", horizontal: true, hint: "四條弦由上到下是 E A D G，和小提琴一樣。真琴是兩兩成對的雙弦，這裡簡化成單弦。" },
  { id: "eguitar", label: "電吉他（橫式）/ Electric guitar", pack: "west", inst: "電吉他", horizontal: true, hint: "六條弦由上到下是 E B G D A E，最左邊是空弦，往右每一格高半音。聲音是電吉他的音色。" },
  { id: "ebass", label: "電貝斯（橫式）/ Electric bass", pack: "west", inst: "電貝斯", horizontal: true, soundOffset: -12, hint: "四條弦由上到下是 G D A E，往右每一格高半音。貝斯真的音比譜上低很多，這裡畫面上的音位和其他樂器對齊，發出的聲音會自動降低，所以聽起來是低沉的貝斯。" },
  { id: "taisho", label: "大正琴（橫式）/ Taishogoto", pack: "west", inst: "曼陀林", horizontal: true, hint: "日本的小型按鍵弦樂器，用按鍵壓弦、另一手撥弦。這裡簡化成八個鍵，由左到右是 1 到 7 和高音 1，手指滑過可以連奏。目前音色借用撥弦的曼陀林。" },
  { id: "danbau", label: "獨弦琴（橫式）/ Dan bau", pack: "world", inst: "獨弦琴", horizontal: true, hint: "越南的單弦樂器，只有一根弦，靠彎曲弦桿改變音高。這裡簡化成弦上的八個音點，由左到右是 1 到 7 和高音 1，手指沿著弦滑過就是滑音。" },
  { id: "zheng", label: "古箏（橫式）/ Guzheng", pack: "cn", inst: "古箏", horizontal: true, longSongs: true, hint: "右邊撥弦彈奏，左邊按弦變音（幅度在古箏上方選）。指法：勾托單點、刮奏滑過多弦、搖指按住連彈、大撮同時彈低八度。" },
  { id: "guqin", label: "古琴（橫式）/ Guqin", pack: "cn", inst: "古琴", horizontal: true, longSongs: true, hint: "左手在左邊的弦上按定音點選音高，右手在右邊撥弦發聲。七根弦的空弦音不同，按得越往右音越高。一隻手玩時，把左手改成「鎖定」，點一下定音點就會固定。" },
  { id: "harmonica", label: "口琴（橫式）/ Harmonica", pack: "west", inst: "口琴", horizontal: true, hint: "十一個孔，上排是吹氣的音，下排是吸氣的音，由左到右從低音 1 一路到高高音 1。按住上方的 \u266D 或 \u266F 可以升降半音。這是方便練習的簡化版。" },
  { id: "ukulele", label: "烏克麗麗（橫式）/ Ukulele", pack: "west", inst: "烏克麗麗", horizontal: true, hint: "四條弦由上到下是 A E C G，最左邊是空弦，往右每一格高半音。點格子就會彈出那個音，同一個音在不同弦上也找得到。" },
  { id: "guitar", label: "木吉他（橫式）/ Guitar", pack: "west", inst: "木吉他", horizontal: true, hint: "六條弦由上到下是 E B G D A E，最左邊是空弦，往右每一格高半音。格子上的數字是簡譜音名，暗的格子是半音。" },
  { id: "gayageum", label: "伽倻琴（橫式）/ Gayageum", pack: "world", inst: "伽倻琴", horizontal: true, hint: "韓國的傳統弦樂器，十二根弦，由上到下是高音到低音。琴馬右側彈全音，琴馬左側彈升半音（標有 \u266F）。手指橫向滑過所有弦，就是刮奏。" },
  { id: "koto", label: "日本箏（橫式）/ Koto", pack: "world", inst: "日本箏", horizontal: true, hint: "十三根弦橫放，由上到下依序是一到十，再來是斗、為、巾，音由低到高。音階是「平調子」（以 D 為主音的五聲音階：D、降E、G、A、降B）。手指由上向下滑過所有弦，就是刮奏。真正的日本箏每根弦下有可移動的琴柱，這裡固定為平調子。" },
];
const PORTRAIT_KINDS = KINDS.filter((k) => !k.horizontal);
const LANDSCAPE_KINDS = KINDS.filter((k) => k.horizontal);
const ACCIDENTAL_KINDS = new Set<Kind>(["yangqin", "glock", "marimba", "kalimba", "handpan", "panpipe", "ocarina", "accordion", "harp", "harmonica", "koto", "indian", "trombone", "gayageum", "dizi", "xiao", "suona", "sax", "flute", "clarinet", "taisho", "danbau"]);
const OCTAVE_KINDS = new Set<Kind>(["handpan", "panpipe", "ocarina", "accordion", "harp", "koto", "indian", "trombone", "gayageum", "dizi", "xiao", "suona", "sax", "flute", "clarinet", "taisho", "danbau", "shamisen", "erhu"]);
const INLINE_CONTROL_KINDS = new Set<Kind>(["harmonica", "taisho", "danbau"]);
  // 照片與自創樂器上下並排的樂器：兩塊樂器上方各放一組按鈕
  const STACKED_CONTROL_KINDS = new Set<Kind>(["yangqin", "glock", "marimba", "kalimba", "handpan", "panpipe", "ocarina", "accordion", "harp", "dizi", "xiao", "suona", "sax", "flute", "clarinet"]);
const NO_DANCE = "none";
const KEY_NAMES = ["C", "C\u266F/D\u266D", "D", "D\u266F/E\u266D", "E", "F", "F\u266F/G\u266D", "G", "G\u266F/A\u266D", "A", "A\u266F/B\u266D", "B"];

const KEY_SIGS = ["無升降", "5\u266D", "2\u266F", "3\u266D", "4\u266F", "1\u266D", "6\u266D", "1\u266F", "4\u266D", "3\u266F", "2\u266D", "5\u266F"];

export function InstrumentPractice({ onBack }: { onBack: () => void }) {
  const { t } = useI18n();
  const [packId, setPackId] = useState("west");
  const [instId, setInstId] = useState("鋼琴");
  const [layout, setLayout] = useState<KeyboardLayout>("vertical");
  const [melody, setMelody] = useState<number[]>(MELODIES[0]);
  const [step, setStep] = useState(0);
  const [score, setScore] = useState({ ok: 0, bad: 0 });
  const [flash, setFlash] = useState<"ok" | "bad" | null>(null);
  const [danceId, setDanceId] = useState(NO_DANCE);
  const [bpm, setBpm] = useState(100);
  const [playing, setPlaying] = useState(false);
  const [portrait, setPortrait] = useState(false);
  const [keyShift, setKeyShift] = useState(0);
  const [kind, setKind] = useState<Kind>("piano");
  const [accidental, setAccidental] = useState<Accidental>(0);
  const [octave, setOctave] = useState<OctaveShift>(0);
  const [artic, setArtic] = useState("");
  const articTimer = useRef(0);
  const lastHit = useRef<{ midi: number; t: number; count: number } | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const settingsRef = useRef<HTMLElement>(null);

  const pack = PACKS.find((p) => p.id === packId) ?? PACKS[1];
  const list = useMemo(() => INSTRUMENTS.filter((i) => i.voice !== "perc" && pack.filter(i)), [pack]);
  const dance = DANCES.find((d) => d.id === danceId);
  const danceRhythm = dance ? DANCE_RHYTHMS.find((r) => r.id === danceRhythmId(dance.id)) : undefined;
  const target = midiOf(melody[step]);
  const wide = layout === "horizontal";
  const cfg = KINDS.find((k) => k.id === kind) ?? KINDS[0];
  const helpPage = useMemo(() => {
    const pages = instrumentHelp(kind, { octave: OCTAVE_KINDS.has(kind), accidental: ACCIDENTAL_KINDS.has(kind) });
    return { id: `inst-${kind}`, ...pages };
  }, [kind]);
  const hBoard = cfg.horizontal && kind !== "piano";
  const songs = cfg.longSongs ? ZHENG_MELODIES : MELODIES;
  const openSettings = () => settingsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  useEffect(() => {
    const update = () => setPortrait(window.innerHeight > window.innerWidth);
    update();
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
    };
  }, []);

  useEffect(() => {
    if (!playing || !danceRhythm) return;
    return startRhythmLoop(danceRhythm, bpm, dance?.den);
  }, [playing, danceRhythm, bpm, dance?.den]);

  function changePack(id: string) {
    setPackId(id);
    const first = INSTRUMENTS.find((i) => i.voice !== "perc" && (PACKS.find((p) => p.id === id) ?? PACKS[1]).filter(i));
    if (first) setInstId(first.id);
  }

  function changeDance(id: string) {
    const d = DANCES.find((x) => x.id === id);
    if (!d) {
      setDanceId(NO_DANCE);
      setPlaying(false);
      return;
    }
    if (id === danceId && playing) {
      setPlaying(false);
      return;
    }
    setDanceId(id);
    setBpm(d.bpm);
    setPlaying(true);
  }

  function changeKind(next: Kind) {
    if (next === kind) return;
    const config = KINDS.find((k) => k.id === next) ?? KINDS[0];
    setKind(next);
    setAccidental(0);
    setOctave(0);
    setStep(0);
    setScore({ ok: 0, bad: 0 });
    setLayout(config.horizontal ? "horizontal" : "vertical");
    setPackId(config.pack);
    setInstId(config.inst);
    setMelody((config.longSongs ? ZHENG_MELODIES : MELODIES)[0]);
  }

  function showArtic(text: string) {
    setArtic(text);
    window.clearTimeout(articTimer.current);
    articTimer.current = window.setTimeout(() => setArtic(""), 1200);
  }

  function trackArticulation(midi: number) {
    const now = performance.now();
    const last = lastHit.current;
    let count = 1;
    if (last) {
      const gap = now - last.t;
      if (midi === last.midi && gap >= 60 && gap <= 260) {
        count = last.count + 1;
        if (count >= 3) showArtic("顫音");
      } else if (gap >= 60 && gap <= 160 && Math.abs(midi - last.midi) >= 2 && Math.abs(midi - last.midi) <= 12) {
        showArtic(midi > last.midi ? "上滑音" : "下滑音");
      }
    }
    lastHit.current = { midi, t: now, count };
  }

  function soundOnly(midi: number) {
    trackArticulation(midi);
    const c = getAudio();
    const inst = INSTRUMENT_MAP.get(instId) ?? INSTRUMENT_MAP.get("鋼琴")!;
    playNote(c, c.destination, inst, midi + (cfg.soundOffset ?? 0) + keyShift + accidental + octave * 12, c.currentTime + 0.01, 0.7, 0.9);
  }

  function soundShaped(midi: number, duration: number, volume: number) {
  trackArticulation(midi);
  if (duration <= 0.15) showArtic("急按（短觸音）");
  else if (duration >= 2.5) showArtic("長按（延長音）");
  const c = getAudio();
  const inst = INSTRUMENT_MAP.get(instId) ?? INSTRUMENT_MAP.get("鋼琴")!;
  playNote(c, c.destination, inst, midi + (cfg.soundOffset ?? 0) + keyShift + accidental + octave * 12, c.currentTime + 0.01, duration, volume);
  }

  function press(midi: number) {
  soundOnly(midi);
    if (accidental !== 0 || octave !== 0) return;
    const ok = midi === target;
    setFlash(ok ? "ok" : "bad");
    window.setTimeout(() => setFlash(null), 400);
    setScore((s) => (ok ? { ...s, ok: s.ok + 1 } : { ...s, bad: s.bad + 1 }));
    if (ok) setStep((s) => (s + 1 >= melody.length ? 0 : s + 1));
  }

  function listen() {
    const c = getAudio();
    const inst = INSTRUMENT_MAP.get(instId) ?? INSTRUMENT_MAP.get("鋼琴")!;
    melody.forEach((d, i) => playNote(c, c.destination, inst, midiOf(d) + (cfg.soundOffset ?? 0) + keyShift, c.currentTime + 0.1 + i * 0.5, 0.45, 0.9));
  }

  const showAccidental = ACCIDENTAL_KINDS.has(kind);
  const showOctave = OCTAVE_KINDS.has(kind);
  const inlineControls = INLINE_CONTROL_KINDS.has(kind);
  const pitchControls =
    showAccidental || showOctave ? (
      <PitchControls
        accidental={accidental}
        onAccidental={setAccidental}
        octave={octave}
        onOctave={setOctave}
        showOctave={showOctave}
        showAccidental={showAccidental}
      />
    ) : null;

  const total = score.ok + score.bad;
  const pct = total ? Math.round((score.ok / total) * 100) : 0;

  const instrumentPicker = wide ? (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label={t("iNameGroup")}>
      {list.map((i) => (
        <Button key={i.id} size="sm" variant={i.id === instId ? "default" : "outline"} aria-pressed={i.id === instId} onClick={() => setInstId(i.id)}>
          {i.name}
        </Button>
      ))}
    </div>
  ) : (
    <Select value={instId} onValueChange={setInstId}>
      <SelectTrigger aria-label={t("iPickName")}><SelectValue /></SelectTrigger>
      <SelectContent>
        {list.map((i) => (
          <SelectItem key={i.id} value={i.id}>{i.name}（{i.sub}）</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );

  const dancePicker = <DancePicker value={danceId} noneValue={NO_DANCE} noneLabel={t("noDance")} wide={wide} onChange={changeDance} />;

  const frameStyle: React.CSSProperties | undefined = wide
    ? portrait
      ? { position: "fixed", top: 0, left: 0, width: "100dvh", height: "100dvw", transformOrigin: "top left", transform: "translateX(100dvw) rotate(90deg)", containerType: "size" }
      : { position: "fixed", inset: 0, containerType: "size" }
    : undefined;

  return (
    <div className={cn("flex flex-col bg-background", wide ? "z-50 overflow-hidden" : "min-h-dvh")} style={frameStyle}>
      <TopBar help="pinst" helpCustom={helpPage} onBack={() => { setPlaying(false); onBack(); }} title={t("iTitle")} />
      <div className="flex items-center justify-center gap-2 px-3 py-1 text-xs" aria-live="polite">
        <span className="rounded-md bg-primary px-2 py-0.5 font-semibold text-primary-foreground">
          {`1 = ${KEY_NAMES[keyShift]}　調號 ${KEY_SIGS[keyShift]}`}
        </span>
        {artic && <span className="rounded-md bg-secondary px-2 py-0.5 font-medium text-secondary-foreground">{artic}</span>}
      </div>
      <div className={cn(wide && "min-h-0 flex-1 overflow-auto overscroll-contain")}>
      {hBoard && (
        <div ref={boardRef} className="mx-auto pb-3 pt-1" style={{ width: "88cqw" }}>
          <div style={{ height: `calc((100cqh - 4.5rem) * ${kind === "gayageum" ? 2.3 : 1.15})` }}>
            {kind === "zheng" && !PHOTO_STAGE[kind] && <GuzhengBoard targetMidi={target} onPress={press} onSound={soundOnly} onOpenSettings={openSettings} />}
            {kind === "guqin" && !PHOTO_STAGE[kind] && <GuqinBoard targetMidi={target} rotated={portrait} onPress={press} onSound={soundOnly} onOpenSettings={openSettings} />}
            {kind === "harmonica" && (
              <PhotoStageBoard key={kind} kind={kind} controls={pitchControls} overlay={<HarmonicaBoard targetMidi={target} onPress={press} onSound={soundOnly} />} onPress={press} onSound={soundOnly} onNote={soundShaped} />
            )}
            {kind === "taisho" && !PHOTO_STAGE[kind] && (
              <div className="flex h-full flex-col gap-2">
                {pitchControls}
                <div className="min-h-0 flex-1">
                  <TaishoBoard targetMidi={target} onPress={press} onSound={soundOnly} />
                </div>
              </div>
            )}
            {kind === "danbau" && !PHOTO_STAGE[kind] && (
              <div className="flex h-full flex-col gap-2">
                {pitchControls}
                <div className="min-h-0 flex-1">
                  <DanBauBoard targetMidi={target} onPress={press} onSound={soundOnly} />
                </div>
              </div>
            )}
            {kind === "violin" && !PHOTO_STAGE[kind] && (
              <InstrumentViewport label="小提琴" aspect={VIOLIN_ASPECT} defaultZoom={VIOLIN_DEFAULT_ZOOM} focus={VIOLIN_FOCUS} controls={pitchControls}>
                <ViolinBoard targetMidi={target} onPress={press} onSound={soundOnly} />
              </InstrumentViewport>
            )}
            {kind === "gayageum" && (
              <div className="grid h-full grid-rows-2 gap-3">
                <div className="h-full min-h-0 overflow-hidden">
                  <PhotoStageBoard key={kind} kind={kind} targetMidi={target} controls={pitchControls} onPress={press} onSound={soundOnly} onNote={soundShaped} />
                </div>
                <div className="flex h-full min-h-0 flex-col gap-2 overflow-hidden">
                  {pitchControls}
                  <div className="min-h-0 flex-1">
                    <GayageumBoard targetMidi={target} onPress={press} onSound={soundOnly} />
                  </div>
                </div>
              </div>
            )}
            {PHOTO_STAGE[kind] && kind !== "harmonica" && kind !== "gayageum" && <PhotoStageBoard key={kind} kind={kind} targetMidi={target} controls={pitchControls} onPress={press} onSound={soundOnly} onNote={soundShaped} />}
            {PHOTO_BOARDS[kind] && !PHOTO_STAGE[kind] && (
              <PhotoBoard key={kind} spec={PHOTO_BOARDS[kind]} targetMidi={target} controls={pitchControls} onPress={press} onSound={soundOnly} />
            )}
            {kind === "ukulele" && !PHOTO_STAGE[kind] && (
              <InstrumentViewport label="烏克麗麗" aspect={UKULELE_ASPECT} defaultZoom={UKULELE_DEFAULT_ZOOM} focus={UKULELE_FOCUS} controls={pitchControls}>
                <UkuleleBoard targetMidi={target} onPress={press} onSound={soundOnly} />
              </InstrumentViewport>
            )}
            {kind === "banjo" && !PHOTO_STAGE[kind] && (
              <InstrumentViewport label="班卓琴" aspect={BANJO_ASPECT} defaultZoom={BANJO_DEFAULT_ZOOM} focus={BANJO_FOCUS} controls={pitchControls}>
                <BanjoBoard targetMidi={target} onPress={press} onSound={soundOnly} />
              </InstrumentViewport>
            )}
            {kind === "mandolin" && !PHOTO_STAGE[kind] && (
              <InstrumentViewport label="曼陀林" aspect={MANDOLIN_ASPECT} defaultZoom={MANDOLIN_DEFAULT_ZOOM} focus={MANDOLIN_FOCUS} controls={pitchControls}>
                <MandolinBoard targetMidi={target} onPress={press} onSound={soundOnly} />
              </InstrumentViewport>
            )}
            {kind === "oud" && !PHOTO_STAGE[kind] && (
              <InstrumentViewport label="烏德琴" aspect={OUD_ASPECT} defaultZoom={OUD_DEFAULT_ZOOM} focus={OUD_FOCUS} controls={pitchControls}>
                <OudBoard targetMidi={target} onPress={press} onSound={soundOnly} />
              </InstrumentViewport>
            )}
            {STRING_TUNINGS[kind] && !PHOTO_BOARDS[kind] && !PHOTO_STAGE[kind] && kind !== "violin" && kind !== "banjo" && kind !== "erhu" && kind !== "pipa" && kind !== "shamisen" && kind !== "ukulele" && kind !== "mandolin" && kind !== "oud" && (
              <InstrumentViewport label={STRING_TUNINGS[kind].label} aspect={3.4} defaultZoom={1} focus={{ x: 0.5, y: 0.5 }} controls={pitchControls}>
                <ScaleToFit width={1360} height={400}>
                  <StringBoard tuning={STRING_TUNINGS[kind]} targetMidi={target} onPress={press} onSound={soundOnly} />
                </ScaleToFit>
              </InstrumentViewport>
            )}
            {kind === "guitar" && !PHOTO_STAGE[kind] && (
              <InstrumentViewport label="木吉他" aspect={ACOUSTIC_ASPECT} defaultZoom={ACOUSTIC_DEFAULT_ZOOM} focus={ACOUSTIC_FOCUS} controls={pitchControls}>
                <AcousticGuitarBoard targetMidi={target} onPress={press} onSound={soundOnly} />
              </InstrumentViewport>
            )}
            {kind === "eguitar" && !PHOTO_STAGE[kind] && (
              <InstrumentViewport label="電吉他" aspect={GUITAR_ASPECT} defaultZoom={GUITAR_DEFAULT_ZOOM} focus={GUITAR_FOCUS} controls={pitchControls}>
                <ElectricGuitarBoard targetMidi={target} onPress={press} onSound={soundOnly} />
              </InstrumentViewport>
            )}
            {kind === "ebass" && !PHOTO_STAGE[kind] && (
              <InstrumentViewport label={ELECTRIC_BASS.label} aspect={3.4} defaultZoom={1} focus={{ x: 0.5, y: 0.5 }} controls={pitchControls}>
                <ScaleToFit width={1360} height={400}>
                  <StringBoard tuning={ELECTRIC_BASS} targetMidi={target} onPress={press} onSound={soundOnly} />
                </ScaleToFit>
              </InstrumentViewport>
            )}
          </div>
        </div>
      )}
      <main
        ref={settingsRef}
        className={cn("mx-auto flex w-full flex-1 flex-col gap-4 px-3 pt-4", wide ? "max-w-none pb-4" : "max-w-xl pb-40")}
        style={wide ? { minWidth: "calc(100% + 4rem)" } : undefined}
      >
        <div className={cn(wide ? "grid gap-4 @xl:grid-cols-2" : "contents")}>
        <section aria-label={t("iPickSection")} className="flex flex-col gap-2">
          {hBoard && (
            <Button size="sm" variant="secondary" onClick={() => boardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}>
              {`回到${cfg.label.split(" / ")[0].replace("（橫式）", "")} / Back`}
            </Button>
          )}
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="練習樂器 / Instrument">
            <Select value={cfg.horizontal ? "" : kind} onValueChange={(v) => changeKind(v as Kind)}>
              <SelectTrigger
                aria-label={`直式樂器 / Portrait（${PORTRAIT_KINDS.length}）`}
                className={cn("w-full", !cfg.horizontal && "border-primary bg-primary/10")}
              >
                <SelectValue placeholder={`直式樂器（${PORTRAIT_KINDS.length}）`} />
              </SelectTrigger>
              <SelectContent side="top" collisionPadding={{ top: 12, bottom: 96 }}>
                {PORTRAIT_KINDS.map((k) => (
                  <SelectItem key={k.id} value={k.id}>{k.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={cfg.horizontal ? kind : ""} onValueChange={(v) => changeKind(v as Kind)}>
              <SelectTrigger
                aria-label={`橫式樂器 / Landscape（${LANDSCAPE_KINDS.length}）`}
                className={cn("w-full", cfg.horizontal && "border-primary bg-primary/10")}
              >
                <SelectValue placeholder={`橫式樂器（${LANDSCAPE_KINDS.length}）`} />
              </SelectTrigger>
              <SelectContent side="top" collisionPadding={{ top: 12, bottom: 96 }}>
                {LANDSCAPE_KINDS.map((k) => (
                  <SelectItem key={k.id} value={k.id}>{k.label.replace("（橫式）", "")}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-start gap-3">
  <InstrumentPhoto kind={kind} name={cfg.label.split(" / ")[0].replace("（橫式）", "")} description={cfg.hint} />
  {cfg.hint && <p className="text-sm leading-relaxed text-muted-foreground">{cfg.hint}</p>}
  </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label={t("iPackGroup")}>
            {PACKS.map((p) => (
              <Button key={p.id} size="sm" variant={p.id === packId ? "default" : "outline"} aria-pressed={p.id === packId} onClick={() => changePack(p.id)}>
                {p.name}
              </Button>
            ))}
          </div>
          {instrumentPicker}
          <div className="flex flex-wrap gap-1" role="group" aria-label="Key / 調">
            {KEY_NAMES.map((name, i) => (
              <Button key={name} size="sm" className="h-8 px-2 text-xs" variant={i === keyShift ? "default" : "outline"} aria-pressed={i === keyShift} onClick={() => setKeyShift(i)}>
                {name}
              </Button>
            ))}
          </div>
        </section>

        <section aria-label={t("danceSection")} className="flex flex-col gap-2 rounded-lg border border-border bg-card p-3">
          <div className="flex items-start gap-2">
            {dancePicker}
            <Button size="icon" className="shrink-0" variant={playing ? "default" : "secondary"} disabled={!danceRhythm} aria-label={playing ? t("iStopDance") : t("iPlayDance")} onClick={() => setPlaying((p) => !p)}>
              {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
            </Button>
          </div>
          {dance && (
            <>
              <p className="text-sm text-muted-foreground">{t("iBeats").replace("{n}", String(dance.num)).replace("{d}", String(dance.den)).replace("{c}", String(dance.count)).replace("{f}", dance.feel)}</p>
              <label className="flex items-center gap-3 text-sm">
                <span className="w-20 shrink-0">{t("iSpeed").replace("{bpm}", String(bpm))}</span>
                <Slider min={50} max={180} value={[bpm]} onValueChange={([v]) => setBpm(v)} aria-label={t("iSpeedLabel")} />
              </label>
            </>
          )}
        </section>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {songs.map((m, i) => (
            <Button key={i} size="sm" variant={m === melody ? "default" : "outline"} onClick={() => { setMelody(m); setStep(0); }}>
              {t("iSong").replace("{n}", String(i + 1))}
            </Button>
          ))}
          <Button size="sm" variant="secondary" onClick={listen}><Play className="size-4" />{t("iListen")}</Button>
        </div>

        <ol className="flex flex-wrap justify-center gap-2 rounded-lg border border-border bg-card p-3" aria-label={t("iScoreLabel")}>
          {melody.map((d, i) => (
            <li
              key={i}
              aria-current={i === step}
              className={cn(
                "flex size-10 items-center justify-center rounded-md font-mono text-xl",
                i < step ? "text-muted-foreground" : "text-foreground",
                i === step && "bg-primary text-primary-foreground",
              )}
            >
              {d > 7 ? "1" : d}
              {d > 7 && <span className="-mt-3 text-xs">&#729;</span>}
            </li>
          ))}
        </ol>

        <div role="status" className="flex h-6 items-center justify-center gap-2 text-sm">
          {flash === "ok" && <><Check className="size-5 text-primary" />{t("iCorrect")}</>}
          {flash === "bad" && <><X className="size-5 text-destructive" />{t("iWrong").replace("{t}", melody[step] > 7 ? t("iHigh1") : String(melody[step]))}</>}
        </div>

        {kind === "piano" && (
          <div className="flex gap-1.5" role="group" aria-label={t("iLayoutGroup")}>
            <Button size="sm" className="flex-1" variant={layout === "vertical" ? "default" : "outline"} aria-pressed={layout === "vertical"} onClick={() => setLayout("vertical")}>{t("iVertical")}</Button>
            <Button size="sm" className="flex-1" variant={layout === "horizontal" ? "default" : "outline"} aria-pressed={layout === "horizontal"} onClick={() => setLayout("horizontal")}>{t("iHorizontal")}</Button>
          </div>
        )}

        {!inlineControls && !(STACKED_CONTROL_KINDS.has(kind) && PHOTO_STAGE[kind]) && pitchControls}
        {kind === "yangqin" && PHOTO_STAGE.yangqin && (
          <div className={wide ? "h-[70dvh] min-h-[14rem]" : "h-[69dvh] min-h-[27rem]"}>
            <PhotoStageBoard key="yangqin" kind="yangqin" targetMidi={target} controls={pitchControls} onPress={press} onSound={soundOnly} onNote={soundShaped} />
          </div>
        )}
        {kind === "yangqin" && <>{pitchControls}<YangqinBoard targetMidi={target} onPress={press} onSound={soundOnly} /></>}
        {(kind === "glock" || kind === "marimba" || kind === "kalimba") && PHOTO_STAGE[kind] && (
          <div className={wide ? "h-[70dvh] min-h-[14rem]" : "h-[69dvh] min-h-[27rem]"}>
            <PhotoStageBoard key={kind} kind={kind} targetMidi={target} controls={pitchControls} onPress={press} onSound={soundOnly} onNote={soundShaped} />
          </div>
        )}
        {kind === "glock" && <>{pitchControls}<GlockenspielBoard targetMidi={target} onPress={press} onSound={soundOnly} /></>}
        {kind === "marimba" && <>{pitchControls}<GlockenspielBoard variant="wood" targetMidi={target} onPress={press} onSound={soundOnly} /></>}
        {kind === "kalimba" && <>{pitchControls}<KalimbaBoard targetMidi={target} onPress={press} onSound={soundOnly} /></>}
        {(kind === "handpan" || kind === "panpipe" || kind === "ocarina" || kind === "accordion" || kind === "harp") && PHOTO_STAGE[kind] && (
          <div className={wide ? "h-[70dvh] min-h-[14rem]" : "h-[69dvh] min-h-[27rem]"}>
            <PhotoStageBoard key={kind} kind={kind} targetMidi={target} controls={pitchControls} onPress={press} onSound={soundOnly} onNote={soundShaped} />
          </div>
        )}
        {kind === "handpan" && <>{pitchControls}<HandpanBoard targetMidi={target} onPress={press} onSound={soundOnly} /></>}
        {kind === "panpipe" && <>{pitchControls}<PanpipeBoard targetMidi={target} onPress={press} onSound={soundOnly} /></>}
        {kind === "ocarina" && <>{pitchControls}<OcarinaBoard targetMidi={target} onPress={press} onSound={soundOnly} /></>}
        {kind === "accordion" && <>{pitchControls}<AccordionBoard targetMidi={target} onPress={press} onSound={soundOnly} /></>}
        {kind === "harp" && !PHOTO_STAGE[kind] && <>{pitchControls}<HarpBoard targetMidi={target} onPress={press} onSound={soundOnly} /></>}
{(kind === "indian" || kind === "trombone") && PHOTO_STAGE[kind] && (
  <div className={wide ? "h-[70dvh] min-h-[14rem]" : "h-[84dvh] min-h-[30rem]"}>
    <PhotoStageBoard key={kind} kind={kind} targetMidi={target} onPress={press} onSound={soundOnly} onNote={soundShaped} />
  </div>
)}
{(kind === "dizi" || kind === "xiao" || kind === "suona" || kind === "sax" || kind === "flute" || kind === "clarinet") && PHOTO_STAGE[kind] && (
  <div className={wide ? "h-[70dvh] min-h-[14rem]" : "h-[84dvh] min-h-[30rem]"}>
    <PhotoStageBoard key={kind} kind={kind} targetMidi={target} controls={pitchControls} onPress={press} onSound={soundOnly} onNote={soundShaped} />
  </div>
)}
{(kind === "dizi" || kind === "xiao" || kind === "suona" || kind === "sax" || kind === "flute" || kind === "clarinet") && (
  <div className="h-[80dvh] min-h-[32rem]">
    <InstrumentViewport label="管樂" aspect={0.32} fit="height" defaultZoom={1} focus={{ x: 0.5, y: 0.4 }} controls={pitchControls}>
      <ScaleToFit width={360} height={1125} fit="height">
        <WindBoard variant={kind} targetMidi={target} onPress={press} onSound={soundOnly} />
      </ScaleToFit>
    </InstrumentViewport>
  </div>
)}
        {kind === "piano" && PHOTO_STAGE.piano && (
          <div className={wide ? "h-[70dvh] min-h-[14rem]" : "h-[69dvh] min-h-[27rem]"}>
            <PhotoStageBoard key="piano" kind="piano" targetMidi={target} onPress={press} onSound={soundOnly} onNote={soundShaped} />
          </div>
        )}
        {kind === "piano" && !wide && <Keyboard3D layout={layout} onPress={press} onGlide={soundOnly} targetMidi={target} />}

        <p className="text-center text-sm text-muted-foreground">
          {t("iStats").replace("{ok}", String(score.ok)).replace("{bad}", String(score.bad)).replace("{pct}", String(pct))}
          {total >= 5 && `　${pct >= 80 ? t("iGreat") : t("iMore")}`}
        </p>
      </main>
      </div>
      {wide && kind === "piano" && (
        <div className="shrink-0 border-t border-border bg-background px-2 pb-2 pt-2">
          <Keyboard3D layout={layout} onPress={press} onGlide={soundOnly} targetMidi={target} />
        </div>
      )}
    </div>
  );
}
