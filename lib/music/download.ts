export type DownloadResult = "shared" | "downloaded" | "cancelled";

function isTouchDevice(): boolean {
  return typeof navigator !== "undefined" && /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
}

// 手機上優先叫出系統的「儲存到檔案」選單，讓玩家自己挑資料夾；不支援時退回一般下載
export async function saveBlobToDevice(blob: Blob, filename: string): Promise<DownloadResult> {
  if (isTouchDevice() && typeof navigator.canShare === "function" && typeof navigator.share === "function") {
    const file = new File([blob], filename, { type: blob.type || "application/octet-stream" });
    if (navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: filename });
        return "shared";
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return "cancelled";
      }
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
  return "downloaded";
}

export function safeFileName(name: string, ext: string): string {
  const base = (name || "作品").replace(/[\\/:*?"<>|]/g, "_").trim().slice(0, 60) || "作品";
  return `${base}.${ext}`;
}
