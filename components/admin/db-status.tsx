"use client";

import useSWR from "swr";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/spinner";
import { adminFetch } from "@/lib/admin-client";

interface StatusResponse {
  databaseUrlSet: boolean;
  databaseReachable: boolean;
  tablesReady: boolean;
  blobTokenSet: boolean;
  resendKeySet: boolean;
  counts: Record<string, number> | null;
  error: string | null;
}

const fetchStatus = async (): Promise<StatusResponse> => {
  const response = await adminFetch("/api/admin/status");
  if (!response.ok) {
    let detail = "";
    try {
      const body = (await response.json()) as { error?: string };
      detail = body.error ?? "";
    } catch {
      detail = "";
    }
    throw new Error(`${response.status} ${detail}`.trim());
  }
  return (await response.json()) as StatusResponse;
};

const COUNT_LABELS: [string, string][] = [
  ["members", "會員總數"],
  ["trial", "試用中"],
  ["paid", "付費中"],
  ["feedback", "意見回饋"],
  ["unread", "未讀回饋"],
  ["admins", "管理員"],
  ["photos", "樂器照片"],
  ["logs", "操作紀錄"],
];

function Check({ label, ok }: { label: string; ok: boolean }) {
  return (
    <li className="flex items-center justify-between gap-3 text-sm">
      <span>{label}</span>
      <Badge variant={ok ? "secondary" : "destructive"}>{ok ? "正常" : "未完成"}</Badge>
    </li>
  );
}

export function DbStatus() {
  const { data, error, isLoading, isValidating, mutate } = useSWR("admin-status", fetchStatus, {
    revalidateOnFocus: false,
  });

  return (
    <section aria-labelledby="db-status-title" className="flex flex-col gap-3 rounded-lg border bg-card p-4 text-card-foreground">
      <div className="flex items-center justify-between gap-3">
        <h2 id="db-status-title" className="text-base font-semibold">
          資料庫狀態
        </h2>
        <Button type="button" variant="outline" size="sm" onClick={() => void mutate()} disabled={isValidating}>
          {isValidating ? <Spinner /> : null}
          重新檢查
        </Button>
      </div>
      {isLoading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
          <Spinner />
          檢查中
        </div>
      ) : error || !data ? (
        <div className="flex flex-col gap-1 text-sm text-destructive" role="alert">
          <p>無法取得狀態，請重新整理後再試。</p>
          {error instanceof Error && error.message && <p className="text-xs break-all">原因：{error.message}</p>}
        </div>
      ) : (
        <>
          <ul className="flex flex-col gap-2">
            <Check label="資料庫網址已設定" ok={data.databaseUrlSet} />
            <Check label="資料庫可以連線" ok={data.databaseReachable} />
            <Check label="資料表已建立" ok={data.tablesReady} />
            <Check label="照片儲存已設定" ok={data.blobTokenSet} />
            <Check label="回覆信件功能已設定" ok={data.resendKeySet} />
          </ul>
          {data.error && (
            <p className="text-xs text-destructive" role="alert">
              錯誤訊息：{data.error}
            </p>
          )}
          {data.counts && (
            <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {COUNT_LABELS.map(([key, label]) => (
                <div key={key} className="flex flex-col rounded-md bg-muted px-3 py-2">
                  <dt className="text-xs text-muted-foreground">{label}</dt>
                  <dd className="text-lg font-semibold tabular-nums">{data.counts?.[key] ?? 0}</dd>
                </div>
              ))}
            </dl>
          )}
        </>
      )}
    </section>
  );
}
