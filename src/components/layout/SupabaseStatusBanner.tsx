import Link from "next/link";
import { checkSupabaseHealth, type SupabaseHealth } from "@/lib/supabase/health";
import { AlertCircle, CheckCircle2, Database } from "lucide-react";

export async function SupabaseStatusBanner() {
  const health = await checkSupabaseHealth();

  if (!health.configured) {
    return (
      <Banner variant="warning">
        <AlertCircle className="h-4 w-4 shrink-0" />
        <p>
          目前為<strong className="font-medium">本地模式</strong>（資料存於{" "}
          <code className="rounded bg-amber-100 px-1 text-xs">.data/store.json</code>
          ）。請在 <code className="rounded bg-amber-100 px-1 text-xs">.env.local</code>{" "}
          或 Netlify 設定 Supabase 環境變數。
        </p>
      </Banner>
    );
  }

  if (!health.connected) {
    return (
      <Banner variant="error">
        <AlertCircle className="h-4 w-4 shrink-0" />
        <div>
          <p className="font-medium">Supabase 連線失敗</p>
          <p className="mt-1 text-xs opacity-90">{health.error}</p>
          <p className="mt-2 text-xs">
            請至 Supabase SQL Editor 依序執行{" "}
            <code className="rounded bg-red-100 px-1">supabase/migrations/</code>{" "}
            001 → 005。
          </p>
        </div>
      </Banner>
    );
  }

  if (!health.tablesReady) {
    return (
      <Banner variant="warning">
        <Database className="h-4 w-4 shrink-0" />
        <div>
          <p className="font-medium">Supabase 已連線，但缺少 app_settings 表</p>
          <p className="mt-1 text-xs opacity-90">{health.error}</p>
          <p className="mt-2 text-xs">
            請執行{" "}
            <Link
              href="https://supabase.com/dashboard"
              className="underline"
              target="_blank"
              rel="noreferrer"
            >
              migration 005
            </Link>
            ，提醒門檻與週報紀錄才會在 Netlify 上持久保存。
          </p>
        </div>
      </Banner>
    );
  }

  return (
    <Banner variant="success">
      <CheckCircle2 className="h-4 w-4 shrink-0" />
      <p>
        <strong className="font-medium">Supabase 已連線</strong>
        — CRM、AAR、Demo、QR 資料已同步至雲端。請至{" "}
        <Link href="/login" className="underline">
          登入
        </Link>{" "}
        使用內部後台（若尚未建立帳號，請在 Supabase Authentication → Users 新增）。
      </p>
    </Banner>
  );
}

function Banner({
  variant,
  children,
}: {
  variant: "success" | "warning" | "error";
  children: React.ReactNode;
}) {
  const styles = {
    success: "border-green-200 bg-green-50 text-green-900",
    warning: "border-amber-200 bg-amber-50 text-amber-900",
    error: "border-red-200 bg-red-50 text-red-900",
  };

  return (
    <div
      className={`flex items-start gap-3 rounded-lg border px-4 py-3 text-sm ${styles[variant]}`}
    >
      {children}
    </div>
  );
}
