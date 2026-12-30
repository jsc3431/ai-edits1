"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import useSWR from "swr";

export const zh = {
  tagline: "數字簡譜 · 十二軌 · AI 編曲",
  back: "返回",
  langLabel: "語言",
  help: "說明",
  helpTranslating: "翻譯中…",
  helpClose: "關閉",
  enter: "進入編輯",
  enterHint: "完成下方三項即可進入",
  heroAlt: "動態 3D 簡譜主視覺",
  sPiTitle: "支持 Pi 生態",
  sPiBody: "以 Pi 帳號登入、以 π 計費，讓每位創作者都能在 Pi 生態中自由創作、保存與分享作品。",
  sMissionTitle: "開發宗旨",
  sMissionBody: "讓每個人都能用最熟悉的數字簡譜寫歌，把腦中的旋律變成完整編曲，降低音樂創作的門檻。",
  sVisionTitle: "開發願景",
  sVisionBody: "成為最好用的簡譜編曲工作室，讓中西樂器、世界節奏在同一條時間軸上對話。",
  sBenefitTitle: "加入會員的好處",
  sBenefitBody: "開發期間所有功能免費開放。上市後會員可使用 AI 自動編曲、掃描匯入、MP3 匯出與作品儲存，並提供初次一週免費試用。",
  sStartTitle: "如何開始使用編輯",
  sStartBody: "登入後點「進入編輯」，向上滑出功能選單，選擇手工輸入、貼上曲譜、掃描匯入或 AI 自動編輯，在十二軌上微調後播放、儲存與分享。",
  piNetTitle: "Pi 網絡",
  piTeamTitle: "加入 Pi 團隊",
  piTeamBody: "歡迎 Pi 先鋒加入 Jsc343 創作團隊，一起打造華語簡譜創作社群，分享作品、交流編曲心得。",
  memberTitle: "會員制度",
  memberBody: "上市後採訂閱制：每月 1 π、每年 10 π；初次免費試用一週；指定管理員永久免費。目前開發期間全部功能免費開放。",
  loginTitle: "登入",
  fPi: "Pi 用戶名",
  fEmail: "電子郵箱",
  fPass: "登入密碼",
  fPass2: "再次輸入密碼",
  stOk: "已完成",
  stTodo: "待填寫",
  stPending: "格式正確（待信箱驗證）",
  stBad: "格式不正確",
  stShort: "至少 8 個字元",
  stMismatch: "兩次密碼不一致",
  stWrong: "密碼錯誤",
  hubOpen: "向上滑出功能選單",
  hubClose: "收合選單",
  mManual: "手工輸入編輯",
  mPaste: "貼上曲譜編輯",
  mScan: "掃描匯入編輯",
  mListen: "聽曲匯入編輯",
  mAi: "AI 助理自動編輯",
  mPinst: "樂器演奏練習",
  mPrhythm: "節奏器敲打練習",
  mVoice: "語音歌聲錄製",
  mKaraoke: "卡拉OK唱歌錄音",
  mFoley: "情境配音蒐集",
  mAssistant: "AI小幫手",
  asAsk: "問AI小幫手",
  asHello: "你好，我是AI小幫手。這個 app 的任何操作問題都可以問我，可以打字，也可以按麥克風用說的。",
  asInput: "輸入你的問題",
  asSend: "送出問題",
  asMic: "用說的問我",
  asStop: "聆聽中，說完請按停止",
  asSpeakOn: "語音回答開",
  asSpeakOff: "語音回答關",
  asThinking: "思考中…",
  asError: "我暫時回答不了，請稍後再問一次。",
  asDenied: "沒有麥克風權限，請在瀏覽器的網站設定裡允許使用麥克風。",
  asClose: "關閉",
  asHere: "目前所在頁面",
  mWorks: "我的作品",
  mAdmin: "後台數據",
  tNotes: "音符與節拍",
  tSymbols: "簡譜符號",
  tLyrics: "歌詞",
  tInst: "樂器別",
  tRhythm: "節奏器",
  tSections: "段落與路線",
  tKey: "調性與拍號",
  tField: "音場與聲道",
  play: "整首播放",
  playSeg: "單段播放",
  stop: "停止",
  save: "儲存",
  share: "分享連結",
  exportMp3: "匯出 MP3",
  freeNow: "開發期間免費",
  hubHint: "點上方按鈕，或將下方選單往上拉，查看全部功能。",
  qsTitle: "你想做什麼？",
  qsPlay: "我想彈奏練習",
  qsPlayDesc: "鍵盤與打擊樂器，跟著舞步節奏玩",
  qsCompose: "我想編一首歌",
  qsComposeDesc: "用數字簡譜一步步輸入",
  qsAi: "我想請 AI 幫我編",
  qsAiDesc: "說出想法，由 AI 編成完整樂曲",
  qsDrum: "我想學爵士鼓",
  qsDrumDesc: "從搖滾節奏開始，跟著亮燈敲打",
  tourOpen: "新手導覽",
  tourSkip: "略過",
  tourNext: "下一步",
  tourPrev: "上一步",
  tourFinish: "開始使用",
  tourStepOf: "步驟",
  tour1Title: "選一種方式開始",
  tour1Body: "可以手工輸入簡譜、貼上曲譜、掃描匯入，或請 AI 自動編。不確定怎麼選，就選手工輸入。",
  tour2Title: "挑選樂器",
  tour2Body: "樂器分成中國、西洋、中西合奏、打擊四種，每一條音軌都可以用不同樂器。",
  tour3Title: "加上舞步節奏",
  tour3Body: "先選類別，再選舞步，點一下就會開始播放，速度會自動設成適合的值。",
  tour4Title: "播放、儲存、分享",
  tour4Body: "按「整首播放」聽聽看，滿意就儲存，也可以產生分享連結給朋友。",
  wTitle: "我的作品",
  wSamples: "範例曲",
  wSamplesHint: "點一首開啟，可以直接播放，也可以隨意修改，不會影響原本的範例。",
  wEmptyTitle: "還沒有作品",
  wEmptyDesc: "在編輯頁按「儲存」，作品就會出現在這裡。",
  wNotFound: "找不到這首作品",
  wConfirmDelete: "確定刪除「{name}」？",
  wDeleteFail: "刪除失敗，請稍後再試",
  wEdit: "編輯",
  wDelete: "刪除",
  wBackupTitle: "備份與還原",
  wBackupDesc: "把所有作品存成一個檔案，換手機或重新安裝時，可以從檔案還原。匯入的作品會另外新增，不會蓋掉現有的。",
  wBackupBtn: "備份全部作品",
  wRestoreBtn: "從備份檔還原",
  wPickFile: "選擇備份檔",
  wBackupNone: "目前沒有作品可以備份",
  wBackupDone: "已備份 {n} 首作品，請把檔案存在安全的地方",
  wBackupFail: "備份失敗，請稍後再試",
  wRestoreOk: "已還原 {n} 首作品",
  wRestorePartial: "已還原 {n} 首，另有 {m} 首無法還原",
  wRestoreBad: "這不是本 app 匯出的備份檔",
  wRestoreFail: "還原失敗，請稍後再試",
  iTitle: "樂器演奏練習",
  iPickSection: "選擇樂器",
  iPackGroup: "樂器種類",
  iNameGroup: "樂器名稱",
  iPickName: "選擇樂器名稱",
  noDance: "不加舞步節奏",
  danceSection: "舞步節奏",
  iStopDance: "停止舞步節奏",
  iPlayDance: "播放舞步節奏",
  iBeats: "{n}/{d} 拍　步數 {c}　{f}",
  iSpeed: "速度 {bpm}",
  iSpeedLabel: "舞步節奏速度",
  iSong: "曲目 {n}",
  iListen: "先聽一遍",
  iScoreLabel: "練習譜",
  iCorrect: "答對了，太棒了",
  iWrong: "再試一次，目標是 {t}",
  iHigh1: "高音 1",
  iLayoutGroup: "鍵盤排列",
  iVertical: "直式鍵盤",
  iHorizontal: "橫式鍵盤",
  iStats: "答對 {ok}　答錯 {bad}　正確率 {pct}%",
  iGreat: "表現優秀，繼續保持",
  iMore: "多練習幾次會更好",
  pTitle: "打擊樂器練習",
  pFree: "不加舞步節奏（自由敲打）",
  pPause: "暫停節奏",
  pPlay: "播放節奏",
  pBackingOff: "關閉伴奏聲",
  pBackingOn: "開啟伴奏聲",
  pPads: "敲打區",
  pHeavy: "主重音",
  pLight: "副輕音",
  pStats: "準拍 {g}　偏離 {m}",
  pNice: "節奏感很棒",
  pMore: "再跟著亮起的鼓多練習",
};

export type Dict = typeof zh;

const en: Dict = {
  tagline: "Numbered notation · 12 tracks · AI arranging",
  back: "Back",
  langLabel: "Language",
  help: "Help",
  helpTranslating: "Translating…",
  helpClose: "Close",
  enter: "Enter Editor",
  enterHint: "Complete the three fields below to enter",
  heroAlt: "Animated 3D notation hero",
  sPiTitle: "Supporting the Pi ecosystem",
  sPiBody: "Sign in with your Pi account and pay in π so every creator can compose, save and share within the Pi ecosystem.",
  sMissionTitle: "Our purpose",
  sMissionBody: "Let anyone write songs in familiar numbered notation and turn a melody in their head into a full arrangement.",
  sVisionTitle: "Our vision",
  sVisionBody: "To be the most useful numbered-notation studio, where Chinese and Western instruments and world rhythms share one timeline.",
  sBenefitTitle: "Benefits of membership",
  sBenefitBody: "Everything is free during development. After launch, members get AI arranging, scan import, MP3 export and saved works, with a one-week free trial.",
  sStartTitle: "How to start editing",
  sStartBody: "After signing in, tap Enter Editor, slide up the menu, choose manual entry, paste, scan or AI, then fine-tune on the twelve tracks, play, save and share.",
  piNetTitle: "Pi Network",
  piTeamTitle: "Join the Pi team",
  piTeamBody: "Pi Pioneers are welcome to join the Jsc343 creative team, building a community to share works and arranging tips.",
  memberTitle: "Membership",
  memberBody: "After launch: 1 π per month or 10 π per year, with a one-week free trial; designated admins are free forever. All features are free during development.",
  loginTitle: "Sign in",
  fPi: "Pi username",
  fEmail: "Email",
  fPass: "Password",
  fPass2: "Confirm password",
  stOk: "Done",
  stTodo: "Required",
  stPending: "Valid format (verification pending)",
  stBad: "Invalid format",
  stShort: "At least 8 characters",
  stMismatch: "Passwords do not match",
  stWrong: "Wrong password",
  hubOpen: "Slide up for menu",
  hubClose: "Collapse menu",
  mManual: "Manual entry",
  mPaste: "Paste score",
  mScan: "Scan import",
  mListen: "Listen import",
  mAi: "AI auto-arrange",
  mPinst: "Instrument practice",
  mPrhythm: "Rhythm tapping practice",
  mVoice: "Vocal recording",
  mKaraoke: "Karaoke sing & record",
  mFoley: "Sound collection",
  mAssistant: "AI Assistant",
  asAsk: "Ask AI",
  asHello: "Hi, I'm the AI Assistant. Ask me anything about using this app. You can type or tap the microphone and speak.",
  asInput: "Type your question",
  asSend: "Send question",
  asMic: "Ask by voice",
  asStop: "Listening, tap to stop",
  asSpeakOn: "Voice answers on",
  asSpeakOff: "Voice answers off",
  asThinking: "Thinking…",
  asError: "I can't answer right now. Please try again in a moment.",
  asDenied: "Microphone access is blocked. Please allow it in your browser's site settings.",
  asClose: "Close",
  asHere: "Current page",
  mWorks: "My works",
  mAdmin: "Admin dashboard",
  tNotes: "Notes & beats",
  tSymbols: "Symbols",
  tLyrics: "Lyrics",
  tInst: "Instruments",
  tRhythm: "Rhythm",
  tSections: "Sections & route",
  tKey: "Key & time",
  tField: "Sound field",
  play: "Play all",
  playSeg: "Play section",
  stop: "Stop",
  save: "Save",
  share: "Share link",
  exportMp3: "Export MP3",
  freeNow: "Free during development",
  hubHint: "Tap the button above, or pull the menu below up, to see everything.",
  qsTitle: "What would you like to do?",
  qsPlay: "Practice playing",
  qsPlayDesc: "Keyboard and percussion with dance rhythms",
  qsCompose: "Write a song",
  qsComposeDesc: "Enter numbered notation step by step",
  qsAi: "Let AI arrange for me",
  qsAiDesc: "Describe your idea and AI builds the full piece",
  qsDrum: "I want to learn drums",
  qsDrumDesc: "Start with a rock beat and follow the lights",
  tourOpen: "Quick tour",
  tourSkip: "Skip",
  tourNext: "Next",
  tourPrev: "Back",
  tourFinish: "Get started",
  tourStepOf: "Step",
  tour1Title: "Pick a way to start",
  tour1Body: "Type notation by hand, paste a score, scan one in, or let AI arrange it. Not sure? Choose manual entry.",
  tour2Title: "Choose instruments",
  tour2Body: "Instruments come in four groups: Chinese, Western, mixed ensemble and percussion. Every track can use a different one.",
  tour3Title: "Add a dance rhythm",
  tour3Body: "Pick a category, then a dance. One tap starts playing it, and the tempo is set for you.",
  tour4Title: "Play, save, share",
  tour4Body: "Press Play all to listen. When you like it, save it or make a share link for friends.",
  wTitle: "My works",
  wSamples: "Sample songs",
  wSamplesHint: "Tap one to open it. You can play it right away or change it freely; the original sample stays untouched.",
  wEmptyTitle: "No works yet",
  wEmptyDesc: "Press Save in the editor and your work will appear here.",
  wNotFound: "This work could not be found",
  wConfirmDelete: "Delete \"{name}\"?",
  wDeleteFail: "Could not delete. Please try again.",
  wEdit: "Edit",
  wDelete: "Delete",
  wBackupTitle: "Backup & restore",
  wBackupDesc: "Save all your works into one file. When you change phones or reinstall, restore them from that file. Restored works are added as new ones and never overwrite what you have.",
  wBackupBtn: "Back up all works",
  wRestoreBtn: "Restore from file",
  wPickFile: "Choose a backup file",
  wBackupNone: "There are no works to back up yet",
  wBackupDone: "Backed up {n} works. Keep the file somewhere safe.",
  wBackupFail: "Backup failed. Please try again.",
  wRestoreOk: "Restored {n} works",
  wRestorePartial: "Restored {n}; {m} could not be restored",
  wRestoreBad: "This is not a backup file from this app",
  wRestoreFail: "Restore failed. Please try again.",
  iTitle: "Instrument practice",
  iPickSection: "Choose an instrument",
  iPackGroup: "Instrument type",
  iNameGroup: "Instrument name",
  iPickName: "Choose instrument name",
  noDance: "No dance rhythm",
  danceSection: "Dance rhythm",
  iStopDance: "Stop dance rhythm",
  iPlayDance: "Play dance rhythm",
  iBeats: "{n}/{d} time  Steps {c}  {f}",
  iSpeed: "Speed {bpm}",
  iSpeedLabel: "Dance rhythm speed",
  iSong: "Tune {n}",
  iListen: "Listen first",
  iScoreLabel: "Practice notes",
  iCorrect: "Correct, well done",
  iWrong: "Try again, the target is {t}",
  iHigh1: "High 1",
  iLayoutGroup: "Keyboard layout",
  iVertical: "Vertical keyboard",
  iHorizontal: "Horizontal keyboard",
  iStats: "Correct {ok}  Wrong {bad}  Accuracy {pct}%",
  iGreat: "Excellent, keep it up",
  iMore: "A bit more practice will help",
  pTitle: "Percussion practice",
  pFree: "No dance rhythm (free play)",
  pPause: "Pause rhythm",
  pPlay: "Play rhythm",
  pBackingOff: "Turn backing sound off",
  pBackingOn: "Turn backing sound on",
  pPads: "Drum pads",
  pHeavy: "Strong beat",
  pLight: "Light beat",
  pStats: "On beat {g}  Off beat {m}",
  pNice: "Great sense of rhythm",
  pMore: "Practice more by following the lit drums",
};

const BASE: Record<string, Dict> = { "zh-TW": zh, en };

interface I18nValue {
  lang: string;
  setLang: (l: string) => void;
  t: (k: keyof Dict) => string;
  loading: boolean;
}

const I18nContext = createContext<I18nValue | null>(null);

const DICT_BATCH = 50;

async function fetchBatch(lang: string, dict: Record<string, string>): Promise<Record<string, string>> {
  const res = await fetch("/api/ai/translate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ lang, dict }),
  });
  if (!res.ok) throw new Error("translate failed");
  return (await res.json()) as Record<string, string>;
}

const DICT_TRIES = 4;

async function fetchBatchWithRetry(lang: string, dict: Record<string, string>): Promise<Record<string, string>> {
  for (let attempt = 1; attempt <= DICT_TRIES; attempt++) {
    try {
      const out = await fetchBatch(lang, dict);
      if (Object.keys(out).length > 0) return out;
    } catch {
      // retry after a short pause
    }
    await new Promise((r) => setTimeout(r, 700 * attempt));
  }
  return {};
}

async function fetchTranslation([, lang]: [string, string]): Promise<Dict> {
  const entries = Object.entries(en) as [string, string][];
  const batches: Record<string, string>[] = [];
  for (let i = 0; i < entries.length; i += DICT_BATCH) {
    batches.push(Object.fromEntries(entries.slice(i, i + DICT_BATCH)));
  }
  const results = await Promise.all(batches.map((b) => fetchBatchWithRetry(lang, b)));
  const merged = Object.assign({}, ...results) as Partial<Dict>;
  if (Object.keys(merged).length === 0) throw new Error("translate failed");
  return merged as Dict;
}

export function I18nProvider({
  children,
  initialLang = "zh-TW",
  onChange,
}: {
  children: ReactNode;
  initialLang?: string;
  onChange?: (l: string) => void;
}) {
  const [lang, setLangState] = useState(initialLang);
  const needsRemote = !BASE[lang];
  const { data, isLoading } = useSWR(needsRemote ? ["translate", lang] : null, fetchTranslation, {
    revalidateOnFocus: false,
    revalidateIfStale: false,
  });
  const dict: Dict = BASE[lang] ?? { ...en, ...(data ?? {}) };
  const setLang = useCallback(
    (l: string) => {
      setLangState(l);
      onChange?.(l);
    },
    [onChange],
  );
  const value = useMemo<I18nValue>(
    () => ({ lang, setLang, t: (k) => dict[k] ?? zh[k], loading: needsRemote && isLoading }),
    [lang, setLang, dict, needsRemote, isLoading],
  );
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const v = useContext(I18nContext);
  if (!v) throw new Error("useI18n must be used inside I18nProvider");
  return v;
}
