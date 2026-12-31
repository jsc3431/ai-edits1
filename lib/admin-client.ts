import { apiUrl } from "@/lib/api-base";

let adminToken: string | null = null;

export function setAdminToken(token: string | null) {
  adminToken = token;
}

export function getAdminToken(): string | null {
  return adminToken;
}

export function adminFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set("x-admin-request", "1");
  if (adminToken) headers.set("Authorization", `Bearer ${adminToken}`);
  return fetch(apiUrl(path), { ...init, headers });
}
