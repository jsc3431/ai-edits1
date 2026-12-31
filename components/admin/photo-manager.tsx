"use client";

import { useRef, useState } from "react";
import useSWR from "swr";
import { upload } from "@vercel/blob/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { apiUrl } from "@/lib/api-base";
import { adminFetch, getAdminToken } from "@/lib/admin-client";
import { INSTRUMENT_PHOTOS, type InstrumentPhotoEntry } from "@/lib/instrument-photos";

const MAX_SIDE = 1600;
const MAX_ORIGINAL_BYTES = 15 * 1024 * 1024;
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];

const fetchPhotos = (path: string) => fetch(apiUrl(path)).then((response) => response.json() as Promise<Record<string, string>>);

async function shrinkImage(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("canvas");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
  if (!blob) throw new Error("encode");
  return new File([blob], "photo.jpg", { type: "image/jpeg" });
}

function PhotoRow({
  entry,
  remoteUrl,
  shrink,
  onChanged,
}: {
  entry: InstrumentPhotoEntry;
  remoteUrl: string | undefined;
  shrink: boolean;
  onChanged: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  async function handleFile(file: File) {
    setMessage(null);
    if (!ACCEPTED_TYPES.includes(file.type)) {
      setMessage("只能上傳 JPG、PNG 或 WebP 圖片。");
      return;
    }
    if (!shrink && file.size > MAX_ORIGINAL_BYTES) {
      setMessage("原圖超過 15MB，請勾選「縮小到 1600 像素」再上傳。");
      return;
    }
    setBusy(true);
    try {
      const prepared = shrink ? await shrinkImage(file) : file;
      const extension = prepared.type === "image/png" ? "png" : prepared.type === "image/webp" ? "webp" : "jpg";
      const uploaded = await upload(`instruments/${entry.kind}-photo.${extension}`, prepared, {
        access: "public",
        handleUploadUrl: apiUrl("/api/admin/photos/upload"),
        clientPayload: JSON.stringify({ kind: entry.kind, token: getAdminToken() }),
        contentType: prepared.type,
      });
      const response = await adminFetch("/api/admin/photos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: entry.kind, url: uploaded.url, pathname: uploaded.pathname }),
      });
      if (!response.ok) throw new Error("register");
      setFailed(false);
      setMessage("已更新。");
      onChanged();
    } catch {
      setMessage("上傳失敗，請再試一次。");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function reset() {
    setBusy(true);
    setMessage(null);
    try {
      const response = await adminFetch("/api/admin/photos", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: entry.kind }),
      });
      if (!response.ok) throw new Error("reset");
      setMessage("已還原成壓縮圖。");
      onChanged();
    } catch {
      setMessage("還原失敗，請再試一次。");
    } finally {
      setBusy(false);
    }
  }

  const previewSrc = remoteUrl ?? entry.file;

  return (
    <li className="flex items-center gap-3 rounded-lg border border-border bg-card p-3">
      <div className="size-16 shrink-0 overflow-hidden rounded-md border border-border bg-muted">
        {failed ? (
          <span className="flex size-full items-center justify-center px-1 text-center text-[10px] leading-tight text-muted-foreground">
            無圖片
          </span>
        ) : (
          <img
            src={previewSrc}
            alt={`${entry.label}目前使用的圖片`}
            loading="lazy"
            onError={() => setFailed(true)}
            className="size-full bg-white object-contain"
          />
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium">{entry.label}</span>
          <Badge variant={remoteUrl ? "default" : "secondary"}>{remoteUrl ? "高畫質" : "壓縮圖"}</Badge>
        </div>
        <span className="truncate text-xs text-muted-foreground">{entry.file.split("/").pop()}</span>
        <p aria-live="polite" className="min-h-4 text-xs text-muted-foreground">
          {message}
        </p>
      </div>
      <div className="flex shrink-0 flex-col gap-2">
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          aria-label={`選擇${entry.label}的圖片`}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void handleFile(file);
          }}
        />
        <Button type="button" size="sm" disabled={busy} onClick={() => inputRef.current?.click()}>
          {busy && <Spinner />}
          {remoteUrl ? "更換" : "上傳"}
        </Button>
        {remoteUrl && (
          <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => void reset()}>
            還原
          </Button>
        )}
      </div>
    </li>
  );
}

export function PhotoManager() {
  const { data, mutate } = useSWR("/api/photos", fetchPhotos, { revalidateOnFocus: false });
  const [shrink, setShrink] = useState(true);
  const uploadedCount = data ? Object.keys(data).length : 0;

  return (
    <section aria-labelledby="photo-manager-title" className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <h2 id="photo-manager-title" className="text-lg font-semibold text-balance">
          樂器圖片
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
          共 {INSTRUMENT_PHOTOS.length} 張，已換成高畫質 {uploadedCount} 張。還沒上傳的樂器會繼續用目前的壓縮圖。請使用和原本相同構圖的圖片，琴弦位置才不會跑掉。
        </p>
        <div className="flex items-center gap-2">
          <Checkbox id="shrink" checked={shrink} onCheckedChange={(value) => setShrink(value === true)} />
          <Label htmlFor="shrink" className="text-sm leading-snug">
            上傳前先縮小到 1600 像素（建議，手機載入較快）
          </Label>
        </div>
      </div>
      <ul className="flex flex-col gap-2">
        {INSTRUMENT_PHOTOS.map((entry) => (
          <PhotoRow
            key={entry.kind}
            entry={entry}
            remoteUrl={data?.[entry.kind]}
            shrink={shrink}
            onChanged={() => void mutate()}
          />
        ))}
      </ul>
    </section>
  );
}
