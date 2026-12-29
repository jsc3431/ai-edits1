"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Eraser, RotateCcw, Download, Share2, X, ZoomIn, ZoomOut, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { cleanScorePhoto, DEFAULT_ADJUST, type CleanMode, type PhotoAdjust } from "@/lib/music/photo-clean";

interface Props {
  photo: File;
  originalUrl: string;
  onChange: (cleaned: File | null) => void;
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("read"));
    reader.readAsDataURL(blob);
  });
}

function AdjustSlider({
  id,
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-xs text-muted-foreground">
        {label} {value}
      </label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-8 w-full"
      />
    </div>
  );
}

export function PhotoCleaner({ photo, originalUrl, onChange }: Props) {
  const [on, setOn] = useState(false);
  const [strength, setStrength] = useState(50);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [cleanUrl, setCleanUrl] = useState("");
  const [cleanFile, setCleanFile] = useState<File | null>(null);
  const [msg, setMsg] = useState("");
  const [viewing, setViewing] = useState(false);
  const [mode, setMode] = useState<CleanMode>("soft");
  const [zoom, setZoom] = useState(100);
  const [previewZoom, setPreviewZoom] = useState(100);
  const [adjust, setAdjust] = useState<PhotoAdjust>(DEFAULT_ADJUST);
  const runId = useRef(0);

  useEffect(() => {
    if (!viewing) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setViewing(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [viewing]);

  useEffect(() => {
    if (!on) return;
    const id = ++runId.current;
    setBusy(true);
    setErr("");
    const timer = setTimeout(async () => {
      try {
        const blob = await cleanScorePhoto(photo, strength, mode, adjust);
        const url = await blobToDataUrl(blob);
        if (id !== runId.current) return;
        const file = new File([blob], "score-clean.png", { type: "image/png" });
        setCleanUrl(url);
        setCleanFile(file);
        onChange(file);
      } catch {
        if (id === runId.current) setErr("去背失敗，請換一張照片或調低強度再試。");
      } finally {
        if (id === runId.current) setBusy(false);
      }
    }, 250);
    return () => clearTimeout(timer);
    // onChange identity is stable enough; re-running on it would loop
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on, strength, photo, mode, adjust]);

  function restore() {
    runId.current++;
    setAdjust(DEFAULT_ADJUST);
    setPreviewZoom(100);
    setOn(false);
    setBusy(false);
    setErr("");
    setMsg("");
    setCleanFile(null);
    setCleanUrl("");
    onChange(null);
  }

  async function saveToPhone() {
    if (!cleanFile || !cleanUrl) {
      setMsg("去背圖還沒準備好，請稍候。");
      return;
    }
    setMsg("正在開啟分享選單…如果幾秒後沒有反應，請改按「存到手機」，再長按圖片。");
    try {
      if (navigator.canShare?.({ files: [cleanFile] })) {
        const timeout = new Promise<"timeout">((resolve) => setTimeout(() => resolve("timeout"), 6000));
        const result = await Promise.race([
          navigator.share({ files: [cleanFile], title: "去背簡譜" }).then(() => "done" as const),
          timeout,
        ]);
        setMsg(
          result === "done"
            ? "已開啟分享選單，請選「儲存影像」或「儲存到檔案」。"
            : "分享選單沒有回應。請改按「存到手機」，再長按圖片儲存。",
        );
        return;
      }
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") {
        setMsg("已取消");
        return;
      }
    }
    try {
      const a = document.createElement("a");
      a.href = cleanUrl;
      a.download = "score-clean.png";
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch {
      // handled by the message below
    }
    setMsg("已嘗試下載。如果手機沒有出現檔案，請按「在新分頁開啟」，再長按圖片選「儲存影像」。");
  }

  function openViewer() {
    if (!cleanUrl) {
      setMsg("去背圖還沒準備好，請稍候。");
      return;
    }
    setMsg("");
    setZoom(100);
    setViewing(true);
  }

  const showingClean = on && cleanUrl;

  return (
    <div className="flex flex-col gap-2">
      <div
        className="max-h-[75vh] overflow-auto overscroll-contain rounded-md border border-border bg-muted max-sm:relative max-sm:left-1/2 max-sm:w-screen max-sm:max-w-none max-sm:-translate-x-1/2 max-sm:rounded-none max-sm:border-x-0"
        style={{ touchAction: "pan-x pan-y pinch-zoom" }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={showingClean ? cleanUrl : originalUrl}
          alt={showingClean ? "處理後的簡譜預覽" : "已選擇的簡譜照片預覽"}
          className="block h-auto max-w-none bg-white"
          style={{ width: `${previewZoom}%` }}
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setPreviewZoom((z) => Math.max(100, z - 50))}
          disabled={previewZoom <= 100}
        >
          <ZoomOut className="size-4" />
          縮小
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setPreviewZoom((z) => Math.min(400, z + 50))}
          disabled={previewZoom >= 400}
        >
          <ZoomIn className="size-4" />
          放大
        </Button>
        <span className="text-xs text-muted-foreground">
          {previewZoom}%　目前顯示：{showingClean ? "處理後的圖" : "原照片"}
        </span>
      </div>
      {on && (
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="去背樣式">
          <Button
            type="button"
            size="sm"
            variant={mode === "none" ? "default" : "outline"}
            aria-pressed={mode === "none"}
            onClick={() => setMode("none")}
          >
            不去背
          </Button>
          <Button
            type="button"
            size="sm"
            variant={mode === "soft" ? "default" : "outline"}
            aria-pressed={mode === "soft"}
            onClick={() => setMode("soft")}
          >
            柔和灰階
          </Button>
          <Button
            type="button"
            size="sm"
            variant={mode === "bw" ? "default" : "outline"}
            aria-pressed={mode === "bw"}
            onClick={() => setMode("bw")}
          >
            純黑白
          </Button>
        </div>
      )}
      {on && mode !== "none" && (
        <div className="flex flex-col gap-1">
          <label htmlFor="clean-strength" className="text-xs text-muted-foreground">
            去背強度 {strength}（字太淡就調高，雜點太多就調低）
          </label>
          <input
            id="clean-strength"
            type="range"
            min={0}
            max={100}
            step={5}
            value={strength}
            onChange={(e) => setStrength(Number(e.target.value))}
            className="h-8 w-full"
          />
        </div>
      )}
      {on && (
        <div className="flex flex-col gap-2 rounded-md border border-border p-2">
          <p className="flex items-center gap-2 text-xs font-medium">
            <SlidersHorizontal className="size-4" aria-hidden="true" />
            光暗與色澤調整
          </p>
          <AdjustSlider
            id="adj-brightness"
            label="光暗（越高越亮）"
            value={adjust.brightness}
            min={-100}
            max={100}
            step={5}
            onChange={(v) => setAdjust((a) => ({ ...a, brightness: v }))}
          />
          <AdjustSlider
            id="adj-contrast"
            label="對比（越高黑白越分明）"
            value={adjust.contrast}
            min={-100}
            max={100}
            step={5}
            onChange={(v) => setAdjust((a) => ({ ...a, contrast: v }))}
          />
          {mode === "none" && (
            <AdjustSlider
              id="adj-saturation"
              label="色澤（100 為原色，0 為灰階）"
              value={adjust.saturation}
              min={0}
              max={200}
              step={10}
              onChange={(v) => setAdjust((a) => ({ ...a, saturation: v }))}
            />
          )}
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant={adjust.invert ? "default" : "outline"}
              aria-pressed={adjust.invert}
              onClick={() => setAdjust((a) => ({ ...a, invert: !a.invert }))}
            >
              反白（黑白對調）
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => setAdjust(DEFAULT_ADJUST)}>
              重設調整
            </Button>
          </div>
        </div>
      )}
      {busy && (
        <p role="status" className="flex items-center gap-2 text-xs text-muted-foreground">
          <Spinner className="size-3" />
          照片處理中…
        </p>
      )}
      {err && <p role="alert" className="text-xs text-destructive">{err}</p>}
      <div className="flex flex-wrap gap-2">
        {!on ? (
          <Button type="button" variant="outline" size="sm" onClick={() => setOn(true)}>
            <Eraser className="size-4" />
            照片處理（去背、光暗、色澤、反白）
          </Button>
        ) : (
          <>
            <Button type="button" variant="outline" size="sm" onClick={restore}>
              <RotateCcw className="size-4" />
              還原原照片
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={openViewer} disabled={!cleanUrl}>
              <Download className="size-4" />
              存到手機
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={saveToPhone} disabled={!cleanFile}>
              <Share2 className="size-4" />
              分享選單
            </Button>
          </>
        )}
      </div>
      {on && cleanFile && !busy && (
        <p className="text-xs text-muted-foreground">
          AI 掃描匯入會使用去背後的圖。要給智慧鏡頭辨識，請存到手機後，從相簿開啟這張圖。
        </p>
      )}
      {msg && <p role="status" className="text-xs text-muted-foreground">{msg}</p>}
      {viewing &&
        cleanUrl &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="去背圖檢視"
            className="fixed inset-0 z-[100] flex h-dvh flex-col bg-background"
          >
            <div className="flex shrink-0 flex-col gap-2 border-b border-border p-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setZoom((z) => Math.max(100, z - 100))}
                    disabled={zoom <= 100}
                  >
                    <ZoomOut className="size-4" />
                    縮小
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setZoom((z) => Math.min(400, z + 100))}
                    disabled={zoom >= 400}
                  >
                    <ZoomIn className="size-4" />
                    放大
                  </Button>
                  <span className="text-xs text-muted-foreground">{zoom}%</span>
                </div>
                <Button type="button" variant="outline" size="sm" onClick={() => setViewing(false)}>
                  <X className="size-4" />
                  關閉
                </Button>
              </div>
              <p className="text-xs text-muted-foreground text-pretty">
                可以用手指上下左右拖動。想存圖請長按圖片；想用智慧鏡頭，請放大後用手機的「搜尋螢幕」。
              </p>
            </div>
            <div
              className="min-h-0 flex-1 overflow-auto overscroll-contain bg-muted"
              style={{ touchAction: "pan-x pan-y pinch-zoom" }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={cleanUrl}
                alt="去背後的簡譜，長按可儲存"
                className="block h-auto max-w-none bg-white"
                style={{ width: `${zoom}%` }}
              />
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
