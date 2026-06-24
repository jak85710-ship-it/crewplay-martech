import { isSupabaseConfigured } from "@/lib/supabase/client";
import { createClient } from "@/lib/supabase/server";

export type SupabaseHealth = {
  configured: boolean;
  connected: boolean;
  error?: string;
  tablesReady: boolean;
};

export async function checkSupabaseHealth(): Promise<SupabaseHealth> {
  if (!isSupabaseConfigured()) {
    return {
      configured: false,
      connected: false,
      error: "未設定 NEXT_PUBLIC_SUPABASE_URL / ANON_KEY",
      tablesReady: false,
    };
  }

  const supabase = await createClient();
  if (!supabase) {
    return {
      configured: true,
      connected: false,
      error: "無法建立 Supabase client",
      tablesReady: false,
    };
  }

  const { error: tagsError } = await supabase.from("tags").select("id").limit(1);
  if (tagsError) {
    return {
      configured: true,
      connected: false,
      error: tagsError.message,
      tablesReady: false,
    };
  }

  const { error: settingsError } = await supabase
    .from("app_settings")
    .select("key")
    .limit(1);

  return {
    configured: true,
    connected: true,
    tablesReady: !settingsError,
    error: settingsError
      ? `app_settings 表尚未建立（請執行 migration 005）：${settingsError.message}`
      : undefined,
  };
}
