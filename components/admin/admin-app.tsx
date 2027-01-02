"use client";

import useSWR from "swr";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { AdminLogin } from "@/components/admin/admin-login";
import { PhotoManager } from "@/components/admin/photo-manager";
import { DbStatus } from "@/components/admin/db-status";
import { adminFetch, getAdminToken, setAdminToken } from "@/lib/admin-client";

interface SessionResponse {
  admin?: { email: string; role: "chief" | "admin" } | null;
}

const fetchSession = async (): Promise<SessionResponse> => {
  if (!getAdminToken()) return { admin: null };
  const response = await adminFetch("/api/admin/session");
  return response.ok ? ((await response.json()) as SessionResponse) : { admin: null };
};

export function AdminApp() {
  const { data, isLoading, mutate } = useSWR("admin-session", fetchSession, { revalidateOnFocus: false });
  const admin = data?.admin ?? null;

  async function logout() {
    await adminFetch("/api/admin/session", { method: "DELETE" }).catch(() => null);
    setAdminToken(null);
    await mutate({ admin: null }, { revalidate: false });
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col gap-6 px-4 py-6">
      <header className="flex items-center justify-between gap-3">
        <div className="flex flex-col">
          <h1 className="text-xl font-semibold text-balance">後台管理</h1>
          {admin && (
            <p className="text-xs text-muted-foreground">
              {admin.email}（{admin.role === "chief" ? "總管理員" : "管理員"}）
            </p>
          )}
        </div>
        {admin && (
          <Button type="button" variant="outline" size="sm" onClick={() => void logout()}>
            登出
          </Button>
        )}
      </header>
      {isLoading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
          <Spinner />
          載入中
        </div>
      ) : admin ? (
        <>
          <DbStatus />
          <PhotoManager />
        </>
      ) : (
        <AdminLogin onSuccess={() => void mutate()} />
      )}
    </main>
  );
}
