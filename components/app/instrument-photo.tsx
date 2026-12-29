"use client";

import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

const PHOTOS: Record<string, string> = {
  piano: "/D01.jpg",
  yangqin: "/D02.jpg",
  glock: "/D03.jpg",
  marimba: "/D04.jpg",
  kalimba: "/D05.jpg",
  handpan: "/D06.jpg",
  panpipe: "/D07.jpg",
  ocarina: "/D08.jpg",
  accordion: "/D09.jpg",
  harp: "/D10.jpg",
  indian: "/D11.jpg",
  trombone: "/D12.jpg",
  dizi: "/D13.jpg",
  xiao: "/D14.jpg",
  suona: "/D15.jpg",
  sax: "/D16.jpg",
  flute: "/D17.jpg",
  clarinet: "/D18.jpg",
  gayageum: "/h23.jpg",
  koto: "/h24.jpg",
  shamisen: "/instruments/h01-shamisen.jpg",
  oud: "/h02.jpg",
  sitar: "/instruments/h03-sitar.jpg",
  morin: "/instruments/h04-morin.jpg",
  pipa: "/instruments/h05-pipa.jpg",
  yueqin: "/instruments/h06-yueqin.jpg",
  liuqin: "/instruments/h07-liuqin.jpg",
  ruan: "/instruments/h08-ruan.jpg",
  erhu: "/instruments/h09-erhu.jpg",
  violin: "/instruments/h10-violin.jpg",
  cello: "/instruments/h11-cello.jpg",
  banjo: "/instruments/h12-banjo.jpg",
  mandolin: "/h13.jpg",
  eguitar: "/h14.jpg",
  ebass: "/h15.jpg",
  taisho: "/h16.jpg",
  danbau: "/h17.jpg",
  zheng: "/h18.jpg",
  guqin: "/h19.jpg",
  harmonica: "/h20.jpg",
  ukulele: "/h21.jpg",
  guitar: "/h22.jpg",
};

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
            src={fileUrl(file, 96, attempt)}
            alt=""
            width={48}
            height={48}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={handleError}
            className={isLocal(file) ? "size-full bg-white object-contain" : "size-full object-cover"}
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
            src={fileUrl(file, 800, attempt)}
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
