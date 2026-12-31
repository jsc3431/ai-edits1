import { NextResponse } from "next/server";
import { ensureSchema, getSql } from "@/lib/server/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const report: Record<string, string | boolean> = {
    version: "health-3",
    crossSiteRules: "pinet+preview-pattern",
    databaseUrlSet: Boolean(process.env.DATABASE_URL),
    setupCodeSet: Boolean(process.env.ADMIN_SETUP_CODE),
    blobTokenSet: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
    resendKeySet: Boolean(process.env.RESEND_KEY),
    databaseReachable: false,
    tablesReady: false,
  };

  try {
    const sql = getSql();
    await sql`SELECT 1`;
    report.databaseReachable = true;
    await ensureSchema();
    report.tablesReady = true;
  } catch (error) {
    report.errorType = error instanceof Error ? error.name : "unknown";
    report.errorMessage = error instanceof Error ? error.message.slice(0, 160) : "unknown";
  }

  report.authModuleLoads = false;
  report.passwordHashWorks = false;
  try {
    const auth = await import("@/lib/server/admin-auth");
    report.authModuleLoads = true;
    const stored = auth.hashPassword("health-check-password");
    report.passwordHashWorks = auth.verifyPassword("health-check-password", stored);
  } catch (error) {
    report.authErrorType = error instanceof Error ? error.name : "unknown";
    report.authErrorMessage = error instanceof Error ? error.message.slice(0, 160) : "unknown";
  }

  return NextResponse.json(report, { headers: { "Cache-Control": "no-store" } });
}
