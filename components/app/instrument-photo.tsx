"use client";

import { useState } from "react";
import useSWR from "swr";
import { ExternalLink } from "lucide-react";
import { PHOTO_FILES } from "@/lib/instrument-photos";
import { apiUrl } from "@/lib/api-base";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

const PHOTOS = PHOTO_FILES;
const fetchPhotoMap = (path: string) => fetch(apiUrl(path)).then((response) => response.json() as Promise<Record<string, string>>);

const isLocal = (file: string) => file.startsWith("/");
// Local photos may be in /instruments/ or the public root, named "hNN.ext" or "hNN-name.ext", in any common format.
const localCandidates = (file: string) => {
  const base = file.split("/").pop() ?? file;
  const id = base.match(/^[hD]\d+/i)?.[0];
  const list = [file, `/${base}`];
  if (id) {
    for (const ext of ["jpg", "jpeg", "png", "webp"]) {
      list.push(`/${id}.${ext}`, `/instruments/${id}.${ext}`);
    }
  }
  return Array.from(new Set(list));
};
const fileUrl = (file: string, width: number, attempt = 0) => {
  if (!isLocal(file)) return `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=${width}`;
  const list = localCandidates(file);
  return list[Math.min(attempt, list.length - 1)];
};
const pageUrl = (file: string) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file.replace(/ /g, "_"))}`;

export function InstrumentPhoto({ kind, name, description }: { kind: string; name: string; description?: string }) {
  const file = PHOTOS[kind];
  const [failed, setFailed] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [remoteFailed, setRemoteFailed] = useState(false);
  const { data: photoMap } = useSWR("/api/photos", fetchPhotoMap, { revalidateOnFocus: false });
  const remote = remoteFailed ? undefined : photoMap?.[kind];
  if (!file) return null;
  if (failed === file) {
    if (!isLocal(file)) return null;
    return (
      <span
        role="img"
        aria-label={`${name} \u5716\u7247\u7f3a\u5931`}
        className="flex size-12 shrink-0 items-center justify-center rounded-lg border border-dashed border-border bg-muted px-1 text-center text-[10px] leading-tight text-muted-foreground"
      >
        {"\u5716\u7247\u7f3a\u5931"}
      </span>
    );
  }
  const handleError = () => {
    if (remote) {
      setRemoteFailed(true);
      return;
    }
    if (isLocal(file) && attempt < localCandidates(file).length - 1) setAttempt(attempt + 1);
    else setFailed(file);
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          aria-label={`${name} \u771f\u5be6\u6a23\u8c8c / Real instrument`}
          className="size-12 shrink-0 overflow-hidden rounded-lg border border-border bg-muted transition-transform active:scale-95"
        >
          <img
            src={remote ?? fileUrl(file, 96, attempt)}
            alt=""
            width={48}
            height={48}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={handleError}
            className={isLocal(file) || remote ? "size-full bg-white object-contain" : "size-full object-cover"}
          />
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{name}</DialogTitle>
          <DialogDescription className="text-pretty leading-relaxed">{description ?? "\u771f\u5be6\u6a23\u8c8c / Real instrument"}</DialogDescription>
        </DialogHeader>
        <div className="flex max-h-[60vh] items-center justify-center overflow-hidden rounded-lg bg-muted">
          <img
            src={remote ?? fileUrl(file, 800, attempt)}
            alt={`${name} \u7684\u771f\u5be6\u6a23\u8c8c`}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={handleError}
            className="max-h-[60vh] w-auto max-w-full object-contain"
          />
        </div>
        {!isLocal(file) && (
          <a
            href={pageUrl(file)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs text-muted-foreground underline underline-offset-2"
          >
            {"\u5716\u7247\u4f86\u6e90\uff1a\u7dad\u57fa\u5171\u4eab\u8cc7\u6e90\uff0c\u4f5c\u8005\u8207\u6388\u6b0a\u898b\u539f\u59cb\u9801\u9762"}
            <ExternalLink className="size-3" aria-hidden="true" />
          </a>
        )}
      </DialogContent>
    </Dialog>
  );
}
