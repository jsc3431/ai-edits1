"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { adminFetch, setAdminToken } from "@/lib/admin-client";
import { apiUrl } from "@/lib/api-base";

const ERROR_TEXT: Record<string, string> = {
  credentials: "信箱或密碼不正確。",
  locked: "輸入錯誤次數太多，請 15 分鐘後再試。",
  setup: "第一次設定失敗：請確認信箱和設定碼。",
  invalid: "請確認格式：信箱要正確，密碼至少 10 個字。",
  server: "伺服器暫時無法回應，請稍後再試。",
};

export function AdminLogin({ onSuccess }: { onSuccess: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [setupCode, setSetupCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const response = await adminFetch("/api/admin/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, setupCode: setupCode || undefined }),
      });
      if (response.ok) {
        const result = (await response.json().catch(() => null)) as { token?: string } | null;
        if (result?.token) {
          setAdminToken(result.token);
          setPassword("");
          setSetupCode("");
          onSuccess();
          return;
        }
      }
  const data = (await response.json().catch(() => null)) as { error?: string; stage?: string; detail?: string } | null;
  const base = ERROR_TEXT[data?.error ?? "server"] ?? ERROR_TEXT.server;
  setError(data?.stage ? `${base}（代碼：${data.stage}${data.detail ? `／${data.detail}` : ""}）` : `${base}（代碼：${response.status}／回覆：${response.url ? new URL(response.url).host : "無來源"}／頁面：${window.location.host}／目標：${new URL(apiUrl("/api/admin/session"), window.location.href).host}／類型：${response.type}）`);
    } catch (caught) {
      setError(`${ERROR_TEXT.server}（連線失敗：${caught instanceof Error ? caught.message : "未知"}／目標：${new URL(apiUrl("/api/admin/session"), window.location.href).host}）`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-6 rounded-xl border border-border bg-card p-5">
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="admin-email">管理員信箱</FieldLabel>
          <Input
            id="admin-email"
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="admin-password">密碼</FieldLabel>
          <Input
            id="admin-password"
            type="password"
            autoComplete="current-password"
            minLength={10}
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          <FieldDescription>至少 10 個字。</FieldDescription>
        </Field>
        <Field>
          <FieldLabel htmlFor="admin-setup">第一次設定碼（選填）</FieldLabel>
          <Input
            id="admin-setup"
            type="password"
            autoComplete="off"
            value={setupCode}
            onChange={(event) => setSetupCode(event.target.value)}
          />
          <FieldDescription>只有第一次建立總管理員帳號時才需要填，之後留空。</FieldDescription>
        </Field>
      </FieldGroup>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" disabled={busy}>
        {busy && <Spinner />}
        登入
      </Button>
    </form>
  );
}
