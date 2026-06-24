import { isSupabaseConfigured } from "@/lib/supabase/client";
import { createClient } from "@/lib/supabase/server";

export async function getAppSetting<T>(
  key: string,
  fallback: T
): Promise<T> {
  if (!isSupabaseConfigured()) return fallback;

  const supabase = await createClient();
  if (!supabase) return fallback;

  const { data, error } = await supabase
    .from("app_settings")
    .select("value")
    .eq("key", key)
    .maybeSingle();

  if (error || !data?.value) return fallback;
  return data.value as T;
}

export async function setAppSetting<T extends Record<string, unknown>>(
  key: string,
  value: T
): Promise<void> {
  if (!isSupabaseConfigured()) return;

  const supabase = await createClient();
  if (!supabase) return;

  const { error } = await supabase.from("app_settings").upsert(
    {
      key,
      value,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "key" }
  );

  if (error) throw new Error(error.message);
}

export const APP_SETTING_KEYS = {
  staleThresholds: "stale_thresholds",
  weeklyReportPush: "weekly_report_push",
} as const;
