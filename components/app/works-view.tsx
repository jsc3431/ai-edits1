"use client";

import { useRef, useState } from "react";
import useSWR, { mutate as globalMutate } from "swr";
import { Download, FolderOpen, Music, Pencil, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Spinner } from "@/components/ui/spinner";
import { deleteWork, loadIndex, loadStats, loadWork } from "@/lib/music/storage";
import { ADMINS, INSTRUMENT_MAP } from "@/lib/music/catalog";
import { SAMPLES } from "@/lib/music/samples";
import { buildBackup, restoreBackup } from "@/lib/music/backup";
import type { Project } from "@/lib/music/types";
import { zh, useI18n, type Dict } from "@/lib/i18n";
import { AdminApp } from "@/components/admin/admin-app";
import { TopBar } from "./top-bar";

export function WorkPicker({ onPick }: { onPick: (p: Project) => void }) {
  const { data, isLoading, mutate } = useSWR("works-index", loadIndex);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const { t } = useI18n();

  async function open(id: string) {
    setBusy(id);
    setError("");
    const p = await loadWork(id);
    setBusy("");
    if (p) onPick(p);
    else setError(t("wNotFound"));
  }

  async function remove(id: string, name: string) {
    if (!window.confirm(t("wConfirmDelete").replace("{name}", name))) return;
    setBusy(id);
    try {
      await mutate(deleteWork(id), { revalidate: false });
    } catch {
      setError(t("wDeleteFail"));
    }
    setBusy("");
  }

  if (isLoading) return <div className="flex justify-center py-10"><Spinner /></div>;
  if (!data?.length)
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon"><FolderOpen /></EmptyMedia>
          <EmptyTitle>{t("wEmptyTitle")}</EmptyTitle>
          <EmptyDescription>{t("wEmptyDesc")}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  return (
    <>
      {error && <p role="alert" className="mb-2 text-sm text-destructive">{error}</p>}
      <ul className="flex flex-col gap-2">
        {data.map((w) => (
          <li key={w.id} className="flex items-center gap-2 rounded-lg border border-border bg-card p-3">
            <button type="button" onClick={() => open(w.id)} className="min-w-0 flex-1 text-left" disabled={busy === w.id}>
              <span data-no-translate className="block truncate font-medium">{w.name}</span>
              <span className="text-xs text-muted-foreground">{new Date(w.updatedAt).toLocaleString()}</span>
            </button>
            {busy === w.id ? <Spinner /> : (
              <>
                <Button size="icon" variant="ghost" aria-label={`${t("wEdit")} ${w.name}`} onClick={() => open(w.id)}><Pencil className="size-4" /></Button>
                <Button size="icon" variant="ghost" aria-label={`${t("wDelete")} ${w.name}`} onClick={() => remove(w.id, w.name)}><Trash2 className="size-4" /></Button>
              </>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

function BackupBar() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<"" | "export" | "import">("");
  const [msg, setMsg] = useState("");
  const [isError, setIsError] = useState(false);
  const { t } = useI18n();

  function report(text: string, error = false) {
    setMsg(text);
    setIsError(error);
  }

  async function exportAll() {
    setBusy("export");
    report("");
    try {
      const { blob, count } = await buildBackup();
      if (count === 0) {
        report(t("wBackupNone"), true);
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `作品備份-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        report(t("wBackupDone").replace("{n}", String(count)));
      }
    } catch {
      report(t("wBackupFail"), true);
    }
    setBusy("");
  }

  async function importFile(file: File | undefined) {
    if (!file) return;
    setBusy("import");
    report("");
    try {
      const { ok, failed } = await restoreBackup(file);
      await globalMutate("works-index");
      report(
        failed
          ? t("wRestorePartial").replace("{n}", String(ok)).replace("{m}", String(failed))
          : t("wRestoreOk").replace("{n}", String(ok)),
        ok === 0,
      );
    } catch (e) {
      report(e instanceof Error && e.message in zh ? t(e.message as keyof Dict) : t("wRestoreFail"), true);
    }
    if (fileRef.current) fileRef.current.value = "";
    setBusy("");
  }

  return (
    <section aria-labelledby="backup-title" className="rounded-xl border border-border bg-card p-3">
      <h2 id="backup-title" className="text-sm font-semibold">{t("wBackupTitle")}</h2>
      <p className="mb-3 mt-1 text-pretty text-xs text-muted-foreground">
        {t("wBackupDesc")}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={exportAll} disabled={busy !== ""}>
          {busy === "export" ? <Spinner /> : <Download className="size-4" aria-hidden="true" />}
          {t("wBackupBtn")}
        </Button>
        <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()} disabled={busy !== ""}>
          {busy === "import" ? <Spinner /> : <Upload className="size-4" aria-hidden="true" />}
          {t("wRestoreBtn")}
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="sr-only"
          aria-label={t("wPickFile")}
          onChange={(e) => importFile(e.target.files?.[0])}
        />
      </div>
      {msg && (
        <p role={isError ? "alert" : "status"} className={`mt-2 text-xs ${isError ? "text-destructive" : "text-muted-foreground"}`}>
          {msg}
        </p>
      )}
    </section>
  );
}

export function WorksView({ onBack, onOpen }: { onBack: () => void; onOpen: (p: Project) => void }) {
  const { t } = useI18n();
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <TopBar help="works" onBack={onBack} title={t("wTitle")} />
  <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-4 pb-40 pt-4">
  <section aria-labelledby="samples-title">
  <h2 id="samples-title" className="mb-1 text-sm font-semibold">{t("wSamples")}</h2>
  <p className="mb-2 text-pretty text-xs text-muted-foreground">{t("wSamplesHint")}</p>
  <ul className="flex flex-col gap-2">
  {SAMPLES.map((s) => (
  <li key={s.id}>
  <button
  onClick={() => onOpen(s.build())}
  className="flex w-full items-center gap-3 rounded-xl border border-border bg-card p-3 text-left transition-colors hover:border-primary"
  >
  <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-primary/40 text-primary">
  <Music className="size-5" aria-hidden="true" />
  </span>
  <span className="min-w-0">
  <span className="block text-sm font-semibold">{s.name}</span>
  <span className="block text-pretty text-xs text-muted-foreground">{s.desc}</span>
  </span>
  </button>
  </li>
  ))}
  </ul>
  </section>
  <section aria-labelledby="mine-title">
  <h2 id="mine-title" className="mb-2 text-sm font-semibold">{t("wTitle")}</h2>
  <WorkPicker onPick={onOpen} />
  </section>
  <BackupBar />
  </main>
    </div>
  );
}

function Rank({ title, data }: { title: string; data: Record<string, number> }) {
  const rows = Object.entries(data).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const max = rows[0]?.[1] ?? 1;
  return (
    <section className="rounded-lg border border-border bg-card p-3">
      <h2 className="mb-2 text-sm font-medium">{title}</h2>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">尚無資料</p>
      ) : (
        <ol className="flex flex-col gap-1.5">
          {rows.map(([k, v]) => (
            <li key={k} className="flex items-center gap-2 text-sm">
              <span className="w-24 shrink-0 truncate">{INSTRUMENT_MAP.get(k)?.name ?? k}</span>
              <span className="h-2 flex-1 rounded-full bg-secondary">
                <span className="block h-2 rounded-full bg-primary" style={{ width: `${(v / max) * 100}%` }} />
              </span>
              <span className="w-8 text-right font-mono text-xs">{v}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

const TAP_QUICK_MS = 500;
const TAP_RESET_MS = 2500;

export function AdminView({ onBack }: { onBack: () => void }) {
  const { data, isLoading } = useSWR("stats", loadStats);
  const [showLogin, setShowLogin] = useState(false);
  const taps = useRef({ last: 0, inGroup: 0, groups: 0 });
  const days = Object.entries(data?.days ?? {}).sort((a, b) => a[0].localeCompare(b[0]));
  const maxDay = Math.max(1, ...days.map((d) => d[1]));

  function handleSecretTap() {
    const now = Date.now();
    const s = taps.current;
    const gap = now - s.last;
    if (s.last === 0 || gap > TAP_RESET_MS) {
      s.inGroup = 1;
      s.groups = 0;
    } else if (gap <= TAP_QUICK_MS) {
      s.inGroup += 1;
      if (s.inGroup > 3) {
        s.inGroup = 1;
        s.groups = 0;
      }
    } else if (s.inGroup === 3) {
      s.groups += 1;
      s.inGroup = 1;
    } else {
      s.inGroup = 1;
      s.groups = 0;
    }
    s.last = now;
    if (s.groups === 2 && s.inGroup === 3) {
      taps.current = { last: 0, inGroup: 0, groups: 0 };
      setShowLogin(true);
    }
  }

  if (showLogin) {
    return (
      <div className="flex min-h-dvh flex-col bg-background">
        <TopBar help="admin" onBack={() => setShowLogin(false)} title="後台登入" />
        <AdminApp />
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <TopBar help="admin" onBack={onBack} title="後台數據" />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-3 px-4 pb-40 pt-4">
        {isLoading || !data ? (
          <div className="flex justify-center py-10"><Spinner /></div>
        ) : (
          <>
            <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                ["作品數", data.works],
                ["AI 使用次數", data.ai],
                ["掃描次數", data.scans],
                ["匯出次數", data.exports],
              ].map(([k, v]) => (
                <div key={k} className="rounded-lg border border-border bg-card p-3">
                  <dt className="text-xs text-muted-foreground">{k}</dt>
                  <dd className="font-mono text-2xl text-primary">{v}</dd>
                </div>
              ))}
            </dl>
            <section className="rounded-lg border border-border bg-card p-3">
              <h2 className="mb-2 text-sm font-medium">近期活躍（每日操作次數）</h2>
              {days.length === 0 ? (
                <p className="text-sm text-muted-foreground">尚無資料</p>
              ) : (
                <ul className="flex h-28 items-end gap-1">
                  {days.map(([d, v]) => (
                    <li key={d} className="flex flex-1 flex-col items-center justify-end gap-1" title={`${d}：${v}`}>
                      <span className="w-full rounded-t bg-primary" style={{ height: `${(v / maxDay) * 80}px` }} />
                      <span className="text-[9px] text-muted-foreground">{d.slice(5)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <div className="grid gap-3 sm:grid-cols-2">
              <Rank title="樂器使用排行" data={data.instruments} />
              <Rank title="節奏器使用排行" data={data.rhythms} />
            </div>
            <section className="rounded-lg border border-border bg-card p-3">
              <h2 className="mb-1 text-sm font-medium">指定管理員（永久免費）</h2>
              <ul className="text-xs text-muted-foreground">
                {ADMINS.map((a) => (
                  <li key={a.user}>{a.user}</li>
                ))}
              </ul>
            </section>
          </>
        )}
        <button
          type="button"
          onClick={handleSecretTap}
          className="mx-auto mt-4 select-none rounded-md px-4 py-3 text-xs text-muted-foreground/60"
        >
          Jsc343 AI Edits
        </button>
      </main>
    </div>
  );
}
